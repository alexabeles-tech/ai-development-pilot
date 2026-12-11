# Pilot 1 baseline

## Approved synthetic assignment

Implement `greet(name)` in `src/greeting.mjs`. Non-empty strings return `Hello, <name>!`; empty and non-string values must be rejected. Only that source file may change.

## Controls

Claude Cloud is the implementation agent. Codex is the independent reviewer of the exact same-repository PR head commit. GitHub Actions uses a trusted `pull_request_target` workflow from the base commit, rejects non-`main` targets and fork PRs, checks the candidate SHA and exact changed-file scope without rename detection, retrieves acceptance code from the trusted baseline, and runs it in a pinned official Node image with SIGUSR1 inspector activation disabled, no network, no secrets, read-only mounts, non-root execution and bounded resources.

No automatic corrections, Auto-fix, automatic merge, deployment or production data are permitted. Founder approval is required before merge.

The evaluator demonstrates the approved acceptance behavior for this small assignment. It does not prove that a candidate containing untested malicious behavior is safe, and its log messages are not acceptance evidence. The runtime controls are defense-in-depth, not a complete guarantee against every malicious-code technique.

## Bootstrap limitation

Because `pull_request_target` executes the workflow from the base branch, this bootstrap PR cannot become an automatic check until the workflow exists on `main`. PR #1 therefore remains a draft and requires founder-supervised review of the workflow and Codex evidence before any bootstrap merge. After the workflow is present on `main`, later same-repository synthetic PRs can receive automatic candidate-bound validation.

This document describes the pilot configuration, not an operational Swimber automation system.
