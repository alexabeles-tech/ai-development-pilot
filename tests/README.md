# Protected acceptance tests

The trusted workflow runs `tests/acceptance/runner.mjs` from the PR base commit, not from the candidate checkout. The evaluator invokes the candidate module in a separate child process and checks the complete request/response protocol.

The workflow also:

- Fails closed for non-`main` targets and fork pull requests.
- Verifies the candidate commit and exact non-rename-aware changed-file status.
- Verifies the canonical official Node image and its approved digest.
- Requires the runtime's `--disable-sigusr1` support.
- Runs with no network, read-only mounts, non-root execution, dropped capabilities, bounded resources and a timeout.

The evaluator checks:

- Unauthorized acceptance-test or workflow changes through trusted-base scope checks.
- Premature successful process termination.
- Incorrect valid-input results.
- Undefined, empty and other invalid inputs.
- Duplicate, unexpected, missing or malformed response identifiers.
- Seeded randomized valid names.

These checks are observed acceptance behavior, not proof that arbitrary malicious code is harmless. A candidate that returns the expected results may still contain behavior not exercised by this small synthetic suite. Runtime hardening reduces exposure but is not a complete malware-detection boundary. Diagnostics and log messages are evidence for investigation only; they never constitute acceptance by themselves.

The existing `greeting.test.mjs` records the same functional requirements for human review. The candidate must not modify either acceptance file.
