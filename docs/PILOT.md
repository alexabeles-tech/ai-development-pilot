# Pilot bootstrap

Goal: demonstrate one synthetic implementation, independent review, deterministic tests and bounded correction before using real code.

Proposed assignment (not yet authorized for agent execution): implement a pure Python function `normalize_label(value)` in `label.py` that accepts a string, strips surrounding whitespace, collapses internal whitespace to one ASCII space, and lowercases it; reject nonstrings with TypeError. No dependencies.

Acceptance tests are founder-controlled. Required CI and branch/ruleset enforcement must be verified before agent execution. Reviewer findings and test results must be attached to the PR. Maximum one correction round proposed; no automated correction dispatch until an external limit is implemented. No automatic merging. Founder approves final merge. No deployment or secrets.
