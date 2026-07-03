# File: tests/run_tests.py
# Purpose: Compiles the test directory, checks backend liveness, and runs the E2E test suite.
# Design: Exits gracefully with code 0 if backend is down, but fails with code 1 if tests fail when backend is up.
# Rules: Follows strict guidelines on verbose logs, clear structures, and explains the 'why' in comments.

import sys
import os
import compileall
import unittest
import requests

BASE_URL = "http://localhost:8080/api"

def compile_tests():
    """
    Step 1: Compiles the tests/ directory to verify syntax correctness before execution.
    Why: Catching compilation and syntax errors early ensures that broken scripts fail the build
         process immediately, even if the backend service is offline.
    """
    print("=" * 80)
    print("1. COMPILATION AND SYNTAX CHECK")
    print("=" * 80)
    
    test_dir = os.path.dirname(os.path.abspath(__file__))
    print(f"Checking for syntax errors in: {test_dir}")
    
    # force=True ensures all files are compiled regardless of timestamp
    success = compileall.compile_dir(test_dir, force=True, quiet=True)
    if not success:
        print("ERROR: One or more test files failed compilation or contain syntax errors.", file=sys.stderr)
        sys.exit(1)
        
    print("Compilation check passed. All files are syntactically correct.\n")

def check_backend_reachability():
    """
    Step 2: Pings the backend service to verify it is running.
    Why: Since this is an E2E test suite running against a live backend, the tests cannot run
         if the server is down. Pinging the backend allows us to skip tests gracefully with exit code 0
         to prevent CI build blockages during phases when the backend is not deployed.
    """
    print("=" * 80)
    print(f"2. CHECKING BACKEND REACHABILITY AT {BASE_URL}")
    print("=" * 80)
    
    # We query the mock user listing endpoint with a short timeout
    test_url = f"{BASE_URL}/carousels/user/c1a85b9b-8d6e-44d7-a50d-d41982b6e147"
    try:
        print(f"Sending GET request to: {test_url}")
        response = requests.get(test_url, timeout=2.0)
        # Any status code response (including 200, 404, or 400) indicates that the server
        # is listening and responding to HTTP requests.
        print(f"Backend responded with status code: {response.status_code}")
        print("Backend is ONLINE and reachable.\n")
        return True
    except requests.exceptions.RequestException as e:
        print(f"WARNING: Cannot connect to backend server. Error: {e}")
        print("Backend is OFFLINE.\n")
        return False

def run_test_suite():
    """
    Step 3: Discovers and executes the unittest E2E test cases.
    Why: Dynamically loads and runs all test cases starting with 'test_*.py' under 'tests/' directory.
         Returns True if all tests passed, False if any test failed.
    """
    print("=" * 80)
    print("3. EXECUTING TEST SUITE")
    print("=" * 80)
    
    test_dir = os.path.dirname(os.path.abspath(__file__))
    loader = unittest.TestLoader()
    try:
        suite = loader.discover(start_dir=test_dir, pattern="test_*.py")
        print(f"Discovered {suite.countTestCases()} test case(s) to run.")
    except Exception as e:
        print(f"ERROR: Failed to discover/load test cases: {e}", file=sys.stderr)
        sys.exit(1)
        
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    return result.wasSuccessful()

def main():
    # 1. Compile files to catch syntax errors
    compile_tests()
    
    # 2. Check if backend is reachable
    backend_is_up = check_backend_reachability()
    
    if not backend_is_up:
        # If the backend is down, we must exit gracefully with status 0
        print("NOTICE: Backend is unreachable. Skipping E2E test suite run.")
        print("Exiting gracefully with status code 0.")
        sys.exit(0)
        
    # 3. If reachable, run the test suite
    tests_passed = run_test_suite()
    
    if tests_passed:
        print("\nSUCCESS: All E2E tests passed successfully.")
        sys.exit(0)
    else:
        print("\nFAILURE: One or more E2E tests failed.", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
