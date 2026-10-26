#!/usr/bin/env python3
"""
LoanGuard — End-to-End API Smoke Test Script (Phase 9)
======================================================
Verifies live backend endpoints, model readiness, authentication, and inference:
  1. GET  /health           (Checks service status and model readiness)
  2. GET  /model-info       (Validates metadata and performance metrics)
  3. POST /api/auth/register(Tests persistent user creation)
  4. POST /api/auth/login   (Validates credentials and session token)
  5. GET  /api/auth/me      (Validates authenticated session lookup)
  6. POST /predict          (Executes prime applicant prediction with ML pipeline)
  7. POST /predict          (Asserts HTTP 422 rejection on invalid payload)
  8. POST /api/auth/logout  (Invalidates user session)

Usage:
  python scripts/smoke_test_api.py [--url http://127.0.0.1:8000]
"""

import argparse
import json
import sys
import urllib.error
import urllib.request
import uuid
from typing import Any, Dict, Optional, Tuple


def make_request(
    url: str,
    method: str = "GET",
    data: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
) -> Tuple[int, Dict[str, Any], Dict[str, str]]:
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req_headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if headers:
        req_headers.update(headers)

    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            content = resp.read().decode("utf-8")
            resp_headers = dict(resp.info().items())
            return resp.status, json.loads(content) if content else {}, resp_headers
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        resp_headers = dict(e.headers.items()) if e.headers else {}
        try:
            parsed = json.loads(content)
        except Exception:
            parsed = {"raw": content}
        return e.code, parsed, resp_headers
    except Exception as e:
        return 0, {"error": str(e)}, {}


def run_smoke_tests(base_url: str) -> bool:
    print(f"\n=======================================================")
    print(f"LoanGuard API Smoke Test Runner")
    print(f"Target URL: {base_url}")
    print(f"=======================================================\n")

    passed = 0
    total = 8

    # 1. Health check
    print("[1/8] Testing GET /health ...")
    status, body, _ = make_request(f"{base_url}/health")
    if status == 200 and body.get("status") == "ok" and body.get("model_loaded") is True:
        print(f"  [PASS] Status={status}, model_loaded=True, version={body.get('model_version')}")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 2. Model info
    print("\n[2/8] Testing GET /model-info ...")
    status, body, _ = make_request(f"{base_url}/model-info")
    if status == 200 and body.get("model_ready") is True and "Random Forest" in body.get("model_name", ""):
        print(f"  [PASS] Status={status}, model_name='{body.get('model_name')}', features={len(body.get('feature_columns', []))}")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 3. Authentication: Register
    print("\n[3/8] Testing POST /api/auth/register ...")
    test_email = f"smoke_{uuid.uuid4().hex[:8]}@bank.internal"
    test_password = "SmokeTestPassword2026!"
    status, body, headers = make_request(
        f"{base_url}/api/auth/register",
        method="POST",
        data={"email": test_email, "full_name": "Smoke Test Officer", "password": test_password},
    )
    session_token = body.get("session_token")
    if status == 200 and body.get("success") is True and body.get("user", {}).get("email") == test_email:
        print(f"  [PASS] Registered test user '{test_email}', session token issued.")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 4. Authentication: Login
    print("\n[4/8] Testing POST /api/auth/login ...")
    status, body, headers = make_request(
        f"{base_url}/api/auth/login",
        method="POST",
        data={"email": test_email, "password": test_password},
    )
    if status == 200 and body.get("success") is True and body.get("session_token"):
        session_token = body.get("session_token")
        print(f"  [PASS] Logged in successfully. Token: {session_token[:12]}...")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 5. Authentication: /api/auth/me
    print("\n[5/8] Testing GET /api/auth/me (Authenticated Session Check) ...")
    auth_headers = {"Authorization": f"Bearer {session_token}"} if session_token else {}
    status, body, _ = make_request(f"{base_url}/api/auth/me", headers=auth_headers)
    if status == 200 and body.get("email") == test_email:
        print(f"  [PASS] Session verified. Identity: {body.get('full_name')} ({body.get('role')})")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 6. Valid prediction
    print("\n[6/8] Testing POST /predict (Valid Applicant) ...")
    prime_payload = {
        "gender": "Male",
        "married": "Married",
        "dependents": "2",
        "education": "Graduate",
        "selfEmployed": "No",
        "income": 75000.0,
        "coIncome": 25000.0,
        "amount": 25.0,
        "amount_in_lakhs": True,
        "term": 360.0,
        "credit": "Good",
        "zone": "Semi-Urban",
    }
    status, body, _ = make_request(f"{base_url}/predict", method="POST", data=prime_payload, headers=auth_headers)
    if status == 200 and body.get("approved") is True and body.get("outcome") == "Approved":
        print(f"  [PASS] Outcome={body.get('outcome')}, Approval Prob={body.get('approval_probability')}, Score={body.get('score')}")
        print(f"         Message: '{body.get('message')}'")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    # 7. Invalid prediction (Validation rejection)
    print("\n[7/8] Testing POST /predict (Negative Income Validation Rejection) ...")
    bad_payload = prime_payload.copy()
    bad_payload["income"] = -10000.0
    status, body, _ = make_request(f"{base_url}/predict", method="POST", data=bad_payload)
    if status == 422 and "Validation Error" in body.get("error", ""):
        print(f"  [PASS] Expected HTTP 422 rejected negative income correctly.")
        passed += 1
    else:
        print(f"  [FAIL] Expected status 422, got {status}. Response={body}")

    # 8. Authentication: Logout
    print("\n[8/8] Testing POST /api/auth/logout ...")
    status, body, _ = make_request(f"{base_url}/api/auth/logout", method="POST", headers=auth_headers)
    if status == 200 and body.get("success") is True:
        print(f"  [PASS] Successfully logged out and revoked session.")
        passed += 1
    else:
        print(f"  [FAIL] Status={status}, Response={body}")

    print(f"\n=======================================================")
    print(f"Smoke Test Summary: {passed}/{total} Passed")
    print(f"=======================================================\n")
    return passed == total


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="LoanGuard API Smoke Test")
    parser.add_argument("--url", default="http://127.0.0.1:8000", help="Base URL of LoanGuard API")
    args = parser.parse_args()

    success = run_smoke_tests(args.url.rstrip("/"))
    sys.exit(0 if success else 1)
