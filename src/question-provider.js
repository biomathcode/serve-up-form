import { applicationFields, fields } from './conversation.js'
import { services } from './services.js'

const choiceConfidence = 0.55
const choiceProbability = 0.65
const noulProbability = 0.65
const locationFields = ['village', 'district', 'state']
const labels = {
  need: 'Clarify which service the applicant wants so the correct form can be selected.',
  name: 'Ask how the applicant’s full name should appear on the draft.',
  village: 'Ask for the village or town in the applicant’s address.',
  district: 'Ask which district the village or town belongs to.',
  state: 'Ask for the state or union territory.',
  land: 'Confirm whether the family owns cultivable land.',
  connection: 'Confirm whether the household already has an LPG connection.',
  household: 'Ask which adults in the household want work and their ages.',
  occupation: 'Ask what work or traditional trade the applicant practises.',
  cropDetails: 'Ask which season, crop, and land area should be insured.',
  housingStatus: 'Ask about the applicant’s current housing condition.',
  electricityDetails: 'Ask about roof ownership, solar capacity, or electricity consumer details.',
  rationAction: 'Ask which ration card action is requested (new card, add member, transfer, or e-KYC).',
  healthBasis: 'Ask for the Ayushman Bharat eligibility basis (ration card, SECC, or 70+ senior citizen).',
  pensionType: 'Ask which social security pension category applies (old age, widow, or disability).',
  insurancePlan: 'Ask which Jan Suraksha insurance plan is requested (PMSBY, PMJJBY, or both).',
  loanDetails: 'Ask about the business activity and MUDRA loan tier needed.',
  vendingDetails: 'Ask what items the street vendor sells and their Vending ID or LoR status.',
  bankAction: 'Ask whether the applicant wants a new Jan Dhan account, RuPay card, or Aadhaar seeding.',
  girlChildDetails: 'Ask for the girl child’s name and age (under 10 years).',
  maternityStage: 'Ask for the child order and MCP registration stage.',
  educationDetails: 'Ask about the student’s current class or course and scholarship category.',
  voterAction: 'Ask whether the applicant needs a new Voter ID, correction, or address transfer.',
  panAction: 'Ask whether the applicant wants a new PAN, correction, or Aadhaar-PAN link.',
  certificateType: 'Ask which e-District certificate is needed (income, caste, domicile, or birth/death).',
}

export function buildQuestionRequest(query) {
  const { missing, focus, service, recent } = query
  const recentLocation = recent.filter(field => locationFields.includes(field))
  const missingLocation = missing.filter(field => locationFields.includes(field))
  return {
    model: 'jev-latest',
    state: {
      template: service ? services[service].title[0] : 'General service intake',
      default_follow_up: focus,
      unanswered_required_fields: missing,
      fields_confirmed_in_latest_reply: recent,
      location_fields_confirmed_in_latest_reply: recentLocation,
      missing_location_fields: missingLocation,
    },
    questions: {
      next_field: {
        type: 'choice',
        instructions: 'Choose exactly one of the unanswered required fields to ask about next. Resolve the service objective before asking for identity or address. When the last reply confirms an address field and some address fields are still missing, choose from missing_location_fields to finish the current address topic. Prefer district after village, village after district if village is missing, and state after district when village is already known. Otherwise keep the default. Never ask for an Aadhaar, bank, or other document number. Do not infer any value or decide eligibility.',
        criteria: Object.fromEntries(missing.map(field => [field, labels[field] ?? fields[field]?.[0] ?? field])),
      },
      override_default: {
        type: 'noul',
        instructions: 'Should the next question stay on the address topic instead of moving to the non-address default? Answer yes exactly when the template is known, the latest reply confirmed at least one address field, at least one address field is still missing, and the default is name or a non-address scheme field.',
        criteria: {
          true: 'The template is known, both address lists are nonempty, and the default is a non-address field other than the service objective.',
          false: 'Any condition is missing, or the default already asks about an address field or the service objective.',
        },
      },
    },
  }
}

export function selectQuestion(query, answers) {
  const choice = answers?.next_field
  const override = answers?.override_default?.noul
  const candidate = choice?.choice
  const allowed = query.missing.includes(candidate)
  const certain = choice?.confidence >= choiceConfidence && choice?.probabilities?.[candidate] >= choiceProbability
  const continuesAddress = query.service && query.recent.some(field => locationFields.includes(field)) &&
    locationFields.includes(candidate) && !locationFields.includes(query.focus) && query.focus !== 'need'
  const canOverride = continuesAddress && allowed && certain && override >= noulProbability
  return canOverride ? candidate : query.focus
}

export async function requestQuestionDecision(key, query) {
  const response = await fetch('https://api.typesafe.ai/v1/systemone', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(buildQuestionRequest(query)),
    signal: AbortSignal.timeout(2000),
  })
  if (!response.ok) throw new Error('Jev returned HTTP ' + response.status)
  const result = await response.json()
  return { model: result.model, answers: result.answers, question: selectQuestion(query, result.answers) }
}

export async function decideQuestion(key, query) {
  return (await requestQuestionDecision(key, query)).question
}

export function parseQuestion(text) {
  const { missing, focus, service = null, recent = [] } = JSON.parse(text)
  if (service !== null && (typeof service !== 'string' || !Object.hasOwn(services, service))) throw new Error('Invalid template')
  const allowed = applicationFields(service)
  const validFields = value => Array.isArray(value) && new Set(value).size === value.length &&
    value.every(field => typeof field === 'string' && Object.hasOwn(fields, field) && allowed.includes(field))
  if (!validFields(missing) || missing.length < 2 || !missing.includes(focus) ||
      !validFields(recent) || recent.some(field => missing.includes(field))) throw new Error('Invalid question')
  return { missing: [...missing].sort(), focus, service, recent: [...recent].sort() }
}
