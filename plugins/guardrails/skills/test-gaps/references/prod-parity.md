# Production parity

Tests only prove what their setup contains. Every difference from production is removed, or written down with its reason.

## Compare

Read what production puts around the code: infrastructure files, the deploy workflow, the container's environment, the CDN. Then read the test setup. Compare:

- response headers, including the CSP
- build variables, and files the deploy adds
- environment variables, both missing from tests and set only in tests
- hosts: which calls leave the page's own origin
- routing and redirects outside the app
- versions: what is true only while an old page meets a new API

For each difference, find the code that behaves differently because of it. An early return on an unset variable can switch off a whole feature.

## Choose

For each difference, recommend one:

1. **Remove it**: the tests get what production has.
2. **Substitute it**: a stand-in, with a test of what it stands in for.
3. **Accept it**: with the reason.

Replay past incidents: would this setup have caught each one? Sending the CSP in tests catches nothing for a feature that is switched off there, or that calls the page's own host instead of another.

## Keep it

Write `prod-parity.json` (below) and a check that compares both sides and fails on any difference the file doesn't list. The check lives in the project, so CI doesn't need this plugin. Add it to CI, and to `.claude/config/lint-gate.json` if the project has one.

## Rules

- Never point tests at production, or use its credentials.
- Record a variable's name, never a secret's value.
- Derive the test's values from production's files where possible. A second copy is a new gap.

## prod-parity.json

It lists differences only. What matches is compared by the check and not written down.

```json
{
  "production": ["infra/cloudfront-response-headers-policy.json", ".github/workflows/ci.yml"],
  "tests": ["apps/web/playwright.config.ts"],
  "differences": [
    {
      "what": "build:VITE_RELEASE",
      "state": "substituted",
      "why": "A fixed commit, so a test can serve a newer one",
      "coveredBy": "apps/web/e2e/member/release.spec.ts"
    },
    {
      "what": "env:THROTTLE",
      "state": "tests-only",
      "why": "The suite signs in faster than the limit allows",
      "coveredBy": null
    }
  ]
}
```

- `what`: `header:`, `build:`, `env:`, `file:`, `host:` or `route:`, then its name.
- `state`: `substituted`, `absent` (production only) or `tests-only`.
- `coveredBy`: the test that covers it, or `null` for a risk the user accepted.

The check fails when a difference isn't listed, when a listed one no longer exists, or when a `coveredBy` file is missing. It prints the `null` ones on every run.
