---
name: bug-detector
description: Analyze code for bugs, verify findings with reproducible tests, and suggest minimal fixes.
---

# Bug Detector Skill

## Purpose
Identify software defects and provide evidence-based, minimal fixes.

## Instructions

1. Read the relevant source code and acceptance criteria before identifying bugs.
2. Explain each suspected bug and identify its root cause.
3. Provide a reproducible test case with specific input and expected output.
4. Distinguish confirmed bugs from possible issues.
5. Do not claim that a bug exists unless the code or a reproducible test supports the finding.
6. Suggest the smallest code change that fixes the confirmed bug.
7. Avoid unrelated refactoring and preserve existing requirements.
8. Run the relevant tests after proposing a fix.
9. Report which tests passed or failed using the actual test output.
10. State any remaining limitations or unverified assumptions.

## Required Output

For each finding, provide:
- **Bug:** A short description.
- **Root cause:** The specific code or logic responsible.
- **Reproduction:** Input and steps to reproduce the issue.
- **Expected behavior:** What should happen.
- **Actual behavior:** What happens.
- **Minimal fix:** The smallest suitable correction.
- **Verification:** Test results after the fix.