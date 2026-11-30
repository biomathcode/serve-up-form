"""Scale-to-zero inference for Serve Up's geographic decision checkpoint."""

import hmac
import os
from pathlib import Path

import modal

app = modal.App("serveup-laya-inference")
checkpoint = "/artifacts/nationwide-v3-run/epoch-1"
catalogue = "/opt/india-places.parquet"
image = (
    modal.Image.from_registry("pytorch/pytorch:2.7.1-cuda12.8-cudnn9-runtime")
    .pip_install("laya==0.5.6", "duckdb", "fastapi")
    .add_local_file(
        Path(__file__).resolve().parents[1] / "serveup-address-dataset/data/nationwide/india-places.parquet",
        catalogue,
    )
)

with image.imports():
    import duckdb
    from fastapi import FastAPI, Header, HTTPException
    from pydantic import BaseModel, Field

    class Address(BaseModel):
        language: str = Field(pattern="^(en|hi|ta|te)$")
        village: str = Field(min_length=1, max_length=100)
        district: str = Field(default="", max_length=100)
        state: str = Field(default="", max_length=100)


@app.cls(image=image, gpu="A10", timeout=90, scaledown_window=60, max_containers=1,
         volumes={"/artifacts": modal.Volume.from_name("serveup-laya-training").read_only()})
class Resolver:
    @modal.enter()
    def load(self):
        import json
        from laya import Agent

        self.agent = Agent(checkpoint, device="cuda")
        self.questions = json.loads(Path(checkpoint, "questions.json").read_text())
        self.db = duckdb.connect()
        self.db.execute(f"""
            CREATE TABLE places AS SELECT name_en, name_hi, name_ta, name_te,
                entity_type, district_name, state_name FROM read_parquet('{catalogue}')
            WHERE district_name IS NOT NULL AND state_name IS NOT NULL
              AND entity_type IN ('VILLAGE', 'TOWN', 'CITY', 'LOCALITY')
        """)

    @modal.method()
    def intake(self, payload: dict):
        return self.agent.predict(payload["state"], payload["questions"], max_len=512)

    @modal.method()
    def resolve(self, address: dict):
        address = Address.model_validate(address)
        village = address.village.strip()
        rows = self.db.execute("""
            SELECT DISTINCT name_en, entity_type, district_name, state_name FROM places
            WHERE lower(?) IN (lower(name_en), lower(name_hi), lower(name_ta), lower(name_te))
            ORDER BY district_name, state_name, name_en, entity_type LIMIT 6
        """, [village]).fetchall()
        if not rows or len(rows) > 5:
            return {"model": "laya", "status": "no_shortlist"}
        candidates = {f"cand_{i}": " | ".join(row) for i, row in enumerate(rows)}
        labels = {"en": ("Village", "District", "State"), "hi": ("गाँव", "जिला", "राज्य"),
                  "ta": ("கிராமம்", "மாவட்டம்", "மாநிலம்"), "te": ("గ్రామం", "జిల్లా", "రాష్ట్రం")}
        state = {
            "language": address.language,
            "conversation": [{"role": "user", "text": ", ".join(
                f"{label}: {value}" for label, value in zip(labels[address.language],
                    (village, address.district, address.state)) if value
            )}],
            "candidates": candidates,
        }
        result = self.agent.predict(state, self.questions, max_len=512)["answers"]
        selected = result["best_geographic_candidate"]["choice"]
        if selected not in candidates:
            return {"model": "laya", "status": "unresolved"}
        _, _, district, region = rows[int(selected.split("_")[1])]
        return {"model": "laya", "status": "candidate", "district": district, "state": region}

@app.function(image=image, timeout=85, max_containers=2,
              secrets=[modal.Secret.from_name("serveup-laya-inference")])
@modal.asgi_app()
def resolve():
    api = FastAPI()

    @api.post("/")
    def resolve_address(address: Address, authorization: str = Header(default="")):
        expected = ("Bearer " + os.environ["LAYA_UPSTREAM_TOKEN"]).encode()
        if not hmac.compare_digest(authorization.encode(), expected):
            raise HTTPException(401)
        return Resolver().resolve.remote(address.model_dump())

    @api.post("/intake")
    def intake(payload: dict, authorization: str = Header(default="")):
        expected = ("Bearer " + os.environ["LAYA_UPSTREAM_TOKEN"]).encode()
        if not hmac.compare_digest(authorization.encode(), expected):
            raise HTTPException(401)
        return Resolver().intake.remote(payload)

    return api
