import { FormEvent, useMemo, useState } from 'react'
import type { Application, FormData, FormErrors } from '../../types'
import {
  CircleGauge,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  WalletCards,
} from 'lucide-react'
import { FormSection } from '../forms/FormSection'
import { Input } from '../forms/Input'
import { Select } from '../forms/Select'
import { Segment } from '../forms/Segment'
import { PageIntro } from '../common/PageIntro'
import {
  calculateEstimatedEMI,
  calculateHouseholdIncome,
  FINANCIAL_BOUNDS,
  formatINR,
  parseFinancialNumber,
} from '../../utils/finance'
import { evaluateDemoLoan } from '../../services/predictionService'
import { generateApplicationId } from '../../utils/storage'

export const INITIAL_FORM_DATA: FormData = {
  gender: '',
  married: '',
  dependents: '',
  education: '',
  selfEmployed: '',
  income: '',
  coIncome: '',
  amount: '',
  term: '360',
  credit: '',
  zone: '',
}

type PredictionProps = {
  onResult: (a: Application) => void
}

export function Prediction({ onResult }: PredictionProps) {
  const [form, setForm] = useState<FormData>(INITIAL_FORM_DATA)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)

  const set = (key: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }))
    }
  }

  // Live household income calculation for transparency
  const householdIncome = useMemo(() => {
    return calculateHouseholdIncome(form.income, form.coIncome)
  }, [form.income, form.coIncome])

  // Live estimated principal-only monthly EMI
  const estimatedEMI = useMemo(() => {
    return calculateEstimatedEMI(form.amount, form.term)
  }, [form.amount, form.term])

  const validateForm = (): FormErrors => {
    const nextErrors: FormErrors = {}

    // Required fields check
    const requiredKeys: (keyof FormData)[] = [
      'gender',
      'married',
      'dependents',
      'education',
      'selfEmployed',
      'income',
      'amount',
      'term',
      'credit',
      'zone',
    ]

    for (const key of requiredKeys) {
      if (!form[key] || form[key].trim() === '') {
        nextErrors[key] = 'This field is required.'
      }
    }

    // Applicant Income validation
    const parsedIncome = parseFinancialNumber(form.income)
    if (!form.income || form.income.trim() === '') {
      nextErrors.income = 'Applicant monthly income is required.'
    } else if (parsedIncome < FINANCIAL_BOUNDS.MIN_MONTHLY_INCOME) {
      nextErrors.income = `Enter a valid monthly income of at least ${formatINR(FINANCIAL_BOUNDS.MIN_MONTHLY_INCOME)}.`
    } else if (parsedIncome > FINANCIAL_BOUNDS.MAX_MONTHLY_INCOME) {
      nextErrors.income = `Monthly income cannot exceed ${formatINR(FINANCIAL_BOUNDS.MAX_MONTHLY_INCOME)}.`
    }

    // Co-applicant Income validation (optional field, but must be valid if provided)
    if (form.coIncome && form.coIncome.trim() !== '') {
      const parsedCoIncome = parseFinancialNumber(form.coIncome)
      if (parsedCoIncome < FINANCIAL_BOUNDS.MIN_COAPPLICANT_INCOME) {
        nextErrors.coIncome = 'Co-applicant income cannot be negative.'
      } else if (parsedCoIncome > FINANCIAL_BOUNDS.MAX_COAPPLICANT_INCOME) {
        nextErrors.coIncome = `Co-applicant income cannot exceed ${formatINR(FINANCIAL_BOUNDS.MAX_COAPPLICANT_INCOME)}.`
      }
    }

    // Loan Amount validation
    const parsedAmount = parseFinancialNumber(form.amount)
    if (!form.amount || form.amount.trim() === '') {
      nextErrors.amount = 'Loan amount is required.'
    } else if (
      parsedAmount < FINANCIAL_BOUNDS.MIN_LOAN_AMOUNT_LAKH ||
      parsedAmount > FINANCIAL_BOUNDS.MAX_LOAN_AMOUNT_LAKH
    ) {
      nextErrors.amount = `Enter an amount between ${FINANCIAL_BOUNDS.MIN_LOAN_AMOUNT_LAKH} and ${FINANCIAL_BOUNDS.MAX_LOAN_AMOUNT_LAKH} lakh.`
    }

    // Term validation
    const parsedTerm = parseFinancialNumber(form.term)
    if (![60, 120, 180, 240, 360].includes(parsedTerm)) {
      nextErrors.term = 'Please select a valid loan tenure.'
    }

    return nextErrors
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (loading) return

    const validationErrors = validateForm()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setLoading(true)

    // Simulate assessment processing with a brief delay (900ms)
    setTimeout(() => {
      try {
        const evaluation = evaluateDemoLoan(form)
        const newApplication: Application = {
          ...evaluation,
          id: generateApplicationId(),
          date: new Date().toISOString(),
        }
        onResult(newApplication)
      } finally {
        setLoading(false)
      }
    }, 900)
  }

  const clearForm = () => {
    setForm(INITIAL_FORM_DATA)
    setErrors({})
  }

  return (
    <>
      <PageIntro
        eyebrow="DEMO ASSESSMENT"
        title="New loan prediction"
        text="Enter the applicant’s credentials. Required fields are marked with an asterisk."
      />

      <form onSubmit={submit} className="form-layout" noValidate>
        <div className="form-main">
          <FormSection
            icon={<UserRound />}
            title="Applicant profile"
            subtitle="Tell us about the primary applicant."
          >
            <Select
              label="Gender *"
              value={form.gender}
              onChange={(v) => set('gender', v)}
              error={errors.gender}
              options={['Male', 'Female', 'Prefer not to say']}
            />
            <Select
              label="Marital status *"
              value={form.married}
              onChange={(v) => set('married', v)}
              error={errors.married}
              options={['Married', 'Single']}
            />
            <Select
              label="Dependents *"
              value={form.dependents}
              onChange={(v) => set('dependents', v)}
              error={errors.dependents}
              options={['0', '1', '2', '3+']}
            />
            <Select
              label="Education *"
              value={form.education}
              onChange={(v) => set('education', v)}
              error={errors.education}
              options={['Graduate', 'Not graduate']}
            />
            <Select
              label="Self-employed *"
              value={form.selfEmployed}
              onChange={(v) => set('selfEmployed', v)}
              error={errors.selfEmployed}
              options={['Yes', 'No']}
            />
          </FormSection>

          <FormSection
            icon={<WalletCards />}
            title="Household financials"
            subtitle="All income fields use monthly values in Indian Rupees (INR)."
          >
            <Input
              label="Applicant income *"
              prefix="₹"
              value={form.income}
              onChange={(v) => set('income', v)}
              error={errors.income}
              placeholder="50,000"
              min="0"
              max={FINANCIAL_BOUNDS.MAX_MONTHLY_INCOME}
            />
            <Input
              label="Co-applicant income"
              prefix="₹"
              value={form.coIncome}
              onChange={(v) => set('coIncome', v)}
              error={errors.coIncome}
              placeholder="0"
              min="0"
              max={FINANCIAL_BOUNDS.MAX_COAPPLICANT_INCOME}
            />
            <Input
              label="Loan amount *"
              suffix="lakh"
              value={form.amount}
              onChange={(v) => set('amount', v)}
              error={errors.amount}
              placeholder="25"
              min={FINANCIAL_BOUNDS.MIN_LOAN_AMOUNT_LAKH}
              max={FINANCIAL_BOUNDS.MAX_LOAN_AMOUNT_LAKH}
            />
            <Select
              label="Loan term *"
              value={form.term}
              onChange={(v) => set('term', v)}
              error={errors.term}
              options={['60', '120', '180', '240', '360']}
              display={(v) => `${Number(v) / 12} years (${v} months)`}
            />

            <div className="estimate">
              <span>Combined Household Income: <strong>{formatINR(householdIncome)} / mo</strong></span>
              <span>Estimated monthly principal: <strong>{form.amount ? formatINR(estimatedEMI) : '—'}</strong></span>
              <small>Principal-only approximation; excludes interest, taxes, and loan processing fees.</small>
            </div>
          </FormSection>

          <FormSection
            icon={<ShieldCheck />}
            title="Credit history"
            subtitle="Choose the option that best represents the applicant."
          >
            <Segment
              label="Credit history *"
              value={form.credit}
              onChange={(v) => set('credit', v)}
              options={['Good', 'Poor', 'Unknown']}
              error={errors.credit}
            />
            <p className="helper">
              {form.credit === 'Good'
                ? 'Payments have generally been made on time without delinquencies.'
                : form.credit === 'Poor'
                ? 'Prior missed repayments or defaults are recorded.'
                : form.credit === 'Unknown'
                ? 'No prior credit bureau footprint is available.'
                : 'Select an option to see details.'}
            </p>
          </FormSection>

          <FormSection
            icon={<SlidersHorizontal />}
            title="Property zone"
            subtitle="Select the geographic area where the property is located."
          >
            <Segment
              label="Property area *"
              value={form.zone}
              onChange={(v) => set('zone', v)}
              options={['Urban', 'Semi-Urban', 'Rural']}
              error={errors.zone}
            />
          </FormSection>
        </div>

        <aside className="submit-card card">
          <div className="submit-icon">
            <CircleGauge />
          </div>
          <h3>Ready to assess?</h3>
          <p>This demo uses deterministic scoring rules—no external model or network request is made.</p>
          <div className="notice">
            <ShieldCheck />
            <span>No data leaves your device. Applications are saved to your browser session.</span>
          </div>

          <button type="submit" className="primary wide" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Assessing…
              </>
            ) : (
              <>
                Generate prediction <ChevronRight size={17} />
              </>
            )}
          </button>

          <button
            type="button"
            className="ghost wide"
            onClick={clearForm}
            disabled={loading}
          >
            <RotateCcw size={16} />
            Clear form
          </button>
        </aside>
      </form>
    </>
  )
}
