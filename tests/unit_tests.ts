/**
 * LoanGuard Automated Test Suite (Zero-Dependency TypeScript via Node.js)
 * 
 * Tests:
 * 1. Financial formatting and Indian Rupee grouping (formatINR)
 * 2. Safe financial parsing (parseFinancialNumber)
 * 3. Household income addition and string concatenation prevention
 * 4. Prediction evaluation deterministic engine (evaluateDemoLoan)
 * 5. Dashboard metric calculations and rate handling
 */

import {
  formatINR,
  parseFinancialNumber,
  calculateHouseholdIncome,
  calculateEstimatedEMI,
  FINANCIAL_BOUNDS,
} from '../frontend/src/utils/finance.ts'

import { evaluateDemoLoan } from '../frontend/src/services/predictionService.ts'
import type { Application, FormData } from '../frontend/src/types/index.ts'

let passed = 0
let failed = 0

function assert(condition: boolean, message: string) {
  if (condition) {
    passed++
    console.log(`  ✓ PASS: ${message}`)
  } else {
    failed++
    console.error(`  ✗ FAIL: ${message}`)
  }
}

function assertEquals<T>(actual: T, expected: T, message: string) {
  if (actual === expected) {
    passed++
    console.log(`  ✓ PASS: ${message}`)
  } else {
    failed++
    console.error(`  ✗ FAIL: ${message} (Expected "${expected}", got "${actual}")`)
  }
}

console.log('\n--- 1. Testing Financial Formatting (formatINR) ---')
// Note: Intl formatting may use non-breaking space (\u00A0) or standard space depending on environment.
const normalizeSpace = (s: string) => s.replace(/[\u00A0\s]/g, ' ')
assertEquals(normalizeSpace(formatINR(50000)), '₹50,000', 'Formats ₹50,000 correctly')
assertEquals(normalizeSpace(formatINR(100000)), '₹1,00,000', 'Formats ₹1,00,000 with Indian grouping')
assertEquals(normalizeSpace(formatINR(1250000)), '₹12,50,000', 'Formats ₹12,50,000 (12.5 lakh)')
assertEquals(normalizeSpace(formatINR(0)), '₹0', 'Formats ₹0 correctly')
assertEquals(normalizeSpace(formatINR(NaN)), '₹0', 'Handles NaN safely without crashing')
assertEquals(normalizeSpace(formatINR(undefined)), '₹0', 'Handles undefined safely')
assertEquals(normalizeSpace(formatINR(null)), '₹0', 'Handles null safely')

console.log('\n--- 2. Testing Safe Parsing (parseFinancialNumber) ---')
assertEquals(parseFinancialNumber('50000'), 50000, 'Parses clean string')
assertEquals(parseFinancialNumber('50,000'), 50000, 'Strips commas')
assertEquals(parseFinancialNumber(' ₹ 1,25,000 '), 125000, 'Strips currency symbols and whitespace')
assertEquals(parseFinancialNumber(''), 0, 'Empty string returns 0')
assertEquals(parseFinancialNumber('abc'), 0, 'Invalid string returns 0')
assertEquals(parseFinancialNumber(-500), -500, 'Preserves numeric negative for validation checks')

console.log('\n--- 3. Testing Household Income & Concatenation Defect Fix ---')
// This directly tests the bug where "44888" and "888888" could be string-concatenated to "44888888888"
const sampleApplicantIncome = '44888'
const sampleCoApplicantIncome = '888888'
const totalHouseholdIncome = calculateHouseholdIncome(sampleApplicantIncome, sampleCoApplicantIncome)
assertEquals(totalHouseholdIncome, 933776, 'Numeric addition of 44,888 + 888,888 = 933,776')
assert(
  totalHouseholdIncome !== 44888888888,
  'Guarantees NO string concatenation bug ("44888" + "888888" !== 44888888888)',
)
assertEquals(
  calculateHouseholdIncome('50000', ''),
  50000,
  'Applicant income with empty co-applicant income is strictly 50000',
)
assertEquals(
  calculateHouseholdIncome('50000', '0'),
  50000,
  'Applicant income with 0 co-applicant income is strictly 50000',
)
assertEquals(
  calculateHouseholdIncome(undefined, null),
  0,
  'Undefined / null inputs return 0 gracefully',
)

console.log('\n--- 4. Testing Principal EMI Estimation ---')
// 25 lakh over 360 months (30 years) = 2,500,000 / 360 = 6944.44
const emi = calculateEstimatedEMI('25', '360')
assert(Math.round(emi) === 6944, 'Calculates 25 lakh over 360 months principal installment (~₹6,944/mo)')
assertEquals(calculateEstimatedEMI('0', '360'), 0, '0 loan amount yields 0 EMI')
assertEquals(calculateEstimatedEMI('25', '0'), (25 * 100000) / 360, '0 tenure falls back to default 360 months')

console.log('\n--- 5. Testing Demo Loan Evaluation (evaluateDemoLoan) ---')
const goodApplicant: FormData = {
  gender: 'Female',
  married: 'Married',
  dependents: '1',
  education: 'Graduate',
  selfEmployed: 'No',
  income: '65000',
  coIncome: '25000',
  amount: '20',
  term: '360',
  credit: 'Good',
  zone: 'Semi-Urban',
}

const goodResult = evaluateDemoLoan(goodApplicant)
assertEquals(goodResult.outcome, 'Approved', 'High-credit graduate with good income is Approved')
assertEquals(goodResult.risk, 'Low', 'Assigned Low risk tier')
assert(goodResult.score >= 75, `Score is in Low risk range (Score: ${goodResult.score})`)
assertEquals(goodResult.income, 90000, 'Total household income recorded as 90,000')

const riskyApplicant: FormData = {
  gender: 'Male',
  married: 'Single',
  dependents: '0',
  education: 'Not graduate',
  selfEmployed: 'Yes',
  income: '15000',
  coIncome: '0',
  amount: '80',
  term: '180',
  credit: 'Poor',
  zone: 'Rural',
}

const riskyResult = evaluateDemoLoan(riskyApplicant)
assertEquals(riskyResult.outcome, 'Not approved', 'Low income, high loan, poor credit is Not approved')
assertEquals(riskyResult.risk, 'High', 'Assigned High risk tier')
assert(riskyResult.score < 50, `Score is in High risk range (Score: ${riskyResult.score})`)

console.log('\n--- 6. Testing Dashboard Metric Calculations ---')
function calculateApprovalRate(apps: Application[]): number {
  const approvedCount = apps.filter((a) => a.outcome === 'Approved').length
  return apps.length ? Math.round((approvedCount / apps.length) * 100) : 0
}

assertEquals(calculateApprovalRate([]), 0, 'Empty portfolio calculates 0% approval rate safely without NaN')

const mockApps: Application[] = [
  { id: '1', date: '', amount: 10, income: 50000, outcome: 'Approved', risk: 'Low', score: 80, zone: 'Urban', education: 'Graduate', credit: 'Good', term: 360 },
  { id: '2', date: '', amount: 20, income: 40000, outcome: 'Approved', risk: 'Low', score: 78, zone: 'Rural', education: 'Graduate', credit: 'Good', term: 360 },
  { id: '3', date: '', amount: 50, income: 20000, outcome: 'Not approved', risk: 'High', score: 35, zone: 'Rural', education: 'Not graduate', credit: 'Poor', term: 180 },
]

assertEquals(calculateApprovalRate(mockApps), 67, 'Calculates 2/3 as 67% approval rate')

console.log(`\n========================================`)
console.log(`Test Results: ${passed} Passed, ${failed} Failed`)
console.log(`========================================\n`)

if (failed > 0) {
  process.exit(1)
}
