#!/usr/bin/env python3
"""
Unit tests for LoanGuard dataset inspection utility (Phase 2).
Uses Python standard library `unittest` with temporary files.
"""

import os
import sys
import tempfile
import unittest
from pathlib import Path
import pandas as pd

# Add project root and scripts directory to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from inspect_datasets import inspect_dataset_file, inspect_single_csv, audit_all_raw_datasets


class TestDatasetInspection(unittest.TestCase):

    def setUp(self):
        self.test_dir = tempfile.TemporaryDirectory()
        self.test_path = Path(self.test_dir.name)

    def tearDown(self):
        self.test_dir.cleanup()

    def test_inspect_valid_csv_with_target(self):
        """Test inspection of a valid CSV with a known target column."""
        csv_file = self.test_path / "sample_valid.csv"
        df = pd.DataFrame({
            "Loan_ID": ["LP001", "LP002", "LP003", "LP004"],
            "Gender": ["Male", "Female", "Male", None],
            "ApplicantIncome": [5000, 6000, 7000, 8000],
            "Loan_Status": ["Y", "N", "Y", "Y"],
        })
        df.to_csv(csv_file, index=False)

        res = inspect_single_csv(csv_file)
        self.assertEqual(res["status"], "success")
        self.assertEqual(res["row_count"], 4)
        self.assertEqual(res["column_count"], 4)
        self.assertEqual(res["total_missing_cells"], 1)
        self.assertEqual(res["missing_counts"]["Gender"], 1)
        self.assertEqual(res["target_info"]["target_column"], "Loan_Status")
        self.assertEqual(res["target_info"]["target_counts"]["Y"], 3)
        self.assertEqual(res["target_info"]["target_counts"]["N"], 1)

    def test_inspect_unlabeled_csv(self):
        """Test inspection of a CSV without a target column."""
        csv_file = self.test_path / "sample_unlabeled.csv"
        df = pd.DataFrame({
            "Loan_ID": ["LP101", "LP102"],
            "Gender": ["Male", "Female"],
            "Income": [3000, 4000],
        })
        df.to_csv(csv_file, index=False)

        res = inspect_single_csv(csv_file)
        self.assertEqual(res["status"], "success")
        self.assertIsNone(res["target_info"]["target_column"])

    def test_inspect_missing_file(self):
        """Test that missing files are handled gracefully without raising unhandled exceptions."""
        non_existent = self.test_path / "does_not_exist.csv"
        res = inspect_single_csv(non_existent)
        self.assertEqual(res["status"], "error")
        self.assertIn("does not exist", res["error_message"].lower())

    def test_corrupt_csv_handling(self):
        """Test that malformed/corrupted CSV files return an error status rather than crashing."""
        corrupt_file = self.test_path / "corrupt.csv"
        # Write binary garbage that causes parsing issue if treated as malformed delimiter/encoding
        with open(corrupt_file, "wb") as f:
            f.write(b"\x00\xff\xfe\x00corrupt,data\n1,2,3,4,5,6,7\n")
        
        res = inspect_single_csv(corrupt_file)
        # Even if pandas reads or errors, it must return a valid dict
        self.assertIn(res["status"], ["success", "error"])

    def test_duplicate_row_detection(self):
        """Test that exact duplicate rows are correctly counted."""
        csv_file = self.test_path / "sample_duplicates.csv"
        df = pd.DataFrame({
            "ID": ["A1", "A2", "A3"],
            "Val": [10, 20, 30],
        })
        # Add exact duplicate row
        df = pd.concat([df, df.iloc[[0]]], ignore_index=True)
        df.to_csv(csv_file, index=False)

        res = inspect_single_csv(csv_file)
        self.assertEqual(res["status"], "success")
        self.assertEqual(res["exact_duplicates"], 1)

    def test_original_dataset_immutability(self):
        """Verify that inspecting raw datasets does not alter their file modification time or content."""
        raw_train = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
        if raw_train.exists():
            original_size = raw_train.stat().st_size
            original_mtime = raw_train.stat().st_mtime

            res = inspect_single_csv(raw_train)
            self.assertEqual(res["status"], "success")
            self.assertEqual(raw_train.stat().st_size, original_size)
            self.assertEqual(raw_train.stat().st_mtime, original_mtime)

    def test_inspect_parquet_format(self):
        """Test inspection of Parquet files using PyArrow."""
        import pyarrow as pa
        import pyarrow.parquet as pq

        parquet_file = self.test_path / "sample.parquet"
        table = pa.Table.from_pydict({
            "id": ["1", "2", "3"],
            "income": [1000.0, 2000.0, 3000.0],
            "loan_status": ["approved", "denied", "approved"],
        })
        pq.write_table(table, parquet_file)

        res = inspect_dataset_file(parquet_file)
        self.assertEqual(res["status"], "success")
        self.assertEqual(res["format"], "parquet")
        self.assertEqual(res["row_count"], 3)
        self.assertEqual(res["column_count"], 3)
        self.assertEqual(res["target_info"]["target_column"], "loan_status")
        self.assertEqual(res["target_info"]["target_counts_sample"]["approved"], 2)

    def test_train_vs_train_u6lujux_distinctness(self):
        """Verify train.csv (when in backup or raw) and train_u6lujuX_CVtuZ9i.csv are confirmed non-identical datasets."""
        raw_train_comp = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
        raw_train_s4 = PROJECT_ROOT / "data" / "raw" / "train.csv"
        backup_train_s4 = PROJECT_ROOT / "data" / "backup" / "train.csv"
        train_s4 = raw_train_s4 if raw_train_s4.exists() else backup_train_s4

        if raw_train_comp.exists() and train_s4.exists():
            res_comp = inspect_dataset_file(raw_train_comp)
            res_s4 = inspect_dataset_file(train_s4)

            self.assertEqual(res_comp["row_count"], 614)
            self.assertEqual(res_s4["row_count"], 58645)
            self.assertNotEqual(res_comp["row_count"], res_s4["row_count"])
            # Feature columns must not match
            self.assertNotEqual(set(res_comp["columns"]), set(res_s4["columns"]))
            # Target casing / values
            self.assertEqual(res_comp["target_info"]["target_column"], "Loan_Status")
            self.assertEqual(res_s4["target_info"]["target_column"], "loan_status")

    def test_loan_prediction_exact_duplicate(self):
        """Verify archived loan_prediction.csv is an exact content duplicate of train_u6lujuX_CVtuZ9i.csv."""
        raw_train = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
        archived_lp = PROJECT_ROOT / "data" / "archive" / "loan_prediction.csv"
        if raw_train.exists() and archived_lp.exists():
            df_train = pd.read_csv(raw_train)
            df_lp = pd.read_csv(archived_lp)
            self.assertEqual(df_train.shape, df_lp.shape)
            self.assertEqual(list(df_train.columns), list(df_lp.columns))
            self.assertTrue(df_train.equals(df_lp), "loan_prediction.csv data must be 100% identical to train_u6lujuX")

    def test_loan_approval_dataset_corrupted_structure(self):
        """Verify archived Loan Approval Dataset.csv contains 983 rows, 367 null target cells, and corrupt outliers."""
        archived_file = PROJECT_ROOT / "data" / "archive" / "Loan Approval Dataset.csv"
        if archived_file.exists():
            res = inspect_dataset_file(archived_file)
            self.assertEqual(res["status"], "success")
            self.assertEqual(res["row_count"], 983)
            self.assertEqual(res["column_count"], 13)
            self.assertEqual(res["exact_duplicates"], 1)
            self.assertEqual(res["missing_counts"]["Loan_Status"], 367)
            has_outlier_flag = any("outlier" in q.lower() or "term" in q.lower() for q in res["quality_flags"])
            self.assertTrue(has_outlier_flag, "Should flag extreme tenure outlier")

    def test_loan_approval_dataset_cleaned_structure(self):
        """Verify archived Loan Approval Dataset Cleaned.csv has 558 rows, Total_Income, and missing applicant income."""
        archived_file = PROJECT_ROOT / "data" / "archive" / "Loan Approval Dataset Cleaned.csv"
        if archived_file.exists():
            res = inspect_dataset_file(archived_file)
            self.assertEqual(res["status"], "success")
            self.assertEqual(res["row_count"], 558)
            self.assertEqual(res["column_count"], 12)
            self.assertIn("Total_Income", res["columns"])
            self.assertNotIn("ApplicantIncome", res["columns"])
            self.assertNotIn("CoapplicantIncome", res["columns"])

    def test_new_datasets_vs_excel_divergence(self):
        """Verify archived Loan Approval CSVs do not share schema or row count with loan_approval_dataset_clean.xlsx."""
        archived_csv = PROJECT_ROOT / "data" / "archive" / "Loan Approval Dataset.csv"
        archived_clean_csv = PROJECT_ROOT / "data" / "archive" / "Loan Approval Dataset Cleaned.csv"
        raw_xlsx = PROJECT_ROOT / "data" / "raw" / "loan_approval_dataset_clean.xlsx"
        backup_xlsx = PROJECT_ROOT / "data" / "backup" / "loan_approval_dataset_clean.xlsx"
        xlsx_file = raw_xlsx if raw_xlsx.exists() else backup_xlsx

        if archived_csv.exists() and xlsx_file.exists() and archived_clean_csv.exists():
            res_csv = inspect_dataset_file(archived_csv)
            res_clean_csv = inspect_dataset_file(archived_clean_csv)
            res_xlsx = inspect_dataset_file(xlsx_file)

            self.assertEqual(res_xlsx["row_count"], 4269)
            self.assertNotEqual(res_csv["row_count"], res_xlsx["row_count"])
            self.assertNotEqual(res_clean_csv["row_count"], res_xlsx["row_count"])
            # Excel features like cibil_score not in CSVs
            self.assertIn("cibil_score", res_xlsx["columns"])
            self.assertNotIn("cibil_score", res_csv["columns"])
            self.assertNotIn("cibil_score", res_clean_csv["columns"])

    def test_all_raw_datasets_immutability(self):
        """Verify active raw files in data/raw remain strictly read-only and unmodified."""
        raw_dir = PROJECT_ROOT / "data" / "raw"
        if not raw_dir.exists():
            return

        files = [f for f in raw_dir.iterdir() if f.is_file() and f.suffix.lower() in [".csv", ".xlsx", ".parquet"]]
        self.assertGreaterEqual(len(files), 2, f"Expected at least 2 active raw files (train and test), found {len(files)}")
        original_stats = {f.name: (f.stat().st_size, f.stat().st_mtime) for f in files}

        # Run complete audit
        audit = audit_all_raw_datasets(raw_dir)
        self.assertEqual(audit["status"], "success")
        self.assertEqual(audit["dataset_count"], len(files))

        # Re-check stats
        for f in files:
            orig_size, orig_mtime = original_stats[f.name]
            self.assertEqual(f.stat().st_size, orig_size, f"File size changed for {f.name}")
            self.assertEqual(f.stat().st_mtime, orig_mtime, f"Modification time changed for {f.name}")

    def test_archived_datasets_integrity(self):
        """Verify data/archive contains exactly the 4 archived files with intact contents."""
        archive_dir = PROJECT_ROOT / "data" / "archive"
        self.assertTrue(archive_dir.exists(), "data/archive directory must exist")
        archived_files = sorted([f.name for f in archive_dir.iterdir() if f.is_file()])
        expected_archived = [
            "Loan Approval Dataset Cleaned.csv",
            "Loan Approval Dataset.csv",
            "Loan Eligibility Prediction.csv",
            "loan_prediction.csv",
        ]
        self.assertEqual(archived_files, expected_archived)

    def test_canonical_raw_datasets_presence_and_isolation(self):
        """Verify canonical raw datasets exist and duplicate-derived dataset is strictly excluded from data/raw/."""
        raw_dir = PROJECT_ROOT / "data" / "raw"
        canonical_train = raw_dir / "train_u6lujuX_CVtuZ9i.csv"
        canonical_test = raw_dir / "test_Y3wMUE5_7gLdaTN.csv"
        raw_duplicate = raw_dir / "Loan Eligibility Prediction.csv"

        self.assertTrue(canonical_train.exists(), "Canonical train_u6lujuX_CVtuZ9i.csv must exist in data/raw/")
        self.assertTrue(canonical_test.exists(), "Official test_Y3wMUE5_7gLdaTN.csv must exist in data/raw/")
        self.assertFalse(raw_duplicate.exists(), "Loan Eligibility Prediction.csv must NOT reside in data/raw/")

        df_train = pd.read_csv(canonical_train)
        df_test = pd.read_csv(canonical_test)
        self.assertEqual(df_train.shape, (614, 13))
        self.assertEqual(df_test.shape, (367, 12))
        self.assertNotIn("Loan_Status", df_test.columns, "Official test set must remain unlabeled")

    def test_loan_eligibility_prediction_duplicate_nature(self):
        """Verify that Loan Eligibility Prediction.csv in data/archive/ is an indexed/imputed derivative of train_u6lujuX."""
        raw_train = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
        archived_new = PROJECT_ROOT / "data" / "archive" / "Loan Eligibility Prediction.csv"
        raw_new = PROJECT_ROOT / "data" / "raw" / "Loan Eligibility Prediction.csv"
        new_file = archived_new if archived_new.exists() else raw_new

        if raw_train.exists() and new_file.exists():
            df_train = pd.read_csv(raw_train)
            df_new = pd.read_csv(new_file)
            self.assertEqual(len(df_train), len(df_new))
            self.assertEqual(len(df_new), 614)
            # When sorted by Customer_ID (1 to 614), targets match 100%
            df_new_sorted = df_new.sort_values("Customer_ID").reset_index(drop=True)
            self.assertTrue((df_new_sorted["Loan_Status"] == df_train["Loan_Status"]).all())
            self.assertTrue((df_new_sorted["Applicant_Income"] == df_train["ApplicantIncome"]).all())
            self.assertTrue((df_new_sorted["Coapplicant_Income"] == df_train["CoapplicantIncome"]).all())

    def test_experiment_duplicate_audit_contract(self):
        """Verify that audit_dataset_overlap confirms 0 independent records contributed by derivative dataset."""
        from compare_experiments import audit_dataset_overlap

        canonical_path = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
        archive_path = PROJECT_ROOT / "data" / "archive" / "Loan Eligibility Prediction.csv"

        if canonical_path.exists() and archive_path.exists():
            audit = audit_dataset_overlap(canonical_path, archive_path)
            self.assertEqual(audit["canonical_rows"], 614)
            self.assertEqual(audit["derivative_rows"], 614)
            self.assertEqual(audit["independent_records_contributed"], 0)
            # Verify 100% matches on key features
            for feat in ["Loan_ID", "ApplicantIncome", "Education", "Property_Area", "Loan_Status"]:
                matches, total = audit["feature_matches"][feat]
                self.assertEqual(matches, total, f"Feature {feat} must match 100%")


if __name__ == "__main__":
    unittest.main()
