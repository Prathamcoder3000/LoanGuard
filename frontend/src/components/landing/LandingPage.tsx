import { useState } from 'react'
import {
  Shield,
  ArrowRight,
  CheckCircle2,
  Lock,
  BarChart3,
  FileText,
  Sliders,
  Scale,
  Sun,
  Moon,
  Menu,
  X,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Database,
  Cpu,
} from 'lucide-react'
import type { Page } from '../../types'

interface LandingPageProps {
  go: (page: Page) => void
  onNavigateRoute: (route: 'landing' | 'login' | 'register' | 'app') => void
  dark: boolean
  setDark: (val: boolean | ((prev: boolean) => boolean)) => void
  isAuthenticated: boolean
  userName: string
}

export function LandingPage({
  go,
  onNavigateRoute,
  dark,
  setDark,
  isAuthenticated,
  userName,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleStartApp = () => {
    onNavigateRoute('app')
    go('dashboard')
  }

  const handleGoToSection = (id: string) => {
    setMobileMenuOpen(false)
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-200">
      {/* 1. Header & Navigation */}
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-text)] shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <span className="font-semibold text-lg tracking-tight text-[var(--text)]">
                LoanGuard
              </span>
              <span className="ml-2 hidden rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--muted)] sm:inline-block">
                Underwriting Intelligence
              </span>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
            <button
              onClick={() => handleGoToSection('capabilities')}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
            >
              Capabilities
            </button>
            <button
              onClick={() => handleGoToSection('how-it-works')}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
            >
              How It Works
            </button>
            <button
              onClick={() => handleGoToSection('governance')}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
            >
              Model Governance
            </button>
            <button
              onClick={() => handleGoToSection('responsible-ai')}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
            >
              Responsible AI
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setDark((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <button
                onClick={handleStartApp}
                className="flex items-center gap-2 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-text)] shadow-sm transition-all hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
              >
                <span>Dashboard ({userName.split(' ')[0]})</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigateRoute('login')}
                  className="rounded-md px-3.5 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onNavigateRoute('register')}
                  className="rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-text)] shadow-sm transition-all hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                >
                  Get Started
                </button>
              </div>
            )}

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] md:hidden hover:bg-[var(--surface-2)]"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-[var(--line)] bg-[var(--surface)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3">
              <button
                onClick={() => handleGoToSection('capabilities')}
                className="text-left text-sm font-medium text-[var(--text-secondary)] py-1.5"
              >
                Capabilities
              </button>
              <button
                onClick={() => handleGoToSection('how-it-works')}
                className="text-left text-sm font-medium text-[var(--text-secondary)] py-1.5"
              >
                How It Works
              </button>
              <button
                onClick={() => handleGoToSection('governance')}
                className="text-left text-sm font-medium text-[var(--text-secondary)] py-1.5"
              >
                Model Governance
              </button>
              <button
                onClick={() => handleGoToSection('responsible-ai')}
                className="text-left text-sm font-medium text-[var(--text-secondary)] py-1.5"
              >
                Responsible AI
              </button>
              <div className="mt-3 pt-3 border-t border-[var(--line)] flex flex-col gap-2">
                {isAuthenticated ? (
                  <button
                    onClick={handleStartApp}
                    className="w-full rounded-md bg-[var(--primary)] py-2 text-center text-sm font-medium text-[var(--primary-text)]"
                  >
                    Open Dashboard
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onNavigateRoute('login')}
                      className="w-full rounded-md border border-[var(--line)] py-2 text-center text-sm font-medium text-[var(--text)]"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => onNavigateRoute('register')}
                      className="w-full rounded-md bg-[var(--primary)] py-2 text-center text-sm font-medium text-[var(--primary-text)]"
                    >
                      Create Account
                    </button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Hero Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] shadow-xs">
                <span className="flex h-2 w-2 rounded-full bg-[var(--approved)] animate-pulse"></span>
                <span>LOAN APPROVAL ANALYSIS</span>
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl lg:text-5xl/tight">
                Understand loan approval outcomes with greater clarity.
              </h1>

              <p className="mt-6 text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                Explore applicant information through a machine-learning model trained on historical
                loan approval data. Review estimated outcomes, inspect model information, and keep your
                analysis organized.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={handleStartApp}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-6 py-3 text-base font-semibold text-[var(--primary-text)] shadow-sm transition-all hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                >
                  <span>Explore LoanGuard</span>
                  <ArrowRight className="h-5 w-5" />
                </button>

                {!isAuthenticated && (
                  <button
                    onClick={() => onNavigateRoute('login')}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-6 py-3 text-base font-medium text-[var(--text)] transition-all hover:bg-[var(--surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                  >
                    <span>Sign in to Workspace</span>
                  </button>
                )}
              </div>

              {/* Trust Indicators */}
              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-[var(--line)] pt-6 max-w-xl">
                <div>
                  <div className="text-2xl font-bold text-[var(--text)] tabular-nums">85.4%</div>
                  <div className="text-xs text-[var(--muted)] font-medium mt-0.5">Test Accuracy</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[var(--text)] tabular-nums">0.8339</div>
                  <div className="text-xs text-[var(--muted)] font-medium mt-0.5">ROC-AUC Score</div>
                </div>
                <div title="11 Underwriting Attributes: Applicant Income, Coapplicant Income, Loan Amount, Term, Credit History, Education, Dependents, Marital Status, Gender, Self-Employment, and Property Zone">
                  <div className="text-2xl font-bold text-[var(--text)] tabular-nums">11 Features</div>
                  <div className="text-xs text-[var(--muted)] font-medium mt-0.5">Assessed Inputs</div>
                </div>
              </div>
            </div>

            {/* Hero Real Product Preview */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-full max-w-lg rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] p-6 shadow-xl transition-all">
                {/* Preview Header */}
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--surface-2)] text-[var(--primary)]">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                        Underwriting Evaluation
                      </div>
                      <div className="text-sm font-semibold text-[var(--text)]">
                        Sample Scenario #LG-4821 (Illustrative)
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-[var(--approved-border)] bg-[var(--approved-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--approved)]">
                    Approved
                  </span>
                </div>

                {/* Input Summary Grid */}
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                    <span className="text-[var(--muted)]">Monthly Household Income</span>
                    <p className="font-semibold text-sm text-[var(--text)] tabular-nums mt-0.5">₹1,00,000</p>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                    <span className="text-[var(--muted)]">Requested Loan Amount</span>
                    <p className="font-semibold text-sm text-[var(--text)] tabular-nums mt-0.5">₹25.0 Lakhs</p>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                    <span className="text-[var(--muted)]">Credit History</span>
                    <p className="font-semibold text-sm text-[var(--approved)] mt-0.5">Good (1.0)</p>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                    <span className="text-[var(--muted)]">Property Location</span>
                    <p className="font-semibold text-sm text-[var(--text)] mt-0.5">Semi-Urban</p>
                  </div>
                </div>

                {/* Machine Learning Output Breakdown */}
                <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--muted)]">Approval Likelihood</span>
                    <span className="text-xs font-bold text-[var(--text)] tabular-nums">63.7%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                    <div
                      className="h-full rounded-full bg-[var(--approved)] transition-all duration-500"
                      style={{ width: '63.7%' }}
                    ></div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3">
                    <div>
                      <span className="text-[11px] text-[var(--muted)]">Assessed Risk Tier</span>
                      <p className="font-semibold text-xs text-[var(--moderate)] mt-0.5">Moderate</p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--muted)]">Confidence Score</span>
                      <p className="font-semibold text-xs text-[var(--text)] tabular-nums mt-0.5">64 / 100</p>
                    </div>
                  </div>
                </div>

                {/* Model Attribution & Verification Pill */}
                <div className="mt-4 flex items-center justify-between text-[11px] text-[var(--muted)] border-t border-[var(--line)] pt-3">
                  <span className="inline-flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-[var(--muted)]" />
                    <span>Random Forest v1.0.0</span>
                  </span>
                  <span className="font-medium text-[var(--text-secondary)]">
                    Offline n=123 benchmark
                  </span>
                </div>

                {/* Explicit Illustrative Badge */}
                <div className="mt-3 rounded bg-[var(--surface-2)] p-2 text-center text-[10px] text-[var(--muted)]">
                  Illustrative sample evaluation. All predictions reflect historical patterns.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Product Capabilities Section */}
      <section id="capabilities" className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Core Capabilities
            </h2>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
              Engineered for rigorous financial evaluation
            </p>
            <p className="mt-4 text-base text-[var(--text-secondary)]">
              LoanGuard unites production-grade machine learning with disciplined financial interfaces,
              enabling institutions to analyze underwriting decisions with speed and transparency.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {/* Card 1 */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-6 transition-all hover:border-[var(--line-strong)] hover:shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--line)] text-[var(--text)]">
                <Sliders className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Automated Underwriting
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Evaluates applicant income, co-applicant financials, requested loan principal, and credit history in real-time.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-6 transition-all hover:border-[var(--line-strong)] hover:shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--line)] text-[var(--text)]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Calibrated Scoring
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Derives probability-backed approval confidence and risk tiers directly from historical lending patterns.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-6 transition-all hover:border-[var(--line-strong)] hover:shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--line)] text-[var(--text)]">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Application History
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Keep client-side records organized with fast multi-field search, risk tier filtering, and one-click CSV export.
              </p>
            </div>

            {/* Card 4 */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-6 transition-all hover:border-[var(--line-strong)] hover:shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--line)] text-[var(--text)]">
                <Database className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Model Governance
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Inspect held-out test benchmarks, confusion matrix metrics, and feature transformations without obscured parameters.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How It Works Section */}
      <section id="how-it-works" className="py-20 sm:py-24 border-t border-[var(--line)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Workflow
            </h2>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text)]">
              Three steps from input to insight
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Step 1 */}
            <div className="relative rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-[var(--primary-text)]">
                1
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Enter Applicant Profile
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Provide applicant financial parameters including gross monthly earnings, co-applicant income, tenure, and credit indicator.
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-[var(--primary-text)]">
                2
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Pipeline Inference
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                A leakage-safe ColumnTransformer applies median imputation and standard scaling before evaluating through regularized Random Forest.
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-[var(--primary-text)]">
                3
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">
                Review Decision Support
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Inspect estimated outcome classification, statistical approval confidence, and underwriting factors with complete transparency.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Model Transparency & Governance Section */}
      <section id="governance" className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Empirical Evaluation
              </h2>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text)]">
                Verified Model Governance
              </p>
              <p className="mt-4 text-base text-[var(--text-secondary)] leading-relaxed">
                Model metrics must be founded on genuine statistical validation, not marketing claims.
                The LoanGuard pipeline was evaluated against six candidate algorithms across 5-fold stratified cross-validation.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span className="text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text)]">Held-Out Test Partition:</strong> Evaluated on 20% unseen test records (n=123) with strict seed control.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span className="text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text)]">Zero Data Leakage:</strong> Imputers and scalers fit strictly on training data folds.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span className="text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text)]">Regularized Architecture:</strong> Random forest with depth constraint (max_depth=4) to prevent overfitting.
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Held-Out Test Benchmarks (n=123)
                  </span>
                  <span className="text-xs font-semibold text-[var(--approved)]">Verified</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                    <span className="text-xs text-[var(--muted)]">Test Accuracy</span>
                    <p className="text-2xl font-bold text-[var(--text)] tabular-nums mt-1">85.37%</p>
                    <span className="text-[11px] text-[var(--muted)]">105 of 123 correct</span>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                    <span className="text-xs text-[var(--muted)]">ROC-AUC Score</span>
                    <p className="text-2xl font-bold text-[var(--text)] tabular-nums mt-1">0.8339</p>
                    <span className="text-[11px] text-[var(--muted)]">Ranking capability</span>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                    <span className="text-xs text-[var(--muted)]">Macro F1 Score</span>
                    <p className="text-2xl font-bold text-[var(--text)] tabular-nums mt-1">0.8016</p>
                    <span className="text-[11px] text-[var(--muted)]">Balanced harmonic mean</span>
                  </div>
                  <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                    <span className="text-xs text-[var(--muted)]">Balanced Accuracy</span>
                    <p className="text-2xl font-bold text-[var(--text)] tabular-nums mt-1">77.04%</p>
                    <span className="text-[11px] text-[var(--muted)]">Dual-class mean recall</span>
                  </div>
                </div>

                <div className="mt-4 rounded-lg bg-[var(--surface)] p-3 text-xs text-[var(--text-secondary)] border border-[var(--line)]">
                  <strong className="text-[var(--text)]">Confusion Matrix Breakdown:</strong>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[11px] text-[var(--muted)]">
                    <span>True Negatives (Rejections): 21</span>
                    <span>True Positives (Approvals): 84</span>
                    <span>False Positives: 17</span>
                    <span>False Negatives: 1</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Responsible-Use & Ethical Disclosure Section */}
      <section id="responsible-ai" className="py-16 sm:py-20 border-t border-[var(--line)]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] p-8 sm:p-10 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--moderate)]">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-[var(--text)]">
                Responsible AI & Advisory Decision Support
              </h2>
            </div>

            <div className="mt-5 space-y-3.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              <p>
                LoanGuard is developed as an educational and academic decision-support prototype. Its
                predictions reflect underwriting patterns extracted from historical training datasets and
                may not generalize to every contemporary borrower profile or lending environment.
              </p>
              <p>
                <strong className="text-[var(--text)]">Critical Semantic Distinction:</strong> Approval Probability
                measures the statistical consistency between an applicant profile and historical approval decisions.
                It is <strong className="text-[var(--text)]">not a prediction of borrower default</strong> or credit delinquency.
              </p>
              <p>
                Underwriting recommendations produced by this system do not constitute a legally binding
                credit offer, credit score, or professional financial advice.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final Call to Action */}
      <section className="border-t border-[var(--line)] bg-[var(--surface)] py-16 sm:py-20 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            Ready to explore institutional underwriting analysis?
          </h2>
          <p className="mt-3 text-base text-[var(--text-secondary)] max-w-2xl mx-auto">
            Experience the complete machine learning decision workflow in action.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={handleStartApp}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-6 py-3 text-base font-semibold text-[var(--primary-text)] shadow-sm transition-all hover:bg-[var(--primary-hover)]"
            >
              <span>Explore LoanGuard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {!isAuthenticated && (
              <button
                onClick={() => onNavigateRoute('login')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-6 py-3 text-base font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-[var(--line)] bg-[var(--bg)] py-12 text-sm text-[var(--muted)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-[var(--text)]" />
              <span className="font-semibold text-[var(--text)]">LoanGuard</span>
              <span className="text-xs text-[var(--muted)]">— ML-Based Underwriting System</span>
            </div>

            <div className="flex items-center gap-6 text-xs text-[var(--text-secondary)]">
              <button onClick={() => handleGoToSection('capabilities')} className="hover:text-[var(--text)]">
                Capabilities
              </button>
              <button onClick={() => handleGoToSection('governance')} className="hover:text-[var(--text)]">
                Model Governance
              </button>
              <button onClick={() => handleGoToSection('responsible-ai')} className="hover:text-[var(--text)]">
                Responsible AI
              </button>
              <a
                href="https://github.com/swarangisavekar07-cmd/LoanGuard-"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--text)]"
              >
                <span>GitHub Repository</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--line)] pt-6 text-center text-xs text-[var(--muted)]">
            © 2026 LoanGuard | Developed by Prathamesh Shelar, Swarangi Savekar &amp; Ketaki Patil | Academic Machine Learning Project
          </div>
        </div>
      </footer>
    </div>
  )
}
