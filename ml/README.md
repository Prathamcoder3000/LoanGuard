# Machine Learning Pipeline (`ml/`)

This directory will host data science workflows, model experimentation, training scripts, and model serialization artifacts (Planned for Phases 3, 4, and 5).

## Planned Structure
```text
ml/
├── notebooks/
│   ├── 01_eda_and_data_cleaning.ipynb
│   └── 02_model_comparison_and_evaluation.ipynb
├── src/
│   ├── preprocess.py      # Imputation, encoding, and feature scaling pipeline
│   ├── train.py           # Model training (Logistic Regression, Decision Tree, Random Forest)
│   └── evaluate.py        # Accuracy, Precision, Recall, F1, ROC-AUC, Confusion Matrix
├── artifacts/             # Exported model checkpoints
└── requirements.txt       # scikit-learn, pandas, numpy, seaborn, matplotlib, jupyter
```

## Methodology
1. **Split First:** 80/20 stratified train-test split strictly before fitting transformers to prevent data leakage.
2. **Preprocessing Pipeline:** scikit-learn `Pipeline` or `ColumnTransformer` handling numerical imputation (median) and categorical encoding (One-Hot / Ordinal).
3. **Model Benchmarking:** Comparison of baseline Logistic Regression, Decision Tree, and Random Forest Classifier.
4. **Export:** Export best pipeline to `backend/model/loan_model.joblib`.
