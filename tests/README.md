# Protected acceptance tests

The trusted workflow runs `tests/acceptance/runner.mjs` from the PR base commit, not from the candidate checkout. The evaluator invokes the candidate module in a separate child process and checks the complete request/response protocol.

This catches:

- Unauthorized acceptance-test or workflow changes through the exact changed-file scope check.
- Premature successful process termination.
- Incorrect valid-input results.
- Acceptance of invalid input.
- Candidate writes, dependency installation and network access through the read-only, non-root Docker runtime.

The existing `greeting.test.mjs` records the same functional requirements for human review. The candidate must not modify either acceptance file.
