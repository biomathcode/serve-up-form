# Serve Up

Speak or type the form you want and the details you already know. Serve Up prepares an editable draft for 21 Indian public-service templates in English, Hindi, Tamil and Telugu.

[Open the live app](https://serve-up.sharma-pratik2016.workers.dev) · [Investor deck (PDF)](output/pdf/serve-up-investor-deck.pdf) · [Laya model on Hugging Face](https://huggingface.co/biomathcode/serveup-laya-nationwide-v3) · [Pratik Sharma on GitHub](https://github.com/biomathcode)

## Try a first message

> मेरा नाम प्रतीक शर्मा है। मैं मांगरोला, देवास, मध्य प्रदेश से आता हूँ, और मुझे PM किसान Farmer Support की service चाहिए।

Serve Up selects PM-KISAN, fills in the supplied name and address, and asks whether the family owns cultivable land. Review the draft and export a fillable PDF for use with the official application channel.

## How intake works

- The browser extracts fields locally. On the first message, it also requests three decisions from the selected provider, Jev or Laya, for the applicant’s name, location and form. Local routing continues if a decision times out.
- Sarvam Bulbul v3 generates the fixed voice prompts ahead of time. The app plays those recordings during intake. Dictation availability depends on the browser.
- The service worker caches the app and prompts after the first successful load. Typed intake and PDF generation can then continue offline.

## Model evaluation

Serve Up Laya address-v2 chose the expected locality or reason to defer in 418 of 500 synthetic cases (83.6%). Jev 1.14.0 scored 280/500 (56.0%). Jev performed better on partial addresses. The newer Nationwide v3 checkpoint has a separate district-held-out evaluation. [500-case comparison (PDF)](output/pdf/serve-up-three-model-comparison-500.pdf) · [Nationwide v3 model card](https://huggingface.co/biomathcode/serveup-laya-nationwide-v3)

## Quick Start

### Option 1: Docker (Recommended)

1. Copy the example environment file (optional—the app works without API keys using local fallback):
   ```bash
   cp .env.example .env
   ```

2. Build and run the production preview container on port `4173`:
   ```bash
   docker compose up --build
   ```
   Open [http://localhost:4173](http://localhost:4173).

3. For hot-reloading development on port `5173`:
   ```bash
   docker compose --profile dev up
   ```

### Option 2: Local Node.js

```bash
npm install
npm run dev
```

### Option 3: Deploy to Cloudflare Workers

```bash
npm run deploy
```

### Model and audio configuration

Set the Worker secret `JEV_API_KEY` for hosted Jev decisions. Laya requests use the server-side `LAYA_ENDPOINT` and `LAYA_UPSTREAM_TOKEN`. To regenerate missing recordings, set `SARVAM_API_KEY` in a local `.env` and run `npm run audio:generate`. Pass a prompt key to refresh its existing recordings, for example `npm run audio:generate -- ready`.

## Creator

Pratik Sharma built Serve Up after seeing his father coordinate documentation for crop-relief applications. [GitHub profile](https://github.com/biomathcode)
