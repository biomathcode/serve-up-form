import json
from collections import Counter
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak

HERE = Path(__file__).resolve().parent
rows = json.loads((HERE / 'data/results-baseline.json').read_text())
samples = {row['id']: row for row in map(json.loads, (HERE / 'data/samples.jsonl').read_text().splitlines())}
out = HERE.parents[1] / 'output/pdf/serve-up-evaluation.pdf'
out.parent.mkdir(parents=True, exist_ok=True)

INK = colors.HexColor('#232137')
MUTED = colors.HexColor('#56536b')
PURPLE = colors.HexColor('#604291')
PAPER = colors.HexColor('#f6f2fb')
LINE = colors.HexColor('#e2daeb')
GREEN = colors.HexColor('#24654c')

def style(name, size, leading, color=INK, font='Helvetica', **kwargs):
    return ParagraphStyle(name, fontName=font, fontSize=size, leading=leading, textColor=color, alignment=TA_LEFT, **kwargs)

BODY = style('body', 10, 15, spaceAfter=9)
SMALL = style('small', 8.3, 12, MUTED, spaceAfter=6)
LABEL = style('label', 9, 13, PURPLE, 'Helvetica-Bold', spaceAfter=8)
TITLE = style('title', 29, 32, INK, 'Helvetica-Bold', spaceAfter=10)
H2 = style('h2', 15, 19, INK, 'Helvetica-Bold', spaceBefore=10, spaceAfter=7)
METRIC = style('metric', 23, 27, PURPLE, 'Helvetica-Bold')
TH = style('th', 8.3, 11, colors.white, 'Helvetica-Bold')
TD = style('td', 8.7, 11)
TD_STRONG = style('td-strong', 8.7, 11, INK, 'Helvetica-Bold')

labels = dict(kisan='PM-KISAN', ujjwala='Ujjwala', rural='Rural work', eshram='eShram', vishwakarma='PM Vishwakarma')
field_labels = dict(need='Assistance requested', name='Name', village='Village or town', district='District', state='State or UT', land='Cultivable land', connection='Existing LPG connection', household='Adults seeking work', occupation='Work or trade')
filters = {
    'complete': lambda r: r['allCorrect'] and r['serviceMatch'] and r['allPresent'] and r['ready'],
    'exact': lambda r: r['allCorrect'] and r['serviceMatch'],
    'redacted': lambda r: r['idRedacted'],
    'false': lambda r: r['falseReady'],
    'match': lambda r: r['serviceMatch'],
}

def count(items, threshold):
    return sum(map(filters[threshold], items))

def ratio(items, threshold):
    return f'{count(items, threshold)}/{len(items)}'

def p(txt, s=BODY):
    return Paragraph(txt, s)

def grid(headers, content, widths):
    body = [[p(header, TH) for header in headers]]
    body += [[p(str(value), TD_STRONG if i == 0 else TD) for i, value in enumerate(row)] for row in content]
    table = Table(body, colWidths=widths, hAlign='LEFT', repeatRows=1)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), PURPLE),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, PAPER]),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
        ('LEFTPADDING', (0, 0), (-1, -1), 9),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('LINEBELOW', (0, -1), (-1, -1), .45, LINE),
    ]))
    return table

def section(number, title, description):
    return [p('SERVE UP / EVALUATION / ' + number, LABEL), p(title, TITLE), p(description)]

def group(key, value):
    return [row for row in rows if row[key] == value]

complete_inputs = [r for r in rows if r['allPresent']]
missing_inputs = [r for r in rows if not r['allPresent']]
leaked = sum(r['idInFields'] for r in rows)
pdf_pass = sum(r['pdf'] == 'round-trip passed' for r in rows)
pdf_fail = sum(r['pdf'] == 'round-trip failed' for r in rows)
ready = sum(r['ready'] for r in rows)
story = section('01', 'Can Serve Up fill the form?', 'A baseline evaluation of first-paragraph extraction across five government-service templates, using 100 fictional applicant profiles.')
cards = [[p(value, METRIC), p(label, SMALL)] for value, label in [
    (ratio(rows, 'exact'), 'Correct extraction and template'),
    (ratio(complete_inputs, 'complete'), 'Complete inputs ready and correct'),
    (ratio(rows, 'redacted'), 'Aadhaar test values redacted'),
]]
card = Table([[x[0] for x in cards], [x[1] for x in cards]], colWidths=[168]*3, hAlign='LEFT')
card.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),PAPER),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),12),('TOPPADDING',(0,0),(-1,0),9),('BOTTOMPADDING',(0,-1),(-1,-1),7)]))
story += [card, Spacer(1, 12), p('What the results mean', H2),
    p(f'The app selected the intended template in <b>{ratio(rows, "match")}</b> cases. It marked {ready} drafts ready, and <b>{count(rows, "false")}</b> of those had an incorrect field, a wrong template, or an answer that should have remained blank.'),
    p(f'All {len(missing_inputs)} cases with intentionally omitted answers stayed in the follow-up flow. In contrast, all ten punctuation-free examples reached a ready state with incorrect values.'),
    p(f'{len(rows)-count(rows,"redacted")} synthetic Aadhaar values survived transcript redaction, and <b>{leaked}</b> appeared inside captured field values. Aadhaar is outside the application schema. The expected behavior is removal from both surfaces.'),
    p('Dataset and scoring', H2),
    p('Each template has 10 English and 10 Hindi paragraphs. Inputs cover labeled answers, different ordering, informal speech, code-switching, corrections, missing details, and multiple number formats. The evaluator calls the same redaction, intent matching, and field extraction code used by the app.'),
    p('Exact cases require the intended template and matching values for every supplied field. Omitted fields must remain blank. Comparison ignores case, spacing, Unicode composition, and terminal punctuation. Draft readiness uses the app’s local required-field check.'),
    p(f'<b>PDF check.</b> {pdf_pass}/{pdf_pass + pdf_fail} generated English PDFs preserved the extracted values when reimported. This verifies export fidelity for tested outputs, including any extraction errors they already contained.', SMALL),
    p('Scope excludes microphone transcription, multi-turn recovery, live Jev routing, and browser-generated Hindi PDF appearance. The corpus is deliberately balanced and adversarial. Its scores are not estimates for production traffic.', SMALL),
    PageBreak()]

story += section('02', 'Extraction by language and field', 'Field scores use only cases where the applicant actually supplied the information. Correct blanks are tracked separately.')
story += [grid(['Language','Cases','Template correct','Exact case','False ready'], [
    [label,len(g),ratio(g,'match'),ratio(g,'exact'),count(g,'false')]
    for key, label in [('en','English'),('hi','Hindi')] for g in [group('language',key)]
], [124,60,110,103,107]), Spacer(1,12), p('Required fields', H2)]
field_rows = []
for key, label in field_labels.items():
    scores = Counter(row['fields'][key] for row in rows if key in row['fields'])
    supplied = sum(scores[k] for k in ('correct','missing','incorrect'))
    field_rows.append([label, f'{scores["correct"]}/{supplied}', scores['missing'], scores['incorrect'], scores['correct blank']])
story += [grid(['Field','Correct / supplied','Missing','Incorrect','Correct blank'],field_rows,[170,94,68,76,96]),
    p('Unpunctuated input is the main cause of wrong values. Location labels can absorb the words that follow them. In one case, the Aadhaar test string was captured along with a required location.', SMALL),
    p('Template coverage', H2),
    grid(['Template','Cases','Template correct','Exact case','False ready'], [
        [label,len(g),ratio(g,'match'),ratio(g,'exact'),count(g,'false')] for key,label in labels.items() for g in [group('service',key)]
    ], [124,60,110,103,107]), PageBreak()]

story += section('03', 'Where the parser breaks', 'The test language labels describe the dominant language of each paragraph. Code-switched cases intentionally mix Hindi and English inside a single response.')
style_rows = []
for name in dict.fromkeys(r['style'] for r in rows):
    g = group('style',name)
    style_rows.append([name,ratio(g,'match'),ratio(g,'exact'),count(g,'false')])
story += [grid(['Input pattern','Template correct','Exact case','False ready'],style_rows,[227,100,91,86]),
    p('Failure examples', H2),
    p('<b>SU-004, punctuation-free.</b> The draft was marked ready even though names and locations absorbed neighboring labels. Treat label boundaries and transcript pauses as possible field boundaries.'),
    p('<b>SU-005, informal English.</b> The user introduced herself with an informal contraction and described the location in prose. The app found the goal but did not reliably capture applicant and address details.'),
    p('<b>SU-056, code-switching.</b> The rural work goal matched the generic assistance parser instead of the rural registration template. The generic draft was then treated as ready.'),
    p('Suggested release checks', H2),
    p('Block completion when a required field contains another field label or unresolved conflicting text. Ask for confirmation when the service is unclear. Add a spoken-input regression set that covers complete paragraphs without punctuation.'),
    PageBreak()]

story += section('04', 'Aadhaar redaction and PDF checks', 'Every sample includes a unique, 12-digit test value deliberately generated to fail the Aadhaar Verhoeff checksum. The report omits the raw test numbers.')
fmt_rows = []
for fmt in dict.fromkeys(r['aadhaarFormat'] for r in rows):
    g = group('aadhaarFormat',fmt)
    display = {'plain':'Contiguous ASCII digits','spaces':'Space-separated ASCII digits','hyphens':'Hyphenated ASCII digits','Devanagari':'Devanagari digits','mixed separators':'Mixed separators'}.get(fmt,fmt)
    fmt_rows.append([display,len(g),count(g,'redacted'),sum(r['idInFields'] for r in g)])
story += [grid(['Format','Cases','Redacted','Appeared in a field'],fmt_rows,[230,62,89,123]),
    p('Priority fix', H2),
    p('Redact Unicode decimal digits and common separators before field extraction, while preserving the rest of the paragraph. Add a second check before exposing transcript entries or producing a PDF. Make zero retained test Aadhaar values the regression target.'),
    p('What PDF round-trip verifies', H2),
    p(f'Every checked PDF was generated by the app’s PDF writer and reimported by the app’s PDF reader. {pdf_pass} passed and {pdf_fail} failed. The automated check only covers English ready-to-export outputs supported by the Node runner. Validate the Hindi browser export separately with rendered-page checks.'),
    p('Reproduce the evaluation', H2),
    p('<b>Runner</b>  evals/serve-up/run.mjs<br/><b>100 paragraphs and expected fields</b>  evals/serve-up/data/samples.jsonl<br/><b>Per-case outcomes</b>  evals/serve-up/data/results.csv<br/><b>Captured values and diagnostics</b>  evals/serve-up/data/results.json'),
    p('Run <font name="Courier">node evals/serve-up/run.mjs</font> from the repository root. A field is scored incorrect if it is populated with the wrong value, even when the app is able to create a PDF.', SMALL)]

def footer(canvas, doc):
    width, _ = A4
    canvas.setStrokeColor(LINE)
    canvas.line(45, 46, width - 45, 46)
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(45, 32, 'Serve Up    /    100-case synthetic baseline    /    29 Nov 2026')
    canvas.drawRightString(width - 45, 32, str(doc.page))

document = SimpleDocTemplate(str(out), pagesize=A4, rightMargin=45, leftMargin=45, topMargin=43, bottomMargin=61,
                             title='Serve Up - 100-case bilingual form evaluation', author='Serve Up')
document.build(story, onFirstPage=footer, onLaterPages=footer)
print(out)
