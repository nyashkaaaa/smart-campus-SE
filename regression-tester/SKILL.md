---
name: regression-tester
description: Derive regression tests from acceptance criteria, verify expected behavior and non-mutation, and report test execution honestly.
---

# Regression Tester Skill

## Purpose
Design reliable regression tests from acceptance criteria and existing defects.

## Instructions

1. Read the acceptance criteria, relevant source code, and existing tests before proposing new tests.
2. Derive test cases directly from each acceptance criterion. Include normal cases, boundary cases, invalid inputs, and relevant regression scenarios.
3. Use a fixed clock value and fresh test fixtures. Do not rely on the real current time or shared mutable test data.
4. Assert exact expected results, including availability status and relevant error messages when specified by the requirements.
5. Verify that operations do not mutate booking data when non-mutation is required.
6. Test boundary conditions explicitly, including intervals that touch at their endpoints.
7. Prefer the smallest test that reproduces a specific defect. Avoid duplicate tests that provide no additional coverage.
8. Follow the project's existing test framework and conventions.
9. Run tests only when a terminal or test-execution tool is available.
10. Never claim that tests were executed unless actual execution results are available.
11. If execution is unavailable, label tests as proposed or unexecuted and provide the commands needed to run them.
12. After a fix, run the previously failing regression test and then the full relevant test suite, if execution is available.
13. Report missing coverage, assumptions, failures, and remaining limitations honestly.

## Required Output

Provide:
- Acceptance criterion covered
- Test name and purpose
- Test input and fixture
- Expected result
- Exact assertion, where useful
- Whether the test was executed
- Actual result, if executed
- Coverage gaps and recommendations