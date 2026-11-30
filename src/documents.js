import { PDFDocument, PDFTextField, StandardFonts, rgb } from 'pdf-lib'
import { applicationFields, fields } from './conversation.js'
import { details, formatAadhaarDigits, optionalFields } from './application-details.js'
import { services } from './services.js'

const aadhaarExportLabels = ['Aadhaar number', 'आधार नंबर', 'ஆதார் எண்', 'ఆధార్ నంబర్']

export async function readApplication(file) {
  const pdf = await PDFDocument.load(await file.arrayBuffer())
  const result = {}
  const labels = {
    ...fields,
    ...Object.fromEntries(Object.entries(details).map(([key, detail]) => [key, detail.labels])),
    aadhaarNumber: aadhaarExportLabels,
  }
  for (const field of pdf.getForm().getFields()) {
    const name = field.getName().trim().toLowerCase()
    const key = Object.keys(labels).find(k => [k.toLowerCase(), ...labels[k].slice(0, 4).map(label => label.toLowerCase())].includes(name))
    const value = field instanceof PDFTextField && field.getText()?.trim()
    if (key && value) result[key] = { value, origin: 'pdf' }
  }
  return result
}

async function drawShapedText(pdf, page, text, x, y, size, width) {
  if (!text) return
  // Let the browser position vowel marks and ligatures before embedding the line.
  const canvas = document.createElement('canvas')
  const ratio = 3
  const font = size * ratio + 'px "Baloo 2", sans-serif'
  canvas.width = Math.ceil(width * ratio)
  canvas.height = Math.ceil(size * 4.2 * ratio)
  const ctx = canvas.getContext('2d')
  ctx.font = font
  ctx.fillStyle = '#27202c'
  ctx.textBaseline = 'top'
  let line = ''
  let top = 0
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word
    if (line && ctx.measureText(next).width > canvas.width) {
      ctx.fillText(line, 0, top, canvas.width)
      top += size * 1.35 * ratio
      line = word
    } else {
      line = next
    }
  }
  ctx.fillText(line, 0, top, canvas.width)
  const image = await pdf.embedPng(canvas.toDataURL('image/png'))
  page.drawImage(image, { x, y: y - canvas.height / ratio + size, width, height: canvas.height / ratio })
}

export async function createApplicationPdf(values, serviceId, localeIndex, options = {}) {
  const pdf = await PDFDocument.create()
  let page = pdf.addPage([595.28, 841.89])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const service = services[serviceId]
  const defaultTitles = ['Application draft', 'आवेदन का मसौदा', 'விண்ணப்ப வரைவு', 'దరఖాస్తు ముసాయిదా']
  const title = service?.title[localeIndex] ?? defaultTitles[localeIndex] ?? defaultTitles[0]

  const coreKeys = applicationFields(serviceId)
  const extraKeys = serviceId
    ? optionalFields(serviceId).filter(key => !coreKeys.includes(key) && values[key]?.value?.trim())
    : Object.keys(details).filter(key => !coreKeys.includes(key) && values[key]?.value?.trim())

  const seen = new Set()
  const rows = []
  for (const key of [...coreKeys, ...extraKeys]) {
    if (seen.has(key)) continue
    seen.add(key)
    let textValue = values[key]?.value?.trim() ?? ''
    if (key === 'aadhaarMasked' && options.includeFullAadhaar && options.fullAadhaar) {
      textValue = formatAadhaarDigits(options.fullAadhaar)
    }
    if (key === 'bankAccount' && options.maskBankAccount && textValue.length > 4) {
      textValue = '••••••' + textValue.slice(-4)
    }
    const label = (fields[key]?.[localeIndex] ?? details[key]?.labels?.[localeIndex] ?? key)
    rows.push([key, label, textValue])
  }

  if (options.includeFullAadhaar && options.fullAadhaar && !seen.has('aadhaarMasked')) {
    rows.push(['aadhaarNumber', aadhaarExportLabels[localeIndex] ?? aadhaarExportLabels[0], formatAadhaarDigits(options.fullAadhaar)])
  }

  const hasUnicode = /[^\x00-\x7F]/.test(title + rows.flat().join(''))
  if (hasUnicode) await document.fonts.load('13px "Baloo 2"')
  const draw = (text, x, y, size, width) => hasUnicode
    ? drawShapedText(pdf, page, text, x, y, size, width)
    : page.drawText(text, { x, y, size, font })
  page.drawText('Serve Up', { x: 54, y: 780, size: 25, font })
  await draw(title, 54, 751, 15, 485)
  const form = pdf.getForm()
  let y = 705
  for (const [key, label, text] of rows) {
    if (y - 65 < 54) {
      page = pdf.addPage([595.28, 841.89])
      page.drawText('Serve Up', { x: 54, y: 780, size: 25, font })
      await draw(title, 54, 751, 15, 485)
      y = 705
    }
    await draw(label, 54, y, 12, 485)
    const field = form.createTextField(key)
    field.enableMultiline()
    field.setText(text)
    if (hasUnicode) {
      page.drawRectangle({ x: 54, y: y - 65, width: 485, height: 55, borderWidth: 0.5, borderColor: rgb(.28, .24, .31) })
      await draw(text, 61, y - 24, 13, 470)
    } else {
      field.addToPage(page, { x: 54, y: y - 65, width: 485, height: 55, borderWidth: 0.5, font })
      field.setFontSize(13)
    }
    y -= 96
  }
  form.updateFieldAppearances(font)
  return new Blob([await pdf.save()], { type: 'application/pdf' })
}
