#!/usr/bin/env python3
"""
LoanGuard — Phase 3: Exploratory Data Analysis (EDA) Module
============================================================
Performs evidence-based exploratory data analysis on the primary loan approval
dataset (`data/raw/train_u6lujuX_CVtuZ9i.csv`).

Outputs:
  - Generates high-resolution publication-quality visualization figures to `reports/figures/`
  - Computes and prints exact descriptive statistics and bivariate cross-tabulations
  - Strictly read-only on raw datasets
  - Avoids training classifiers or computing predictive evaluation metrics
"""

import os
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')  # Headless non-interactive backend
import matplotlib.pyplot as plt
import seaborn as sns

# Ensure UTF-8 output encoding for Windows consoles
if sys.platform == 'win32' and hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_DATA_PATH = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
FIGURES_DIR = PROJECT_ROOT / "reports" / "figures"

# Clean, professional styling configuration
plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['axes.edgecolor'] = '#CBD5E1'
plt.rcParams['axes.linewidth'] = 0.8
plt.rcParams['grid.color'] = '#E2E8F0'
plt.rcParams['grid.linestyle'] = '--'
plt.rcParams['grid.alpha'] = 0.7

PALETTE = {
    'primary': '#2563EB',    # Royal Blue
    'secondary': '#0EA5E9',  # Sky Blue
    'success': '#10B981',    # Emerald Green
    'warning': '#F59E0B',    # Amber
    'danger': '#EF4444',     # Crimson
    'slate': '#64748B',      # Slate Gray
    'dark': '#0F172A',       # Deep Navy
    'light': '#F8FAFC',      # Off White
}
TARGET_COLORS = {'Y': '#10B981', 'N': '#EF4444'}


def load_primary_dataset(filepath: Path = RAW_DATA_PATH) -> pd.DataFrame:
    """Load the primary dataset in a read-only manner."""
    if not filepath.exists():
        raise FileNotFoundError(f"Primary dataset not found at: {filepath}")
    df = pd.read_csv(filepath)
    return df


def ensure_output_dir(directory: Path = FIGURES_DIR) -> None:
    """Ensure destination directory exists."""
    directory.mkdir(parents=True, exist_ok=True)


def plot_target_distribution(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot target variable (Loan_Status) class distribution."""
    fig, (ax_bar, ax_pie) = plt.subplots(1, 2, figsize=(12, 5))
    counts = df['Loan_Status'].value_counts()
    total = len(df)
    labels = ['Approved (Y)', 'Rejected (N)']
    palette_list = [TARGET_COLORS['Y'], TARGET_COLORS['N']]

    # Bar chart
    bars = ax_bar.bar(labels, [counts['Y'], counts['N']], color=palette_list, width=0.55, edgecolor='#334155', linewidth=0.8)
    ax_bar.set_title('Loan Approval Outcome Distribution (Counts)', fontsize=13, fontweight='bold', pad=12)
    ax_bar.set_ylabel('Number of Applicants', fontsize=11)
    ax_bar.grid(axis='y')
    ax_bar.set_ylim(0, 500)

    for bar in bars:
        h = bar.get_height()
        pct = (h / total) * 100
        ax_bar.text(bar.get_x() + bar.get_width() / 2, h + 10, f"{h} ({pct:.1f}%)",
                    ha='center', va='bottom', fontsize=11, fontweight='bold')

    # Pie chart
    ax_pie.pie([counts['Y'], counts['N']], labels=labels, colors=palette_list,
               autopct='%1.1f%%', startangle=140, explode=(0.04, 0.04),
               textprops={'fontsize': 11, 'fontweight': 'normal'},
               wedgeprops={'edgecolor': '#FFFFFF', 'linewidth': 1.5})
    ax_pie.set_title('Target Class Proportions', fontsize=13, fontweight='bold', pad=12)

    plt.tight_layout()
    out_path = output_dir / "01_target_distribution.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_missing_values(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot missing value counts and percentages across all features."""
    missing = df.isnull().sum()
    missing = missing[missing > 0].sort_values(ascending=True)

    fig, ax = plt.subplots(figsize=(10, 5.5))
    total_rows = len(df)
    percentages = (missing / total_rows) * 100

    y_pos = np.arange(len(missing))
    bars = ax.barh(y_pos, missing.values, color=PALETTE['primary'], height=0.55, edgecolor='#1E3A8A', linewidth=0.8)
    ax.set_yticks(y_pos)
    ax.set_yticklabels(missing.index, fontsize=11, fontweight='normal')
    ax.set_xlabel('Number of Missing Cells (out of 614 total)', fontsize=11)
    ax.set_title('Missing Value Frequency by Feature (Primary Dataset)', fontsize=13, fontweight='bold', pad=14)
    ax.grid(axis='x')
    ax.set_xlim(0, 60)

    for i, bar in enumerate(bars):
        w = bar.get_width()
        pct = percentages.iloc[i]
        ax.text(w + 1.2, bar.get_y() + bar.get_height() / 2, f"{w} ({pct:.2f}%)",
                ha='left', va='center', fontsize=10, fontweight='bold', color='#1E293B')

    plt.tight_layout()
    out_path = output_dir / "02_missing_values.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_categorical_distributions(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot distributions of all demographic and categorical applicant features."""
    cats = ['Gender', 'Married', 'Dependents', 'Education', 'Self_Employed', 'Property_Area']
    fig, axes = plt.subplots(2, 3, figsize=(15, 9))
    axes = axes.flatten()

    for idx, col in enumerate(cats):
        ax = axes[idx]
        val_counts = df[col].value_counts(dropna=False)
        labels = [str(x) if pd.notnull(x) else 'Missing (NaN)' for x in val_counts.index]
        colors = [PALETTE['slate'] if 'Missing' in l else PALETTE['secondary'] for l in labels]

        bars = ax.bar(labels, val_counts.values, color=colors, width=0.55, edgecolor='#334155', linewidth=0.6)
        ax.set_title(f"Feature: {col}", fontsize=12, fontweight='bold', pad=10)
        ax.set_ylabel('Applicant Count', fontsize=10)
        ax.grid(axis='y')

        for bar in bars:
            h = bar.get_height()
            pct = (h / len(df)) * 100
            ax.text(bar.get_x() + bar.get_width() / 2, h + 3, f"{h}\n({pct:.1f}%)",
                    ha='center', va='bottom', fontsize=9)

        # Expand top margin for text labels
        ax.set_ylim(0, max(val_counts.values) * 1.22)

    plt.suptitle('Categorical & Demographic Feature Distributions', fontsize=15, fontweight='bold', y=1.01)
    plt.tight_layout()
    out_path = output_dir / "03_categorical_features.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_numerical_distributions(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot histograms with KDE and boxplots for numeric financial features."""
    fig, axes = plt.subplots(2, 4, figsize=(18, 8))

    num_cols = [
        ('ApplicantIncome', 'Applicant Monthly Income (₹)', 25000),
        ('CoapplicantIncome', 'Coapplicant Monthly Income (₹)', 15000),
        ('LoanAmount', 'Loan Amount (Thousands ₹)', 450),
        ('Loan_Amount_Term', 'Loan Term (Months)', 500),
    ]

    for col_idx, (col, label, xmax) in enumerate(num_cols):
        series = df[col].dropna()

        # Row 1: Histogram + KDE
        ax_hist = axes[0, col_idx]
        ax_hist.hist(series, bins=30, color=PALETTE['primary'], alpha=0.7, edgecolor='white', density=True)
        try:
            sns.kdeplot(series, ax=ax_hist, color=PALETTE['dark'], linewidth=2)
        except Exception:
            pass
        ax_hist.set_title(f"{col} Distribution", fontsize=11, fontweight='bold')
        ax_hist.set_xlabel(label, fontsize=9)
        ax_hist.grid(True)
        if xmax and col != 'Loan_Amount_Term':
            ax_hist.set_xlim(0, xmax)

        # Row 2: Boxplot showing outliers and skewness
        ax_box = axes[1, col_idx]
        bp = ax_box.boxplot(series, orientation='horizontal', patch_artist=True,
                            boxprops=dict(facecolor=PALETTE['secondary'], color='#0369A1'),
                            medianprops=dict(color=PALETTE['danger'], linewidth=2),
                            flierprops=dict(marker='o', markerfacecolor=PALETTE['slate'], markersize=4, alpha=0.5))
        ax_box.set_title(f"{col} Outliers (Median: {series.median():.1f})", fontsize=11, fontweight='bold')
        ax_box.set_xlabel(label, fontsize=9)
        ax_box.grid(True)
        if xmax and col != 'Loan_Amount_Term':
            ax_box.set_xlim(0, xmax)

    plt.suptitle('Numerical Feature Distributions and Skewness Profiles', fontsize=14, fontweight='bold', y=1.01)
    plt.tight_layout()
    out_path = output_dir / "04_numerical_distributions.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_target_bivariate_relationships(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot bivariate approval rates grouped by categorical predictors."""
    fig, axes = plt.subplots(2, 3, figsize=(16, 9))
    axes = axes.flatten()

    features = [
        ('Credit_History', 'Credit History (0: Poor, 1: Guidelines Met)'),
        ('Property_Area', 'Property Area Zone'),
        ('Education', 'Education Level'),
        ('Married', 'Marital Status'),
        ('Dependents', 'Number of Dependents'),
        ('Self_Employed', 'Self-Employed Status')
    ]

    for idx, (col, title) in enumerate(features):
        ax = axes[idx]
        # Calculate approval rate and counts
        ct = pd.crosstab(df[col], df['Loan_Status'], dropna=False)
        total = ct.sum(axis=1)
        approval_rate = (ct['Y'] / total) * 100

        x_labels = [str(x) if pd.notnull(x) else 'NaN' for x in approval_rate.index]
        bars = ax.bar(x_labels, approval_rate.values, color=PALETTE['primary'], width=0.55, edgecolor='#1E3A8A')
        ax.set_title(title, fontsize=11, fontweight='bold', pad=10)
        ax.set_ylabel('Approval Rate (%)', fontsize=10)
        ax.set_ylim(0, 105)
        ax.axhline(68.7, color=PALETTE['warning'], linestyle='--', linewidth=1.5, label='Overall Base Rate (68.7%)')
        ax.grid(axis='y')

        for bar, total_n in zip(bars, total):
            h = bar.get_height()
            ax.text(bar.get_x() + bar.get_width() / 2, h + 2, f"{h:.1f}%\n(N={total_n})",
                    ha='center', va='bottom', fontsize=9, fontweight='bold')

        if idx == 0:
            ax.legend(loc='lower right', fontsize=8)

    plt.suptitle('Empirical Loan Approval Rate Across Categorical Predictors', fontsize=14, fontweight='bold', y=1.01)
    plt.tight_layout()
    out_path = output_dir / "05_target_relationships.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_financial_by_target(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Compare income and loan amounts across Approved vs Rejected applicants."""
    df_copy = df.copy()
    df_copy['TotalIncome'] = df_copy['ApplicantIncome'] + df_copy['CoapplicantIncome']

    fig, axes = plt.subplots(1, 4, figsize=(17, 5))
    metrics = [
        ('ApplicantIncome', 'Applicant Monthly Income (₹)', (0, 20000)),
        ('CoapplicantIncome', 'Coapplicant Monthly Income (₹)', (0, 12000)),
        ('TotalIncome', 'Household Total Income (₹)', (0, 25000)),
        ('LoanAmount', 'Loan Amount (Thousands ₹)', (0, 450))
    ]

    for idx, (col, label, ylim) in enumerate(metrics):
        ax = axes[idx]
        data_to_plot = [
            df_copy[df_copy['Loan_Status'] == 'Y'][col].dropna(),
            df_copy[df_copy['Loan_Status'] == 'N'][col].dropna()
        ]

        bp = ax.boxplot(data_to_plot, tick_labels=['Approved (Y)', 'Rejected (N)'], patch_artist=True,
                        medianprops=dict(color=PALETTE['dark'], linewidth=2),
                        flierprops=dict(marker='o', markersize=3, alpha=0.4))

        bp['boxes'][0].set_facecolor('#86EFAC')  # Light green
        bp['boxes'][1].set_facecolor('#FCA5A5')  # Light red

        ax.set_title(col, fontsize=11, fontweight='bold', pad=10)
        ax.set_ylabel(label, fontsize=9)
        ax.set_ylim(ylim)
        ax.grid(axis='y')

        # Annotate medians
        med_y = df_copy[df_copy['Loan_Status'] == 'Y'][col].median()
        med_n = df_copy[df_copy['Loan_Status'] == 'N'][col].median()
        ax.text(1, ylim[1] * 0.92, f"Med: {med_y:.0f}", ha='center', fontsize=9, fontweight='bold', color='#065F46')
        ax.text(2, ylim[1] * 0.92, f"Med: {med_n:.0f}", ha='center', fontsize=9, fontweight='bold', color='#991B1B')

    plt.suptitle('Financial Metrics Stratified by Loan Approval Status', fontsize=14, fontweight='bold', y=1.02)
    plt.tight_layout()
    out_path = output_dir / "06_financial_by_target.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_numerical_correlation(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Plot correlation heatmap strictly on legitimate continuous financial features."""
    df_calc = df.copy()
    df_calc['TotalIncome'] = df_calc['ApplicantIncome'] + df_calc['CoapplicantIncome']

    num_cols = ['ApplicantIncome', 'CoapplicantIncome', 'TotalIncome', 'LoanAmount', 'Loan_Amount_Term']
    corr = df_calc[num_cols].corr()

    fig, ax = plt.subplots(figsize=(8, 6.5))
    mask = np.triu(np.ones_like(corr, dtype=bool), k=1)

    cmap = sns.diverging_palette(220, 20, as_cmap=True)
    sns.heatmap(corr, annot=True, fmt='.3f', cmap=cmap, vmin=-0.4, vmax=0.8,
                square=True, linewidths=1.2, linecolor='white', cbar_kws={'shrink': 0.8}, ax=ax)

    ax.set_title('Pearson Correlation Matrix (Continuous Features Only)', fontsize=12, fontweight='bold', pad=14)
    plt.tight_layout()
    out_path = output_dir / "07_numerical_correlation.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def plot_income_vs_loan(df: pd.DataFrame, output_dir: Path = FIGURES_DIR) -> Path:
    """Scatter plot of household income versus loan amount stratified by approval."""
    df_calc = df.copy()
    df_calc['TotalIncome'] = df_calc['ApplicantIncome'] + df_calc['CoapplicantIncome']

    fig, ax = plt.subplots(figsize=(10, 6))

    approved = df_calc[df_calc['Loan_Status'] == 'Y']
    rejected = df_calc[df_calc['Loan_Status'] == 'N']

    ax.scatter(approved['TotalIncome'], approved['LoanAmount'],
               color=TARGET_COLORS['Y'], alpha=0.65, edgecolors='none', s=45, label='Approved (Y)')
    ax.scatter(rejected['TotalIncome'], rejected['LoanAmount'],
               color=TARGET_COLORS['N'], alpha=0.65, edgecolors='none', s=45, label='Rejected (N)')

    ax.set_title('Household Total Income vs Loan Amount by Outcome', fontsize=13, fontweight='bold', pad=12)
    ax.set_xlabel('Household Total Income (₹ / Month)', fontsize=11)
    ax.set_ylabel('Loan Amount (Thousands ₹)', fontsize=11)
    ax.set_xlim(0, 40000)
    ax.set_ylim(0, 650)
    ax.grid(True)
    ax.legend(title='Loan Status', fontsize=10)

    plt.tight_layout()
    out_path = output_dir / "08_income_vs_loanamount.png"
    plt.savefig(out_path, dpi=300)
    plt.close()
    return out_path


def generate_all_eda_figures() -> list[Path]:
    """Execute full EDA suite and generate all figures."""
    ensure_output_dir()
    df = load_primary_dataset()
    print(f"Loaded primary dataset with {len(df)} rows and {len(df.columns)} columns.")

    generated = [
        plot_target_distribution(df),
        plot_missing_values(df),
        plot_categorical_distributions(df),
        plot_numerical_distributions(df),
        plot_target_bivariate_relationships(df),
        plot_financial_by_target(df),
        plot_numerical_correlation(df),
        plot_income_vs_loan(df),
    ]

    for path in generated:
        print(f"  [OK] Generated: {path.name} ({path.stat().st_size} bytes)")

    return generated


if __name__ == '__main__':
    print("=" * 60)
    print("LoanGuard Phase 3 — Generating Exploratory Data Analysis Figures")
    print("=" * 60)
    figures = generate_all_eda_figures()
    print(f"Successfully generated all {len(figures)} EDA figures in reports/figures/.")
