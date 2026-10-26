# LoanGuard: Model Reliability & Demographic Fairness Assessment

**Document Title:** LoanGuard Phase 4 Fairness Audit, Subgroup Analysis & Ethical Safeguards  
**System Name:** LoanGuard — ML-Based Loan Approval Prediction System  
**Date:** October 26, 2026  
**Status:** Completed & Verified  
**Selected Model:** Tuned Random Forest Classifier (`models/loan_approval_model.joblib`)  
**Scope:** Educational & Exploratory Subgroup Analysis  

---

## 1. Executive Summary & Context

Automated algorithmic decision-making in retail lending carries legal, moral, and regulatory obligations (e.g., Fair Housing Act, Equal Credit Opportunity Act). Biased algorithms risk perpetuating systemic historical inequities by denying credit access to protected or underrepresented demographic groups.

This document presents a **limited, educational fairness audit** of the LoanGuard Phase 4 Random Forest pipeline on the held-out test partition ($N=123$). We evaluate performance parity across two demographic dimensions recorded in the historical dataset:
1. **Gender:** Male vs Female applicants.
2. **Marital Status:** Married vs Single/Unmarried applicants.

### Critical Academic Framing:
> [!IMPORTANT]
> This analysis is strictly exploratory and educational for a college project demonstration. The small subgroup sample sizes (e.g. $N=25$ female applicants in the test partition) mean point estimates carry substantial statistical uncertainty. This document **does not** constitute a certified regulatory compliance audit or proof of algorithmic neutrality.

---

## 2. Demographic Subgroup Performance Audit

The table below presents empirical classification metrics calculated across demographic slices of the locked held-out test set ($N=123$):

| Sensitive Attribute | Demographic Subgroup | Sample Size ($N$) | Ground Truth Approval Rate | Model Predicted Approval Rate | Subgroup Accuracy | True Positive Rate (Equal Opportunity) | False Positive Rate (Risk Exposure) |
|---|---|---:|---:|---:|---:|---:|---:|
| **Gender** | **Male** | 96 (78.0%) | 72.92% (70 / 96) | 84.38% (81 / 96) | **86.46%** | **98.57%** (69 / 70) | 46.15% (12 / 26) |
| | **Female** | 25 (20.3%) | 56.00% (14 / 25) | 72.00% (18 / 25) | **84.00%** | **100.00%** (14 / 14) | 36.36% (4 / 11) |
| | *Unrecorded / NaN* | 2 (1.6%) | 50.00% (1 / 2) | 50.00% (1 / 2) | 100.00% | 100.00% (1 / 1) | 0.00% (0 / 1) |
| **Marital Status** | **Married (Yes)** | 79 (64.2%) | 75.95% (60 / 79) | 87.34% (69 / 79) | **88.61%** | **100.00%** (60 / 60) | 47.37% (9 / 19) |
| | **Single (No)** | 44 (35.8%) | 56.82% (25 / 44) | 72.73% (32 / 44) | **79.55%** | **96.00%** (24 / 25) | 42.11% (8 / 19) |

---

## 3. Detailed Subgroup Findings & Interpretation

### A. Gender Analysis
1. **Accuracy Parity:** Overall classification accuracy is remarkably consistent across genders: **86.46% for Male** applicants and **84.00% for Female** applicants (difference of only $2.46\%$).
2. **Equal Opportunity (True Positive Rate):**
   - For creditworthy applicants, the model achieves a **100.0% TPR for females** (all 14 approved) and **98.57% TPR for males** (69 of 70 approved). Creditworthy female applicants are not being disproportionately denied.
3. **Disparate Impact / Demographic Parity Ratio:**
   - Predicted Approval Rate for Females ($72.0\%$) vs Males ($84.4\%$) yields a selection ratio of $\frac{72.0}{84.4} = \mathbf{0.853}$ (85.3%).
   - Under the EEOC "Four-Fifths Rule" ($80\%$ rule), a selection rate ratio above $0.80$ is an initial indicator that disparate impact is not present in the model's predictions.
   - The primary driver of the difference in raw approval rates is the underlying historical distribution of the dataset: actual ground truth approval rate was $56.0\%$ for females vs $72.9\%$ for males, largely driven by lower historical co-applicant income in female applicant files in this 2012-vintage dataset.

### B. Marital Status Analysis
1. **Household Income Confounding:**
   - Married applicants have a higher ground truth approval rate ($75.95\%$) and predicted approval rate ($87.34\%$) than single applicants ($56.82\%$ and $72.73\%$).
   - This difference is heavily correlated with **Coapplicant Income**: married applicants frequently report two earners, significantly increasing debt-service capacity.
2. **TPR Balance:** True Positive Rate remains very high for both groups: **100.0% for Married** applicants and **96.00% for Single** applicants.

---

## 4. Fundamental Fairness Fallacies & Technical Safeguards

When presenting this research to academic evaluators, three common algorithmic fairness misconceptions must be addressed:

### Fallacy 1: "Fairness Through Blindness" (Dropping Sensitive Features)
- **The Misconception:** Dropping `Gender` and `Married` guarantees an unbiased model.
- **Why It Fails:** Machine learning models readily exploit **proxy variables**. Features like `ApplicantIncome`, `CoapplicantIncome`, `Dependents`, and `Property_Area` correlate with demographic attributes. Removing the protected attribute does not eliminate the latent correlation and prevents the developer from auditing or auditing for disparities.
- **LoanGuard Approach:** We retain demographic features for auditing, verify their minimal Gini importance ($< 0.5\%$), and inspect subgroup parity directly.

### Fallacy 2: Statistical Association Equals Structural Bias
- Discrepancies in raw approval rates often reflect historical socio-economic disparities in credit history and household income rather than intentional model bias.
- In this dataset, `Credit_History` accounts for $51.7\%$ of model importance. When credit history is poor, both male and female applicants are rejected at rates exceeding $90\%$.

### Fallacy 3: Small-Sample Over-Confidence
- In our held-out test split, there are only **11 rejected female applicants** and **14 approved female applicants**.
- If a single applicant's prediction shifts from rejection to approval, the Female False Positive Rate swings by $\pm 9.1\%$.
- **Conclusion:** Small sample sizes induce wide confidence intervals. Findings must be interpreted as descriptive observations rather than definitive population claims.

---

## 5. Prohibited Uses & Governance Recommendations

1. **Academic Demonstration Only:** The LoanGuard system must not be deployed in real commercial credit operations without comprehensive bias mitigation, disparate impact testing on large representative datasets, and legal oversight.
2. **Human-in-the-Loop Requirement:** Algorithmic credit scoring models should serve as advisory decision-support tools for human underwriters, not autonomous arbiters.
3. **Adverse Action Transparency:** Applicants denied credit must receive specific, legally compliant adverse action notices identifying primary contributing factors (e.g. "Absence of verified prior credit footprint", "High debt-to-income ratio") as derived from SHAP attributions rather than demographic indicators.
