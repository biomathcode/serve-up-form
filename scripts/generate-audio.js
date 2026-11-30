import { access, mkdir, writeFile } from 'node:fs/promises'
import { copy } from '../src/copy.js'
import { fields } from '../src/conversation.js'

const refresh = new Set(process.argv.slice(2))
const key = process.env.SARVAM_API_KEY
if (!key) throw new Error('SARVAM_API_KEY is required')
const directory = new URL('../src/audio/', import.meta.url)
await mkdir(directory, { recursive: true })

const locales = ['en', 'hi', 'ta', 'te']
for (const [language, messages] of Object.entries(copy)) {
  const index = locales.indexOf(language) + 4
  const prompts = { ready: messages.ready, understood: messages.understood, complete: messages.complete, imported: messages.imported }
  prompts['complete-identity'] = messages.complete + ' ' + messages.identityReminder
  for (const [field, text] of Object.entries(messages.locationRetry)) prompts[field + '-retry'] = text
  for (const [field, labels] of Object.entries(fields)) prompts[field] = labels[index]

  for (const [name, text] of Object.entries(prompts)) {
    const file = new URL(language + '-' + name + '.mp3', directory)
    if (!refresh.has(name) && await access(file).then(() => true, () => false)) continue
    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
      body: JSON.stringify({ text, language_code: language + '-IN', speaker: 'ritu', model: 'bulbul:v3', output_audio_codec: 'mp3' }),
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) throw new Error('Sarvam returned HTTP ' + response.status)
    const { audios } = await response.json()
    if (!audios?.[0]) throw new Error('Sarvam returned no audio')
    await writeFile(file, Buffer.from(audios[0], 'base64'))
    console.log('Generated ' + language + '-' + name)
  }
}
