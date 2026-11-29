import { normalizeDigits } from './application-details.js'

const multiply = [
  [0,1,2,3,4,5,6,7,8,9], [1,2,3,4,0,6,7,8,9,5], [2,3,4,0,1,7,8,9,5,6],
  [3,4,0,1,2,8,9,5,6,7], [4,0,1,2,3,9,5,6,7,8], [5,9,8,7,6,0,4,3,2,1],
  [6,5,9,8,7,1,0,4,3,2], [7,6,5,9,8,2,1,0,4,3], [8,7,6,5,9,3,2,1,0,4],
  [9,8,7,6,5,4,3,2,1,0],
]
const permute = [
  [0,1,2,3,4,5,6,7,8,9], [1,5,7,6,2,8,3,0,9,4], [5,8,0,3,7,9,6,1,4,2],
  [8,9,1,6,0,4,3,5,2,7], [9,4,5,3,1,2,6,8,7,0], [4,2,8,6,5,7,3,9,0,1],
  [2,7,9,3,8,0,6,4,1,5], [7,0,4,6,9,1,3,2,5,8],
]

export function checkAadhaar(input) {
  const number = normalizeDigits(input).replace(/[\p{Zs}\t\p{Pd}]/gu, '')
  if (!/^[2-9][0-9]{11}$/.test(number)) return { status: 'format' }
  let checksum = 0
  for (let i = 0; i < number.length; i++) {
    checksum = multiply[checksum][permute[i % 8][Number(number[number.length - i - 1])]]
  }
  return checksum === 0 ? { status: 'passed', lastFour: number.slice(-4) } : { status: 'checksum' }
}
