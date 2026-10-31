import { FormEvent, useMemo, useState } from 'react'
import type { Application, FormData, FormErrors } from '../../types'
import {
  AlertCircle,
  CircleGauge,
  ChevronRight,
  Info,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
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
import { predictLoan } from '../../services/predictionService'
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

export const SAMPLE_PROFILES: {
  name: string
  tag: string
  description: string
  data: FormData
}[] = [
  {
    name: 'Prime Salaried Applicant',
    tag: 'Favorable Profile',
    description: 'Graduate, ₹75k income, Good credit footprint, Semi-Urban.',
    data: {
      gender: 'Male',
      married: 'Married',
      dependents: '1',
      education: 'Graduate',
      selfEmployed: 'No',
      income: '75,000',
      coIncome: '25,000',
      amount: '20',
      term: '360',
      credit: 'Good',
      zone: 'Semi-Urban',
    },
  },
  {
    name: 'Moderate Profile',
    tag: 'Standard Profile',
    description: 'Self-employed, ₹48k income, Good credit footprint, Urban.',
    data: {
      gender: 'Female',
      married: 'Married',
      dependents: '2',
      education: 'Graduate',
      selfEmployed: 'Yes',
      income: '48,000',
      coIncome: '12,000',
      amount: '25',
      term: '240',
      credit: 'Good',
      zone: 'Urban',
    },
  },
  {
    name: 'Subprime / Adverse Credit',
    tag: 'High Risk Profile',
    description: 'Poor credit history, high loan-to-income ratio, Rural.',
    data: {
      gender: 'Male',
      married: 'Single',
      dependents: '0',
      education: 'Not graduate',
      selfEmployed: 'No',
      income: '22,000',
      coIncome: '0',
      amount: '38',
      term: '360',
      credit: 'Poor',
      zone: 'Rural',
    },
  },
]

type PredictionProps = {
  onResult: (a: Application) => void
}

export function Prediction({ onResult }: PredictionProps) {
  const [form, setForm] = useState<FormData>(INITIAL_FORM_DATA)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const set = (key: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }))
    }
    if (apiError) {
      setApiError(null)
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

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setApiError(null)

    const validationErrors = validateForm()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setTimeout(() => {
        const firstErrorEl = document.querySelector('.has-error input, .has-error select, .has-error button')
        if (firstErrorEl instanceof HTMLElement) {
          firstErrorEl.focus()
        }
      }, 50)
      return
    }

    setLoading(true)

    try {
      const evaluation = await predictLoan(form)
      const newApplication: Application = {
        ...evaluation,
        id: generateApplicationId(),
        date: new Date().toISOString(),
      }
      onResult(newApplication)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to connect to backend prediction API'
      setApiError(message)
    } finally {
      setLoading(false)
    }
  }

  const clearForm = () => {
    setForm(INITIAL_FORM_DATA)
    setErrors({})
    setApiError(null)
  }

  return (
    <>
      <PageIntro
        eyebrow="MACHINE LEARNING ASSESSMENT"
        title="New loan prediction"
        text="Enter the applicant’s credentials. Required fields are marked with an asterisk."
      />

      {/* Responsible AI & Academic Prototype Limitation Disclosure */}
      <aside
        className="rai-limitation-banner"
        role="note"
        aria-label="Responsible AI and Academic Limitations Disclosure"
      >
        <Info size={18} className="rai-icon" />
        <div className="rai-text">
          <strong>Academic Decision-Support Prototype:</strong>
          <span>
            {' '}This model predicts historical institutional approval patterns from an early-2010s competition dataset,
            <strong> not actual borrower default risk, repayment likelihood, or legal creditworthiness</strong>.
            Mandatory human underwriting oversight is required; do not use as the sole basis for real credit decisions.
          </span>
        </div>
      </aside>

      {/* Screen reader live region for progress announcements */}
      <div className="sr-only" role="status" aria-live="polite">
        {loading ? 'Evaluating loan application with machine learning inference engine...' : ''}
      </div>

      {/* Quick Sample Profiles for Instant Evaluation */}
      <section className="sample-presets-card card" aria-label="Quick test applicant profiles">
        <div className="sample-presets-header">
          <div className="sample-presets-title">
            <Sparkles size={16} />
            <span>Sample Underwriting Profiles</span>
          </div>
          <span className="sample-presets-hint">Click any preset to prefill realistic test parameters</span>
        </div>
        <div className="sample-presets-grid">
          {SAMPLE_PROFILES.map((sample) => (
            <button
              key={sample.name}
              type="button"
              disabled={loading}
              className="sample-preset-btn"
              onClick={() => {
                setForm(sample.data)
                setErrors({})
                setApiError(null)
              }}
              title={`Load ${sample.name}`}
            >
              <div className="preset-btn-top">
                <strong>{sample.name}</strong>
                <span className="preset-tag">{sample.tag}</span>
              </div>
              <p>{sample.description}</p>
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={submit} className="form-layout" noValidate aria-busy={loading}>
        <div className="form-main">
          {Object.keys(errors).length > 0 && (
            <div className="validation-banner" role="alert">
              <AlertCircle size={18} />
              <span>
                Please review the highlighted required fields before generating prediction.
              </span>
            </div>
          )}

          <FormSection
            icon={<UserRound />}
            title="Applicant profile"
            subtitle="Tell us about the primary applicant."
          >
            <Select
              label="Gender"
              value={form.gender}
              onChange={(v) => set('gender', v)}
              error={errors.gender}
              options={['Male', 'Female', 'Prefer not to say']}
              disabled={loading}
              required
            />
            <Select
              label="Marital status"
              value={form.married}
              onChange={(v) => set('married', v)}
              error={errors.married}
              options={['Married', 'Single']}
              disabled={loading}
              required
            />
            <Select
              label="Dependents"
              value={form.dependents}
              onChange={(v) => set('dependents', v)}
              error={errors.dependents}
              options={['0', '1', '2', '3+']}
              disabled={loading}
              required
            />
            <Select
              label="Education"
              value={form.education}
              onChange={(v) => set('education', v)}
              error={errors.education}
              options={['Graduate', 'Not graduate']}
              disabled={loading}
              required
            />
            <Select
              label="Self-employed"
              value={form.selfEmployed}
              onChange={(v) => set('selfEmployed', v)}
              error={errors.selfEmployed}
              options={['Yes', 'No']}
              disabled={loading}
              required
            />
          </FormSection>

          <FormSection
            icon={<WalletCards />}
            title="Household financials"
            subtitle="All income fields use monthly values in Indian Rupees (INR)."
          >
            <Input
              label="Applicant income"
              prefix="₹"
              value={form.income}
              onChange={(v) => set('income', v)}
              error={errors.income}
              placeholder="50,000"
              min="0"
              max={FINANCIAL_BOUNDS.MAX_MONTHLY_INCOME}
              disabled={loading}
              required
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
              disabled={loading}
            />
            <Input
              label="Loan amount"
              suffix="lakh"
              value={form.amount}
              onChange={(v) => set('amount', v)}
              error={errors.amount}
              placeholder="25"
              min={FINANCIAL_BOUNDS.MIN_LOAN_AMOUNT_LAKH}
              max={FINANCIAL_BOUNDS.MAX_LOAN_AMOUNT_LAKH}
              disabled={loading}
              required
            />
            <Select
              label="Loan term"
              value={form.term}
              onChange={(v) => set('term', v)}
              error={errors.term}
              options={['60', '120', '180', '240', '360']}
              display={(v) => `${Number(v) / 12} years (${v} months)`}
              disabled={loading}
              required
            />

            <div className="estimate">
              <div className="estimate-item">
                <span className="estimate-label">Combined Household Income</span>
                <strong className="estimate-value">{formatINR(householdIncome)} / mo</strong>
              </div>
              <div className="estimate-item">
                <span className="estimate-label">Estimated Monthly Principal</span>
                <strong className="estimate-value">{form.amount ? formatINR(estimatedEMI) : '—'}</strong>
              </div>
              <small className="estimate-note">
                Principal-only approximation based on {form.term || '360'} months tenure; excludes interest, taxes, and bank processing fees.
              </small>
            </div>
          </FormSection>

          <FormSection
            icon={<ShieldCheck />}
            title="Credit history"
            subtitle="Choose the option that best represents the applicant."
          >
            <Segment
              label="Credit history"
              value={form.credit}
              onChange={(v) => set('credit', v)}
              options={['Good', 'Poor', 'Unknown']}
              error={errors.credit}
              disabled={loading}
              required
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
              label="Property area"
              value={form.zone}
              onChange={(v) => set('zone', v)}
              options={['Urban', 'Semi-Urban', 'Rural']}
              error={errors.zone}
              disabled={loading}
              required
            />
          </FormSection>
        </div>

        <aside className="submit-card card" style={{ position: 'sticky', top: '1.5rem', alignSelf: 'start' }}>
          <div className="submit-icon">
            <CircleGauge />
          </div>
          <h3>Ready to assess?</h3>
          <p>Real-time underwriting evaluation powered by the LoanGuard machine learning inference service.</p>

          {apiError && (
            <div
              className="error-banner"
              role="alert"
              style={{
                padding: '12px 14px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '8px',
                color: '#991B1B',
                fontSize: '0.875rem',
                marginBottom: '16px',
                display: 'flex',
                gap: '8px',
                alignItems: 'flex-start',
                lineHeight: '1.4',
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Backend API Error</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.8125rem' }}>{apiError}</p>
              </div>
            </div>
          )}

          <div className="notice">
            <ShieldCheck />
            <span>Advisory decision-support model. Evaluates similarity to historical approved applications; requires human underwriter review.</span>
          </div>

          <button
            type="submit"
            className="primary wide"
            disabled={loading}
            aria-disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Evaluating profile & generating decision explanations…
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
            aria-disabled={loading}
          >
            <RotateCcw size={16} />
            Clear form
          </button>
        </aside>
      </form>
    </>
  )
}
