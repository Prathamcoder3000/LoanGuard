import type { ReactNode } from 'react'

export type Page = 'dashboard' | 'prediction' | 'history' | 'insights' | 'settings' | 'result'

export type Outcome = 'Approved' | 'Not approved'

export type RiskTier = 'Low' | 'Moderate' | 'High'

export type FeatureContribution = {
  feature: string
  feature_key?: string
  value_display: string
  contribution: number
  direction: 'favorable' | 'unfavorable' | 'neutral'
  impact_level: 'High' | 'Moderate' | 'Low'
  description: string
}

export type PredictionExplanation = {
  base_probability: number
  top_drivers: FeatureContribution[]
  summary: string
  causal_disclaimer: string
}

export type Application = {
  id: string
  date: string
  amount: number
  income: number
  applicantIncome?: number
  coApplicantIncome?: number
  outcome: Outcome
  risk: RiskTier
  score: number
  zone: string
  education: string
  credit: string
  term: number
  gender?: string
  married?: string
  dependents?: string
  selfEmployed?: string
  approvalProbability?: number
  rejectionProbability?: number
  modelVersion?: string
  message?: string
  explanation?: PredictionExplanation
  tier?: 'guest' | 'authenticated'
}

export type FormData = {
  gender: string
  married: string
  dependents: string
  education: string
  selfEmployed: string
  income: string
  coIncome: string
  amount: string
  term: string
  credit: string
  zone: string
}

export type FormErrors = Partial<Record<keyof FormData, string>>

export type PredictionFactor = {
  good: boolean
  title: string
  text: string
}
