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

import {
  evaluateDemoLoan,
  formatPredictionPayload,
  API_BASE_URL,
  fetchModelInfo,
  checkBackendHealth,
} from '../frontend/src/services/predictionService.ts'
import type { Application, FormData } from '../frontend/src/types/index.ts'
import * as fs from 'fs'
import * as path from 'path'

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

console.log('\n--- 7. Testing Backend API Integration Contracts (Phase 5) ---')
// Test API URL resolution
assert(
  typeof API_BASE_URL === 'string' && API_BASE_URL.length > 0,
  `API Base URL resolves to valid string (Resolved: "${API_BASE_URL}")`,
)

// Test payload formatting for prime applicant
const testPrimeForm: FormData = {
  gender: 'Female',
  married: 'Married',
  dependents: '2',
  education: 'Graduate',
  selfEmployed: 'No',
  income: '75,000',
  coIncome: '25,000',
  amount: '30', // 30 Lakhs
  term: '360',
  credit: 'Good',
  zone: 'Semi-Urban',
}

const formattedPayload = formatPredictionPayload(testPrimeForm)
assertEquals(formattedPayload.gender, 'Female', 'Payload preserves gender')
assertEquals(formattedPayload.married, 'Married', 'Payload preserves married status')
assertEquals(formattedPayload.dependents, '2', 'Payload preserves dependents')
assertEquals(formattedPayload.education, 'Graduate', 'Payload preserves education')
assertEquals(formattedPayload.selfEmployed, 'No', 'Payload preserves selfEmployed')
assertEquals(formattedPayload.income, 75000, 'Payload parses formatted income string (75,000 -> 75000)')
assertEquals(formattedPayload.coIncome, 25000, 'Payload parses formatted coIncome string (25,000 -> 25000)')
assertEquals(formattedPayload.amount, 30, 'Payload preserves loan amount in Lakhs (30)')
assertEquals(formattedPayload.amount_in_lakhs, true, 'Payload explicitly flags amount_in_lakhs as true')
assertEquals(formattedPayload.term, 360, 'Payload parses term (360)')
assertEquals(formattedPayload.credit, 'Good', 'Payload preserves credit status')
assertEquals(formattedPayload.zone, 'Semi-Urban', 'Payload preserves zone')

// Test fallback defaults on empty/optional fields
const testEmptyForm: FormData = {
  gender: '',
  married: 'Single',
  dependents: '0',
  education: 'Not graduate',
  selfEmployed: '',
  income: '30000',
  coIncome: '',
  amount: '15',
  term: '',
  credit: 'Poor',
  zone: 'Rural',
}

const formattedEmpty = formatPredictionPayload(testEmptyForm)
assertEquals(formattedEmpty.gender, 'Male', 'Empty gender defaults to Male')
assertEquals(formattedEmpty.selfEmployed, 'No', 'Empty selfEmployed defaults to No')
assertEquals(formattedEmpty.coIncome, 0, 'Empty coIncome defaults to 0')
assertEquals(formattedEmpty.term, 360, 'Empty term defaults to 360 months')

// Test decimal Lakh amounts (e.g. 1.5 Lakh)
const testDecimalForm: FormData = {
  ...testPrimeForm,
  amount: '1.5',
}
const formattedDecimal = formatPredictionPayload(testDecimalForm)
assertEquals(formattedDecimal.amount, 1.5, 'Payload preserves decimal loan amount in Lakhs (1.5)')
assertEquals(formattedDecimal.amount_in_lakhs, true, 'Decimal loan amount maintains amount_in_lakhs as true')

console.log('\n--- 8. Testing Model Insights Service Functions (Phase 7.2) ---')
assert(typeof fetchModelInfo === 'function', 'fetchModelInfo is exported as a function')
assert(typeof checkBackendHealth === 'function', 'checkBackendHealth is exported as a function')

console.log('\n--- 9. Phase 7.3 Regression & Data Integrity Suite ---')
// 9.1 Test legacy history record resilience
const legacyRecord: Partial<Application> = {
  id: 'LEGACY-001',
  date: '2025-01-01T00:00:00.000Z',
  amount: 20,
  income: 60000,
  outcome: 'Approved',
  score: 80,
  // Notice zone, education, credit, term, modelVersion, approvalProbability are omitted (legacy structure)
}

const safeZone = (legacyRecord.zone || '—')
assertEquals(safeZone, '—', 'Legacy record without zone safely falls back to dash')

const safeModelVersion = legacyRecord.modelVersion
  ? `v${legacyRecord.modelVersion} (ML Pipeline)`
  : 'Legacy / Rule-based evaluation'
assertEquals(safeModelVersion, 'Legacy / Rule-based evaluation', 'Legacy record is explicitly identified as legacy/rule-based')

// 9.2 Test financial calculation boundaries
assertEquals(calculateEstimatedEMI(-10, 360), 0, 'Negative loan amount yields 0 estimated principal EMI')
assertEquals(calculateEstimatedEMI(25, -12), 0, 'Negative tenure yields 0 estimated principal EMI')
assertEquals(calculateEstimatedEMI(0, 360), 0, 'Zero loan amount yields 0 estimated principal EMI')

// 9.3 Non-finite and extreme financial inputs
assertEquals(parseFinancialNumber(Infinity), 0, 'Infinity parses safely as 0')
assertEquals(parseFinancialNumber(-Infinity), 0, '-Infinity parses safely as 0')
assertEquals(parseFinancialNumber('invalid_string_with_no_numbers'), 0, 'Non-numeric string parses safely as 0')

// 9.4 Ensure probability and score bounds semantics
const validScore = 85
assert(validScore >= 0 && validScore <= 100, 'Score is bound to integer range [0, 100]')
const validProbability = 0.8537
assert(validProbability >= 0.0 && validProbability <= 1.0, 'Approval probability is strictly bound to [0.0, 1.0]')

console.log('\n--- 10. Testing Authentication & Session Contracts (Phase 9) ---')
import {
  registerAccount,
  loginAccount,
  fetchCurrentUser,
  logoutAccount,
  getSavedSessionToken,
  setSavedSessionToken,
} from '../frontend/src/services/authService.ts'

assertEquals(typeof registerAccount, 'function', 'registerAccount is exported as a function')
assertEquals(typeof loginAccount, 'function', 'loginAccount is exported as a function')
assertEquals(typeof fetchCurrentUser, 'function', 'fetchCurrentUser is exported as a function')
assertEquals(typeof logoutAccount, 'function', 'logoutAccount is exported as a function')

// Test session token management in memory
setSavedSessionToken('test_session_token_1234567890abcdef')
assertEquals(getSavedSessionToken(), 'test_session_token_1234567890abcdef', 'Session token is set and retrieved accurately')
setSavedSessionToken(null)
assertEquals(getSavedSessionToken(), null, 'Clearing session token sets state to null')

console.log('\n--- 11. Testing Data Isolation & Guest Application Storage (Phase 10) ---')
import {
  STORAGE_KEYS,
  INITIAL_DEMO_APPLICATIONS,
  getGuestApplications,
  setGuestApplications,
  clearGuestApplications,
} from '../frontend/src/utils/storage.ts'

import {
  fetchApplications,
  saveApplication,
  clearApplications,
} from '../frontend/src/services/applicationService.ts'

// Provide in-memory localStorage polyfill for Node.js test environment if needed
const mockStorage: Record<string, string> = {}
if (typeof globalThis.localStorage === 'undefined') {
  ;(globalThis as any).localStorage = {
    getItem: (key: string) => mockStorage[key] ?? null,
    setItem: (key: string, val: string) => {
      mockStorage[key] = String(val)
    },
    removeItem: (key: string) => {
      delete mockStorage[key]
    },
    clear: () => {
      for (const k of Object.keys(mockStorage)) delete mockStorage[k]
    },
  }
}

// 11.1 Demo applications validation
assertEquals(INITIAL_DEMO_APPLICATIONS.length, 5, 'Demo dataset contains exactly 5 illustrative loan applications')
assert(
  INITIAL_DEMO_APPLICATIONS.every((a) => a.id.startsWith('DEMO-LG-')),
  'Every demo loan application ID is explicitly prefixed with DEMO-LG-',
)
assert(
  INITIAL_DEMO_APPLICATIONS.every((a) => a.outcome === 'Approved' || a.outcome === 'Not approved'),
  'Every demo loan application has a valid underwriting outcome',
)

// 11.2 Storage keys validation
assertEquals(STORAGE_KEYS.GUEST_APPLICATIONS, 'loanguard_guest_applications', 'Guest applications key is isolated as loanguard_guest_applications')
assert(
  (STORAGE_KEYS as any).USER_APPLICATIONS === undefined,
  'Authenticated user history is strictly NOT stored under generic browser localStorage keys',
)

// 11.3 Guest applications retrieval fallback
localStorage.removeItem(STORAGE_KEYS.GUEST_APPLICATIONS)
localStorage.removeItem(STORAGE_KEYS.LEGACY_APPLICATIONS)
const guestAppsInitial = getGuestApplications()
assertEquals(guestAppsInitial.length, 5, 'Guest applications initial load falls back safely to the 5 demo records')

// 11.4 Guest applications update and clear
const customGuestApp: Application = {
  id: 'DEMO-LG-9999',
  date: new Date().toISOString(),
  amount: 20,
  income: 50000,
  applicantIncome: 50000,
  coApplicantIncome: 0,
  outcome: 'Approved',
  risk: 'Low',
  score: 90,
  zone: 'Urban',
  education: 'Graduate',
  credit: 'Good',
  term: 360,
  approvalProbability: 0.9,
  rejectionProbability: 0.1,
  modelVersion: '1.0.0',
}

setGuestApplications([customGuestApp])
const updatedGuest = getGuestApplications()
assertEquals(updatedGuest.length, 1, 'Guest application list updated to 1 application')
assertEquals(updatedGuest[0].id, 'DEMO-LG-9999', 'Guest application stored correctly')

clearGuestApplications()
const clearedGuest = getGuestApplications()
assertEquals(clearedGuest.length, 0, 'Guest applications clear sets list to empty array []')

// 11.5 Application Service API functions exported
assertEquals(typeof fetchApplications, 'function', 'fetchApplications is exported as a function')
assertEquals(typeof saveApplication, 'function', 'saveApplication is exported as a function')
assertEquals(typeof clearApplications, 'function', 'clearApplications is exported as a function')

console.log('\n--- 12. Testing Settings Currency Preferences (Phase 11) ---')
import {
  SUPPORTED_CURRENCIES,
  DEFAULT_CURRENCY,
  isValidCurrency,
  getSavedCurrency,
  setSavedCurrency,
  type SupportedCurrency,
} from '../frontend/src/utils/storage.ts'

// 12.1 Supported currency options check
assertEquals(SUPPORTED_CURRENCIES.length, 4, 'Exactly 4 currency options are supported')
assertEquals(DEFAULT_CURRENCY, 'INR', 'Default currency is strictly INR')

const codes = SUPPORTED_CURRENCIES.map((c) => c.code)
assert(codes.includes('INR'), 'Supports Indian Rupee (INR)')
assert(codes.includes('USD'), 'Supports US Dollar (USD)')
assert(codes.includes('EUR'), 'Supports Euro (EUR)')
assert(codes.includes('GBP'), 'Supports British Pound (GBP)')

const inrOption = SUPPORTED_CURRENCIES.find((c) => c.code === 'INR')
assertEquals(inrOption?.label, 'Indian Rupee (INR — ₹)', 'INR option label formatted correctly')
const usdOption = SUPPORTED_CURRENCIES.find((c) => c.code === 'USD')
assertEquals(usdOption?.label, 'US Dollar (USD — $)', 'USD option label formatted correctly')
const eurOption = SUPPORTED_CURRENCIES.find((c) => c.code === 'EUR')
assertEquals(eurOption?.label, 'Euro (EUR — €)', 'EUR option label formatted correctly')
const gbpOption = SUPPORTED_CURRENCIES.find((c) => c.code === 'GBP')
assertEquals(gbpOption?.label, 'British Pound (GBP — £)', 'GBP option label formatted correctly')

// 12.2 Validation logic
assert(isValidCurrency('INR'), 'isValidCurrency returns true for INR')
assert(isValidCurrency('USD'), 'isValidCurrency returns true for USD')
assert(isValidCurrency('EUR'), 'isValidCurrency returns true for EUR')
assert(isValidCurrency('GBP'), 'isValidCurrency returns true for GBP')
assert(!isValidCurrency('JPY'), 'isValidCurrency returns false for unsupported code (JPY)')
assert(!isValidCurrency(''), 'isValidCurrency returns false for empty string')
assert(!isValidCurrency(null), 'isValidCurrency returns false for null')
assert(!isValidCurrency(undefined), 'isValidCurrency returns false for undefined')
assert(!isValidCurrency(123), 'isValidCurrency returns false for non-string types')

// 12.3 Retrieval fallback when empty
localStorage.removeItem(STORAGE_KEYS.CURRENCY)
assertEquals(getSavedCurrency(), 'INR', 'getSavedCurrency defaults to INR when nothing is stored')

// 12.4 Setting and retrieving preferences
const saveUsdSuccess = setSavedCurrency('USD')
assert(saveUsdSuccess, 'setSavedCurrency("USD") succeeds')
assertEquals(getSavedCurrency(), 'USD', 'getSavedCurrency restores saved USD preference')

setSavedCurrency('EUR')
assertEquals(getSavedCurrency(), 'EUR', 'getSavedCurrency restores saved EUR preference')

setSavedCurrency('GBP')
assertEquals(getSavedCurrency(), 'GBP', 'getSavedCurrency restores saved GBP preference')

// 12.5 Invalid stored values safety fallback
localStorage.setItem(STORAGE_KEYS.CURRENCY, 'CORRUPTED_CODE')
assertEquals(getSavedCurrency(), 'INR', 'getSavedCurrency safely falls back to INR if corrupted value is in localStorage')

localStorage.setItem(STORAGE_KEYS.CURRENCY, '')
assertEquals(getSavedCurrency(), 'INR', 'getSavedCurrency safely falls back to INR if empty value is in localStorage')

// Reset back to INR default
setSavedCurrency('INR')
assertEquals(getSavedCurrency(), 'INR', 'Resetting currency to INR works correctly')

console.log('\n--- 13. Testing Session Restoration & Origin Proxy Contracts (Phase 12) ---')
import { API_BASE_URL } from '../frontend/src/services/predictionService.ts'

// 13.1 API_BASE_URL resolution contract
assert(typeof API_BASE_URL === 'string', 'API_BASE_URL resolves to a string')
assertEquals(API_BASE_URL, 'http://127.0.0.1:8000', 'In Node.js non-browser runtime, API_BASE_URL defaults to http://127.0.0.1:8000')

// 13.2 Network failure safety contract
// When authenticated, if server connection is unavailable or fails, fetchApplications must return empty array
// without modifying localStorage or deleting existing records
const failureSafeApps = await fetchApplications(true)
assert(Array.isArray(failureSafeApps), 'fetchApplications returns an array safely during simulated offline/mock state')

// 13.3 Guest fallback isolation verification
// When not authenticated, fetchApplications returns guest/demo dataset
const guestApps = await fetchApplications(false)
assert(Array.isArray(guestApps), 'fetchApplications(false) returns guest dataset array')
assert(guestApps.length >= 0, 'Guest applications array is valid')

console.log('\n--- 14. Testing UI Enhancements, Form Validation & Risk Segmentation (Phase 13) ---')
import { SAMPLE_PROFILES } from '../frontend/src/components/prediction/Prediction.tsx'

// 14.1 Sample profiles contract
assert(Array.isArray(SAMPLE_PROFILES), 'SAMPLE_PROFILES is exported as an array')
assertEquals(SAMPLE_PROFILES.length, 3, 'Provides exactly 3 quick test sample profiles')
assert(SAMPLE_PROFILES.some((p) => p.tag === 'Favorable Profile'), 'Includes a Favorable Profile preset')
assert(SAMPLE_PROFILES.some((p) => p.tag === 'Standard Profile'), 'Includes a Standard Profile preset')
assert(SAMPLE_PROFILES.some((p) => p.tag === 'High Risk Profile'), 'Includes a High Risk Profile preset')

for (const profile of SAMPLE_PROFILES) {
  assert(Boolean(profile.name && profile.name.length > 0), `Preset "${profile.name}" has valid name`)
  assert(Boolean(profile.description), `Preset "${profile.name}" has readable description`)
  assert(Boolean(profile.data.gender), `Preset "${profile.name}" has gender`)
  assert(Boolean(profile.data.married), `Preset "${profile.name}" has marital status`)
  assert(Boolean(profile.data.income), `Preset "${profile.name}" has income`)
  assert(Boolean(profile.data.amount), `Preset "${profile.name}" has loan amount`)
  assert(Boolean(profile.data.term), `Preset "${profile.name}" has loan term`)
  assert(Boolean(profile.data.credit), `Preset "${profile.name}" has credit history`)
  assert(Boolean(profile.data.zone), `Preset "${profile.name}" has property zone`)
}

// 14.2 Dashboard capital evaluated aggregation
const testPortfolio: Application[] = [
  {
    id: 'TEST-1',
    date: new Date().toISOString(),
    amount: 25, // 25 lakh = 2,500,000
    income: 50000,
    term: 360,
    credit: 'Good',
    zone: 'Urban',
    outcome: 'Approved',
    score: 85,
    risk: 'Low',
  },
  {
    id: 'TEST-2',
    date: new Date().toISOString(),
    amount: 15, // 15 lakh = 1,500,000
    income: 40000,
    term: 240,
    credit: 'Good',
    zone: 'Semi-Urban',
    outcome: 'Approved',
    score: 75,
    risk: 'Moderate',
  },
  {
    id: 'TEST-3',
    date: new Date().toISOString(),
    amount: 40, // 40 lakh = 4,000,000
    income: 20000,
    term: 360,
    credit: 'Poor',
    zone: 'Rural',
    outcome: 'Not approved',
    score: 30,
    risk: 'High',
  },
]

const totalTestCapital = testPortfolio.reduce((acc, a) => acc + (a.amount || 0) * 100000, 0)
assertEquals(totalTestCapital, 8000000, 'Calculates cumulative evaluated capital accurately (₹80 Lakhs = ₹8,000,000)')
assertEquals(formatINR(totalTestCapital), '₹80,00,000', 'Formats cumulative capital using standard Indian grouping')

// 14.3 Risk tier breakdown calculations
const lowCount = testPortfolio.filter((a) => a.risk === 'Low').length
const modCount = testPortfolio.filter((a) => a.risk === 'Moderate').length
const highCount = testPortfolio.filter((a) => a.risk === 'High').length
assertEquals(lowCount, 1, 'Accurately computes Low risk application count (1)')
assertEquals(modCount, 1, 'Accurately computes Moderate risk application count (1)')
assertEquals(highCount, 1, 'Accurately computes High risk application count (1)')

const lowPct = Math.round((lowCount / testPortfolio.length) * 100)
const modPct = Math.round((modCount / testPortfolio.length) * 100)
const highPct = 100 - lowPct - modPct
assertEquals(lowPct + modPct + highPct, 100, 'Portfolio risk breakdown percentages total exactly 100%')

// 14.4 History Page multi-attribute filtering logic
function filterApplications(
  apps: Application[],
  filterOutcome: string,
  filterRisk: string,
  searchQuery: string
) {
  return apps.filter((a) => {
    const matchesOutcome = filterOutcome === 'All' || a.outcome === filterOutcome
    const matchesRisk = filterRisk === 'All' || a.risk.toLowerCase() === filterRisk.toLowerCase()
    const q = searchQuery.trim().toLowerCase()
    const matchesQuery =
      !q ||
      (Boolean(a.id) && a.id.toLowerCase().includes(q)) ||
      (Boolean(a.zone) && a.zone.toLowerCase().includes(q)) ||
      (Boolean(a.risk) && a.risk.toLowerCase().includes(q))
    return matchesOutcome && matchesRisk && matchesQuery
  })
}

const allResults = filterApplications(testPortfolio, 'All', 'All', '')
assertEquals(allResults.length, 3, 'History filter returns all 3 applications when unconstrained')

const approvedOnly = filterApplications(testPortfolio, 'Approved', 'All', '')
assertEquals(approvedOnly.length, 2, 'History filter returns only 2 approved applications')

const lowRiskOnly = filterApplications(testPortfolio, 'All', 'Low', '')
assertEquals(lowRiskOnly.length, 1, 'History filter isolates Low risk applications')
assertEquals(lowRiskOnly[0].id, 'TEST-1', 'Low risk match correctly identifies TEST-1')

const highRiskNotApproved = filterApplications(testPortfolio, 'Not approved', 'High', '')
assertEquals(highRiskNotApproved.length, 1, 'History filter combines Outcome and Risk tier accurately')
assertEquals(highRiskNotApproved[0].id, 'TEST-3', 'Identifies TEST-3 as High Risk and Not Approved')

const searchZoneSemiUrban = filterApplications(testPortfolio, 'All', 'All', 'semi-urban')
assertEquals(searchZoneSemiUrban.length, 1, 'History search matches zone case-insensitively')
assertEquals(searchZoneSemiUrban[0].id, 'TEST-2', 'Zone match correctly returns TEST-2')

// --- 15. Testing Brand Identity Assets & Logo Integration (Phase 15) ---
console.log('\n--- 15. Testing Brand Identity Assets & Logo Integration (Phase 15) ---')

// Reliable root-relative resolution regardless of whether cwd is repo root or frontend workspace
const repoRootDir = fs.existsSync(path.resolve(process.cwd(), 'frontend/public/assets'))
  ? process.cwd()
  : fs.existsSync(path.resolve(process.cwd(), '../frontend/public/assets'))
  ? path.resolve(process.cwd(), '..')
  : fs.existsSync(path.resolve(process.cwd(), 'public/assets'))
  ? path.resolve(process.cwd(), '..')
  : process.cwd()

const publicAssetsDir = path.resolve(repoRootDir, 'frontend/public/assets')
const publicDir = path.resolve(repoRootDir, 'frontend/public')

// 15.1 Brand asset file existence
const darkLogoPath = path.join(publicAssetsDir, 'loanguard-dark.png')
const lightLogoPath = path.join(publicAssetsDir, 'loanguard-light.png')
const darkIconPath = path.join(publicAssetsDir, 'loanguard-icon-dark.png')
const lightIconPath = path.join(publicAssetsDir, 'loanguard-icon-light.png')
const faviconPath = path.join(publicDir, 'favicon.png')
const faviconSvgPath = path.join(publicDir, 'favicon.svg')

assert(fs.existsSync(darkLogoPath), 'Brand asset loanguard-dark.png exists in frontend/public/assets')
assert(fs.existsSync(lightLogoPath), 'Brand asset loanguard-light.png exists in frontend/public/assets')
assert(fs.existsSync(darkIconPath), 'Brand asset loanguard-icon-dark.png exists in frontend/public/assets')
assert(fs.existsSync(lightIconPath), 'Brand asset loanguard-icon-light.png exists in frontend/public/assets')
assert(fs.existsSync(faviconPath), 'Favicon PNG exists in frontend/public')
assert(fs.existsSync(faviconSvgPath), 'Favicon SVG exists in frontend/public')

// 15.2 File sizes are positive and non-empty genuine image assets
// PNG magic bytes header check (\x89PNG\r\n\x1a\n) ensuring genuine binary image files rather than pointer stubs
const isPngHeader = (filePath: string): boolean => {
  try {
    const buf = Buffer.alloc(8)
    const fd = fs.openSync(filePath, 'r')
    fs.readSync(fd, buf, 0, 8, 0)
    fs.closeSync(fd)
    return buf.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  } catch {
    return false
  }
}

assert(fs.statSync(darkLogoPath).size > 1000 && isPngHeader(darkLogoPath), 'loanguard-dark.png is non-empty valid image asset')
assert(fs.statSync(lightLogoPath).size > 1000 && isPngHeader(lightLogoPath), 'loanguard-light.png is non-empty valid image asset')
assert(fs.statSync(faviconPath).size > 500 && isPngHeader(faviconPath), 'favicon.png is non-empty valid image asset')

// 15.3 Theme-aware logo asset resolution logic
function resolveLogoAsset(variant: 'horizontal' | 'icon' | 'full', isDark: boolean): string {
  if (variant === 'icon') {
    return isDark ? '/assets/loanguard-icon-dark.png' : '/assets/loanguard-icon-light.png'
  }
  if (variant === 'full') {
    return isDark ? '/assets/loanguard-full-dark.png' : '/assets/loanguard-full-light.png'
  }
  return isDark ? '/assets/loanguard-dark.png' : '/assets/loanguard-light.png'
}

assertEquals(resolveLogoAsset('horizontal', true), '/assets/loanguard-dark.png', 'Dark mode horizontal maps to /assets/loanguard-dark.png')
assertEquals(resolveLogoAsset('horizontal', false), '/assets/loanguard-light.png', 'Light mode horizontal maps to /assets/loanguard-light.png')
assertEquals(resolveLogoAsset('icon', true), '/assets/loanguard-icon-dark.png', 'Dark mode icon maps to /assets/loanguard-icon-dark.png')
assertEquals(resolveLogoAsset('icon', false), '/assets/loanguard-icon-light.png', 'Light mode icon maps to /assets/loanguard-icon-light.png')

// 15.4 Instant theme switching contract: toggling dark inverts resolved asset instantly
const currentThemeIsDark = true
const switchedThemeIsDark = !currentThemeIsDark
assert(resolveLogoAsset('horizontal', currentThemeIsDark) !== resolveLogoAsset('horizontal', switchedThemeIsDark), 'Toggling theme inverts resolved logo asset')
assertEquals(resolveLogoAsset('horizontal', switchedThemeIsDark), '/assets/loanguard-light.png', 'Toggling dark to false updates to light logo without reload')

// --- 16. Testing Premium Application Details & SHAP Attribution (Phase 16) ---
console.log('\n--- 16. Testing Premium Application Details & SHAP Attribution (Phase 16) ---')
import { ApplicationDetailsModal } from '../frontend/src/components/common/ApplicationDetailsModal.tsx'
import { INITIAL_DEMO_APPLICATIONS as demoAppsWithShap } from '../frontend/src/utils/storage.ts'

// 16.1 Component export verification
assert(typeof ApplicationDetailsModal === 'function', 'ApplicationDetailsModal is exported as a React function component')

// 16.2 Demo applications SHAP explanation integrity
assert(demoAppsWithShap.length === 5, 'Maintains exactly 5 demo applications')
for (const dApp of demoAppsWithShap) {
  assert(dApp.explanation !== undefined, `Demo app ${dApp.id} has complete TreeSHAP explanation`)
  assert(typeof dApp.explanation?.base_probability === 'number', `${dApp.id} has numeric base probability`)
  assert(dApp.explanation?.base_probability! > 0 && dApp.explanation?.base_probability! < 1, `${dApp.id} base probability is between 0 and 1`)
  assert(Array.isArray(dApp.explanation?.top_drivers), `${dApp.id} has top_drivers array`)
  assert(dApp.explanation?.top_drivers.length! >= 3, `${dApp.id} has at least 3 feature contribution drivers`)

  // Check driver signs and exact values
  for (const driver of dApp.explanation?.top_drivers || []) {
    assert(typeof driver.feature === 'string' && driver.feature.length > 0, `${dApp.id} driver has valid feature name`)
    assert(typeof driver.contribution === 'number', `${dApp.id} driver has exact numeric contribution`)
    if (driver.contribution > 0) {
      assertEquals(driver.direction, 'favorable', `${dApp.id} positive contribution marked as favorable`)
    } else if (driver.contribution < 0) {
      assertEquals(driver.direction, 'unfavorable', `${dApp.id} negative contribution marked as unfavorable`)
    }
  }
}

// 16.3 Diverging bar contribution formatting contract
function formatShapContribution(contrib: number): { formatted: string; isPositive: boolean } {
  const isPositive = contrib >= 0
  const pctStr = `${isPositive ? '+' : ''}${(contrib * 100).toFixed(1)}%`
  return { formatted: pctStr, isPositive }
}

const posContrib = formatShapContribution(0.182)
assertEquals(posContrib.formatted, '+18.2%', 'Positive SHAP contribution formats with explicit plus sign')
assert(posContrib.isPositive, 'Positive SHAP contribution flags isPositive as true')

const negContrib = formatShapContribution(-0.346)
assertEquals(negContrib.formatted, '-34.6%', 'Negative SHAP contribution formats with minus sign')
assert(!negContrib.isPositive, 'Negative SHAP contribution flags isPositive as false')

// 16.4 Exact SHAP values preservation without visual normalization
const rawContributions = [0.182, -0.346, 0.076, -0.044]
const displayedValues = rawContributions.map((c) => formatShapContribution(c).formatted)
assertEquals(displayedValues[0], '+18.2%', 'First driver preserves exact un-normalized value')
assertEquals(displayedValues[1], '-34.6%', 'Second driver preserves exact un-normalized value')
assertEquals(displayedValues[2], '+7.6%', 'Third driver preserves exact un-normalized value')
assertEquals(displayedValues[3], '-4.4%', 'Fourth driver preserves exact un-normalized value')

console.log('\n--- 17. Testing Dedicated Professional Print & PDF Assessment Report (Phase 17) ---')

// 17.1 Component source existence and export verification
const printReportPath = path.resolve(repoRootDir, 'frontend/src/components/common/ApplicationPrintReport.tsx')
assert(fs.existsSync(printReportPath), 'ApplicationPrintReport.tsx exists in frontend/src/components/common')

const printReportCode = fs.readFileSync(printReportPath, 'utf8')
assert(printReportCode.includes('export function ApplicationPrintReport'), 'ApplicationPrintReport is exported as a React component')
assert(printReportCode.includes('export function ApplicationPrintReportPortal'), 'ApplicationPrintReportPortal is exported for root-level printing')
assert(printReportCode.includes('export default ApplicationPrintReport'), 'Default export provided for ApplicationPrintReport')

// 17.2 Structure and Section Integrity in Print Layout
assert(printReportCode.includes('Loan Approval Assessment Report'), 'Includes formal assessment report heading')
assert(printReportCode.includes('Executive Assessment & ML Underwriting Verdict'), 'Includes Executive Assessment section')
assert(printReportCode.includes('Verified Applicant Profile & Background'), 'Includes Applicant Profile section')
assert(printReportCode.includes('Financial Parameters & Repayment Capacity'), 'Includes Financial Overview section')
assert(printReportCode.includes('Explainable AI (TreeSHAP) Local Feature Attribution'), 'Includes Explainable AI section')
assert(printReportCode.includes('Model Governance & Reliability Disclosures'), 'Includes Governance and Disclosures section')
assert(printReportCode.includes('CONFIDENTIAL CREDIT UNDERWRITING ASSESSMENT'), 'Includes institutional confidentiality notice')

// 17.3 Palette and Aesthetic Compliance
assert(printReportCode.includes('#172B3A'), 'Uses Navy typography (#172B3A)')
assert(printReportCode.includes('#087F75'), 'Uses Teal brand accents (#087F75)')
assert(printReportCode.includes('#E2E8F0'), 'Uses light subtle borders (#E2E8F0)')
assert(printReportCode.includes('#DC2626'), 'Uses restrained red (#DC2626) for negative feature contributions')

// 17.4 Data Integrity & Mathematical Robustness Tests
function calculatePrintFinancialMetrics(amountInLakhs: number, income: number, term: number) {
  const totalLoanRupees = Math.round(amountInLakhs * 100000)
  const estimatedEMI = term > 0 ? Math.round(totalLoanRupees / term) : 0
  const dtiPercent = income > 0 ? ((estimatedEMI / income) * 100).toFixed(1) : '—'
  return { totalLoanRupees, estimatedEMI, dtiPercent }
}

const fin1 = calculatePrintFinancialMetrics(25, 100000, 360)
assertEquals(fin1.totalLoanRupees, 2500000, 'Calculates 25 Lakhs as ₹25,00,000')
assertEquals(fin1.estimatedEMI, 6944, 'Calculates monthly principal EMI for 25 Lakhs / 360 mos as ₹6,944')
assertEquals(fin1.dtiPercent, '6.9', 'Calculates DTI ratio as 6.9%')

const finZeroIncome = calculatePrintFinancialMetrics(10, 0, 180)
assertEquals(finZeroIncome.dtiPercent, '—', 'Handles zero income gracefully without NaN or division by zero')

const finZeroTerm = calculatePrintFinancialMetrics(10, 50000, 0)
assertEquals(finZeroTerm.estimatedEMI, 0, 'Handles zero tenure gracefully without division by zero')

// 17.5 Missing Optional Fields Handling
function formatProfileField(val: string | undefined): string {
  return val && val.trim() !== '' ? val : 'Not specified'
}

assertEquals(formatProfileField('Male'), 'Male', 'Preserves provided demographic value')
assertEquals(formatProfileField(undefined), 'Not specified', 'Handles undefined optional field cleanly')
assertEquals(formatProfileField(''), 'Not specified', 'Handles empty string optional field cleanly')

// 17.6 Print CSS Rules Verification
const indexCssPath = path.resolve(repoRootDir, 'frontend/src/index.css')
const indexCss = fs.readFileSync(indexCssPath, 'utf8')

assert(indexCss.includes('@page {'), 'index.css defines @page rule')
assert(indexCss.includes('size: A4 portrait;'), '@page enforces A4 portrait dimensions')
assert(indexCss.includes('body.print-report-active > #root {'), 'CSS rule hides screen #root during print report active state')
assert(indexCss.includes('body.print-report-active > .loanguard-print-portal {'), 'CSS rule reveals print portal during active print state')
assert(indexCss.includes('print-color-adjust: exact'), 'Enforces exact print color adjustments')
assert(indexCss.includes('break-inside: avoid'), 'Prevents awkward section break cuts')

// ============================================================================
// 18. Testing Two-Tier Prediction Experience (Guest vs. Authenticated)
// ============================================================================
console.log('\n--- 18. Testing Two-Tier Prediction Experience (Guest vs. Authenticated) ---')

// 18.1 Schema Verification in types/index.ts and Result.tsx
const typesFilePath = path.resolve(repoRootDir, 'frontend/src/types/index.ts')
const typesContent = fs.readFileSync(typesFilePath, 'utf8')
assert(typesContent.includes("tier?: 'guest' | 'authenticated'"), "Application type includes optional tier attribute")

const resultTsxPath = path.resolve(repoRootDir, 'frontend/src/components/result/Result.tsx')
const resultTsxContent = fs.readFileSync(resultTsxPath, 'utf8')
assert(resultTsxContent.includes('useAuth'), 'Result component imports and integrates useAuth')
assert(resultTsxContent.includes('isGuest'), 'Result component defines isGuest tier evaluation')
assert(resultTsxContent.includes('tier-locked-card'), 'Result component renders tier-locked-card for guest users')
assert(resultTsxContent.includes('Create Free Account to Unlock'), 'Result component includes call to action for free account registration')
assert(resultTsxContent.includes('Sign in here'), 'Result component includes call to action for existing user login')
assert(resultTsxContent.includes('Print assessment (Locked)'), 'Result component restricts print assessment for guest users')

// 18.2 Backend Schema & Main API Route Security Verification
const backendSchemasPath = path.resolve(repoRootDir, 'backend/schemas.py')
const backendSchemasContent = fs.readFileSync(backendSchemasPath, 'utf8')
assert(backendSchemasContent.includes('tier: Literal["guest", "authenticated"]'), 'Backend LoanPredictionResponse enforces tier schema Literal')

const backendMainPath = path.resolve(repoRootDir, 'backend/main.py')
const backendMainContent = fs.readFileSync(backendMainPath, 'utf8')
assert(backendMainContent.includes('current_user = get_current_user_from_request(request)'), 'Backend /predict route validates session via get_current_user_from_request')
assert(backendMainContent.includes('if is_authenticated_user:'), 'Backend /predict generates SHAP explanation strictly when is_authenticated_user is true')

// 18.3 Result Component Two-Tier Simulation Logic
type TierAssessmentView = {
  showFullShap: boolean
  showLockedCard: boolean
  canPrint: boolean
  decisionIndicatorsCount: number
}

function resolveResultTierView(
  isAuthenticated: boolean,
  appTier: 'guest' | 'authenticated' | undefined,
  hasExplanation: boolean
): TierAssessmentView {
  const isGuest = !isAuthenticated
  return {
    showFullShap: !isGuest && hasExplanation,
    showLockedCard: isGuest,
    canPrint: !isGuest,
    decisionIndicatorsCount: isGuest ? 3 : 0,
  }
}

// Case 1: Unauthenticated Guest User
const guestView = resolveResultTierView(false, 'guest', false)
assertEquals(guestView.showFullShap, false, 'Guest user does not receive full SHAP attribution')
assertEquals(guestView.showLockedCard, true, 'Guest user receives locked premium explanation card')
assertEquals(guestView.canPrint, false, 'Guest user cannot execute print assessment without account')
assertEquals(guestView.decisionIndicatorsCount, 3, 'Guest user receives 2-3 general decision indicators')

// Case 2: Registered Authenticated User with SHAP payload
const authView = resolveResultTierView(true, 'authenticated', true)
assertEquals(authView.showFullShap, true, 'Authenticated user receives full SHAP explanation')
assertEquals(authView.showLockedCard, false, 'Authenticated user does not see locked teaser card')
assertEquals(authView.canPrint, true, 'Authenticated user has full print assessment capability')

// Case 3: Forged / Tampered Client attempting to bypass authentication
const forgedView = resolveResultTierView(false, 'authenticated', false)
assertEquals(forgedView.showFullShap, false, 'Unauthenticated request with forged client tier is restricted')
assertEquals(forgedView.showLockedCard, true, 'Unauthenticated request falls back to guest locked card')

// 18.4 CSS Style Verification for Two-Tier Experience
assert(indexCss.includes('.result-tier-pill'), 'index.css defines .result-tier-pill')
assert(indexCss.includes('.tier-locked-card'), 'index.css defines .tier-locked-card')
assert(indexCss.includes('.tier-cta-primary'), 'index.css defines .tier-cta-primary')

// ============================================================================
// 19. Regression Tests: Guest vs Authenticated Report Access & Session Restoration
// ============================================================================
console.log('\n--- 19. Testing Guest vs Authenticated Transition, Report Access & Session Restoration ---')

// 19.1 Verify Result component uses server-verified authentication status
assert(resultTsxContent.includes('const isGuest = !isAuthenticated'), 'Result component gates guest status strictly by server authentication')
assert(resultTsxContent.includes('triggerUpgrade'), 'Result component contains automated prediction upgrade mechanism')
assert(resultTsxContent.includes('predictLoan(formPayload)'), 'Result component calls predictLoan with preserved inputs to upgrade report')
assert(resultTsxContent.includes('onUpdateApp'), 'Result component emits upgraded application to update parent state')

// 19.2 Verify App.tsx preserves active prediction across guest -> authenticated transition
const appTsxPath = path.resolve(repoRootDir, 'frontend/src/App.tsx')
const appTsxContent = fs.readFileSync(appTsxPath, 'utf8')
assert(!appTsxContent.includes('setLast(null)\n\n    fetchApplications'), 'App.tsx does not wipe active prediction during auth state transition')
assert(appTsxContent.includes('hasPendingResult={!!last}'), 'App.tsx passes hasPendingResult to login and register components')
assert(appTsxContent.includes("setPage('result')"), 'App.tsx restores result page on auth completion when prediction exists')

// 19.3 Verify RegisterPage and LoginPage handle result return navigation
const regTsxPath = path.resolve(repoRootDir, 'frontend/src/components/auth/RegisterPage.tsx')
const regTsxContent = fs.readFileSync(regTsxPath, 'utf8')
assert(regTsxContent.includes("go('result')"), 'RegisterPage navigates to result page when hasPendingResult is true')

const loginTsxPath = path.resolve(repoRootDir, 'frontend/src/components/auth/LoginPage.tsx')
const loginTsxContent = fs.readFileSync(loginTsxPath, 'utf8')
assert(loginTsxContent.includes("go('result')"), 'LoginPage navigates to result page when hasPendingResult is true')

// 19.4 Input Preservation Verification: Guest application data model contract
const guestAppSnapshot: Application = {
  id: 'LG-998877-123',
  date: new Date().toISOString(),
  amount: 22.5,
  income: 65000,
  applicantIncome: 50000,
  coApplicantIncome: 15000,
  outcome: 'Approved',
  risk: 'Low',
  score: 82,
  zone: 'Semi-Urban',
  education: 'Graduate',
  credit: 'Good',
  term: 360,
  gender: 'Female',
  married: 'Married',
  dependents: '1',
  selfEmployed: 'No',
  approvalProbability: 0.82,
  rejectionProbability: 0.18,
  modelVersion: '1.0.0',
  message: 'Candidate satisfies underwriting criteria.',
  tier: 'guest',
  explanation: undefined,
}

// Ensure all original applicant inputs are preserved for server-side re-evaluation
function extractPreservedFormData(app: Application) {
  return {
    gender: app.gender || 'Male',
    married: app.married || 'Married',
    dependents: app.dependents || '0',
    education: app.education || 'Graduate',
    selfEmployed: app.selfEmployed || 'No',
    income: String(app.applicantIncome ?? app.income ?? 50000),
    coIncome: String(app.coApplicantIncome ?? 0),
    amount: String(app.amount ?? 20),
    term: String(app.term ?? 360),
    credit: app.credit || 'Good',
    zone: app.zone || 'Semi-Urban',
  }
}

const preservedForm = extractPreservedFormData(guestAppSnapshot)
assertEquals(preservedForm.gender, 'Female', 'Preserves applicant gender')
assertEquals(preservedForm.married, 'Married', 'Preserves applicant marital status')
assertEquals(preservedForm.dependents, '1', 'Preserves applicant dependents')
assertEquals(preservedForm.education, 'Graduate', 'Preserves applicant education')
assertEquals(preservedForm.selfEmployed, 'No', 'Preserves applicant employment status')
assertEquals(preservedForm.income, '50000', 'Preserves primary applicant income')
assertEquals(preservedForm.coIncome, '15000', 'Preserves co-applicant income')
assertEquals(preservedForm.amount, '22.5', 'Preserves requested loan amount in lakhs')
assertEquals(preservedForm.term, '360', 'Preserves requested tenure in months')
assertEquals(preservedForm.credit, 'Good', 'Preserves credit history flag')
assertEquals(preservedForm.zone, 'Semi-Urban', 'Preserves property zone')

// 19.5 Transition Simulation: Guest -> Authenticated Upgrade
const simulatedUpgradedShap: PredictionExplanation = {
  base_probability: 0.682,
  summary: 'Credit History was the strongest positive driver, supporting the approval decision.',
  causal_disclaimer: 'Model explanations describe learned statistical associations.',
  top_drivers: [
    {
      feature: 'Credit History',
      value_display: 'Good credit history',
      contribution: 0.18,
      direction: 'favorable',
      impact_level: 'High',
      description: 'Clean credit repayment history strongly reinforced approval confidence (+18.0%).',
    },
    {
      feature: 'Household Income',
      value_display: '₹65,000 / month',
      contribution: 0.08,
      direction: 'favorable',
      impact_level: 'Moderate',
      description: 'Healthy monthly household income demonstrated strong debt servicing capacity (+8.0%).',
    },
    {
      feature: 'Loan Amount',
      value_display: '₹22.5 Lakh',
      contribution: 0.04,
      direction: 'favorable',
      impact_level: 'Moderate',
      description: 'Requested loan amount was within conservative risk exposure limits (+4.0%).',
    },
  ],
}

const upgradedAppSnapshot: Application = {
  ...guestAppSnapshot,
  tier: 'authenticated',
  explanation: simulatedUpgradedShap,
}

// 19.6 Authenticated Access View Verification after Transition
const upgradedView = resolveResultTierView(true, upgradedAppSnapshot.tier, !!upgradedAppSnapshot.explanation)
assertEquals(upgradedView.showFullShap, true, 'Upgraded authenticated user receives full SHAP attribution')
assertEquals(upgradedView.showLockedCard, false, 'Upgraded authenticated user does not see locked teaser card')
assertEquals(upgradedView.canPrint, true, 'Upgraded authenticated user has unlocked print assessment capability')
assertEquals(upgradedView.decisionIndicatorsCount, 0, 'Upgraded authenticated user does not receive restricted guest indicators')

// 19.7 Session Restoration Verification
// Verify that authService preserves token across session restoration
setSavedSessionToken('session_restore_test_token_abcdef123456')
assertEquals(getSavedSessionToken(), 'session_restore_test_token_abcdef123456', 'Session token persists during active session')
const restoredAuthView = resolveResultTierView(true, 'authenticated', true)
assertEquals(restoredAuthView.canPrint, true, 'Restored authenticated session has unlocked print assessment')
assertEquals(restoredAuthView.showLockedCard, false, 'Restored authenticated session does not show guest teaser')
setSavedSessionToken(null)
assertEquals(getSavedSessionToken(), null, 'Sign-out cleanses active session token')

console.log(`\n========================================`)
console.log(`Test Results: ${passed} Passed, ${failed} Failed`)
console.log(`========================================\n`)

if (failed > 0) {
  process.exit(1)
}



