import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import A4
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak

HERE = Path(__file__).resolve().parent
data = HERE / 'data'
old = json.loads((data / 'results-baseline.json').read_text())
new = json.loads((data / 'results.json').read_text())
first = json.loads((data / 'jev-results-first-prompt.json').read_text())
latest = json.loads((data / 'jev-results.json').read_text())
holdout = json.loads((data / 'holdout-results.json').read_text())
path = HERE.parents[1] / 'output/pdf/serve-up-evaluation-update.pdf'
path.parent.mkdir(parents=True, exist_ok=True)
styles = getSampleStyleSheet()
styles['BodyText'].leading = 15
styles['BodyText'].spaceAfter = 8
styles['Title'].textColor = colors.HexColor('#352448')
styles['Title'].fontSize = 27
styles['Title'].leading = 32
styles['Title'].alignment = 0
styles['Heading2'].textColor = colors.HexColor('#604291')
purple = colors.HexColor('#604291')
paper = colors.HexColor('#f6f2fb')

def p(text, style='BodyText'):
    return Paragraph(text, styles[style])

def table(values, widths):
    t = Table(values, colWidths=widths, hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),purple),('TEXTCOLOR',(0,0),(-1,0), colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),('FONTNAME',(0,1),(-1,-1),'Helvetica'),
        ('FONTSIZE',(0,0),(-1,-1),9),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,paper]),
        ('LEFTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),
    ]))
    return t

def metric(rows, match):
    return str(sum(match(row) for row in rows))

checks = [
    ('Correct template and supplied fields', lambda r: r['allCorrect'] and r['serviceMatch']),
    ('Complete and correct on full inputs', lambda r: r['allPresent'] and r['allCorrect'] and r['serviceMatch'] and r['ready']),
    ('Incorrect drafts marked ready', lambda r: r['falseReady']),
    ('Aadhaar test values redacted', lambda r: r['idRedacted']),
    ('Aadhaar test values retained in fields', lambda r: r['idInFields']),
    ('English PDF round-trips passed', lambda r: r['pdf'] == 'round-trip passed'),
]
decision = [
    ['Routing policy','Matches expected follow-up'],
    ['Local default alone',metric(latest, lambda r:r['query']['focus']==r['expected']) + '/12'],
    ['First Jev Choice + broad Noul gate',metric(first, lambda r:r['question']==r['expected']) + '/12'],
    ['Revised Choice alone',metric(latest, lambda r:r.get('answers',{}).get('next_field',{}).get('choice')==r['expected']) + '/12'],
    ['Revised Choice + specific Noul gate',metric(latest, lambda r:r['question']==r['expected']) + '/12'],
]
story = [
    p('SERVE UP / EVALUATION UPDATE', 'Heading2'),
    p('Stronger extraction and Aadhaar redaction', 'Title'),
    p('Before-and-after rerun of the original 100 synthetic English and Hindi paragraphs. The same cases were used to diagnose failures and check the fixes.'),
    table([['Metric','Baseline','Updated']] + [[label,metric(old,match),metric(new,match)] for label,match in checks],[329,84,92]),
    Spacer(1,14),
    p('What changed','Heading2'),
    p('The parser now separates adjacent field labels and introductions even when punctuation is missing, recognizes additional address constructions and service phrases, and leaves suspicious location values blank for clarification.'),
    p('Aadhaar redaction recognizes 12-digit sequences with Unicode digits, grouped segments and common separators. Explicitly labeled long IDs are also masked when grouped unevenly. Redaction deliberately does not depend on checksum validity.'),
    p('The app stores no Aadhaar field in its templates. For services that require it, the completion message directs applicants to the official portal or authorized service centre.'),
    p('Additional checks','Heading2'),
    p(f'<b>{sum(r["passed"] for r in holdout)}/{len(holdout)}</b> additional hand-written cases passed, including corrections, an ambiguous surname, and individually spaced Devanagari digits. This small set does not estimate accuracy on real traffic. The extraction eval does not simulate microphone transcription.'),
    PageBreak(),
    p('SERVE UP / EVALUATION UPDATE', 'Heading2'),
    p('Jev follow-up decisions', 'Title'),
    p('Twelve live cases tested the production REST request shape. The model received only template names and required-field metadata.'),
    table(decision,[335,170]),
    Spacer(1,14),
    p('Choice ranks the unanswered fields','Heading2'),
    p('Allowed choices come from the form schema. The prompt prioritizes clarifying the service objective first and finishing the current address topic when the user has just supplied an address field.'),
    p('Noul answers a specific yes/no question','Heading2'),
    p('Should the next question stay on the address topic instead of moving to the non-address default? The answer is actionable only when the template is known, a recent and a missing address field both exist, and the default is unrelated.'),
    p('The app accepts an override only when Choice confidence is at least 0.55, selected probability is at least 0.65, Noul is at least 0.65, and the candidate passes the local schema and address checks. Timeouts, invalid choices, and uncertain responses keep the local default.'),
    p('Next eval expansion','Heading2'),
    p('Collect a held-out suite of accented speech transcripts, transliterated Hindi and multi-turn corrections. Track exact values, false completion and ID leakage separately from the question-selection score. Evaluate probability thresholds on a different set from the one used to tune prompts.'),
    p('Re-run locally with <font name="Courier">node evals/serve-up/run.mjs</font> and <font name="Courier">node evals/serve-up/holdout.mjs</font>. Use <font name="Courier">node --env-file=.env evals/serve-up/jev.mjs --live</font> for the live typed requests.'),
]

def footer(canvas, doc):
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(purple)
    canvas.drawString(45, 32, 'Serve Up   /   Evaluation update')
    canvas.drawRightString(550, 32, str(doc.page))

SimpleDocTemplate(str(path), pagesize=A4, topMargin=40, leftMargin=45, rightMargin=45, bottomMargin=55,
                  title='Serve Up evaluation update').build(story,onFirstPage=footer,onLaterPages=footer)
print(path)
