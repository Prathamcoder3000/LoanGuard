# 🛡️ LoanGuard — Loan Eligibility & Risk Assessment Dashboard

LoanGuard is an intuitive, modern financial analytics and risk assessment dashboard built with **React 19**, **TypeScript**, and **Tailwind CSS v4**. It helps financial institutions, loan officers, and applicants evaluate loan eligibility, calculate approval probabilities, and analyze credit risk factors in real time.

---

## ✨ Features

- **🎯 Real-Time Loan Prediction Engine**: Evaluates applicant credentials (income, co-applicant income, loan amount, loan term, credit history, education, property zone) to generate an instant eligibility outcome and scoring metric.
- **📊 Executive Dashboard**: Comprehensive overview of loan approval rates, risk profiles (Low, Moderate, High), average loan sizes, and recent application activity.
- **📜 Application History**: Automatically persists all processed loan applications to `localStorage`, allowing users to review, filter, and manage historical decisions.
- **🔍 Model Insights & Explainability**: Visual breakdown of credit score weights, income-to-installment thresholds, and risk factors influencing approval decisions.
- **🌗 Dark / Light Mode Support**: Seamless toggle between clean light and sleek dark mode themes with persistent user preferences.
- **📱 Fully Responsive Design**: Optimized for desktop, tablet, and mobile workflows with a clean, glassmorphic UI.

---

## 🛠️ Tech Stack

| Technology | Purpose |
| :--- | :--- |
| **[React 19](https://react.dev/)** | Modern UI component architecture |
| **[TypeScript 5.7](https://www.typescriptlang.org/)** | Type safety and developer experience |
| **[Vite 8](https://vite.dev/)** | Fast dev server and optimized production build |
| **[Tailwind CSS v4](https://tailwindcss.com/)** | Next-generation utility-first styling engine |
| **[Lucide React](https://lucide.dev/)** | Crisp, customizable icon library |

---

## 📂 Project Structure

```text
Build LoanGuard Prediction Dashboard/
├── public/                 # Static assets & favicon
├── src/
│   ├── App.tsx             # Primary dashboard application, views & prediction logic
│   ├── index.css           # Global stylesheet & Tailwind CSS v4 design tokens
│   ├── main.tsx            # React application entrypoint
│   └── vite-env.d.ts       # Vite TypeScript type declarations
├── index.html              # Vite HTML entry template
├── package.json            # Project dependencies & scripts
├── tsconfig.json           # TypeScript configuration
└── vite.config.ts          # Vite build & development server configuration
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
- **Node.js** (v18.0.0 or higher recommended)
- **npm** (comes bundled with Node.js)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/swarangisavekar07-cmd/LoanGuard-.git
   cd LoanGuard-
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the App

Start the development server:
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:8443
```
*(Note: Port 8443 is the default port defined in `vite.config.ts`. You can override it by setting the `PORT` environment variable, e.g., `PORT=5173 npm run dev`)*.

---

## 🏗️ Available Scripts

- **`npm run dev`**: Starts the Vite development server with Hot Module Replacement (HMR).
- **`npm run build`**: Compiles TypeScript and creates an optimized production bundle in `dist/`.
- **`npm run preview`**: Locally serves the production build for testing.
- **`npm run format`**: Formats the codebase using `oxfmt`.

---

## 🧠 Prediction Scoring Logic

The prediction algorithm dynamically calculates a composite credit score based on:
- **Credit History**: Evaluates historical credit performance (+30 for Good, -25 for Poor).
- **Debt-to-Income / Capacity Ratio**: Checks if monthly repayment capacity is comfortably within the threshold of total applicant income.
- **Loan Amount**: Applies adjusted risk weighting to higher loan amounts.
- **Education & Demographics**: Considers applicant background factors.
- **Risk Tiers**:
  - **Low Risk** (Score ≥ 75): Approved with optimal terms.
  - **Moderate Risk** (Score 50 – 74): Reviewed with standard conditions.
  - **High Risk** (Score < 50): Rejected or requires co-signer/collateral.

---

## 👤 Author

Developed by **Swarangi Savekar** ([@swarangisavekar07-cmd](https://github.com/swarangisavekar07-cmd)).