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

Write `prod-parity.json` (below) and a check that compares both sides and fails on any difference the file doesn't list. Copy `assets/parity.ts` and its test, and write the project's own reading of its files after `assets/check-parity.example.ts`. The check lives in the project, so CI doesn't need this plugin. Add it to CI, and to `.claude/config/lint-gate.json` if the project has one.

## Rules

- Never point tests at production, or use its credentials.
- Record a variable's name, never a secret's value.
- Open a test before naming it as the one that covers a difference: a comment saying the tests cover something is not proof, and a test that skips itself in CI covers nothing there.
- Derive the test's values from production's files where possible. A second copy is a new gap.

## prod-parity.json

It lists differences only. What matches is compared by the check and not written down.

```json
{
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
      "why": "Every browser of the suite shares one address, which the limits would refuse",
      "coveredBy": "apps/api/src/client-error/client-error-limit.api.test.ts"
    }
  ]
}
```

- `what`: `header:`, `build:`, `env:`, `file:`, `host:`, `route:` or `site:` (what only the test's own server needs), then its name.
- `state`: `substituted` (both set it, not alike, or production takes it from a secret), `absent` (production only) or `tests-only`.
- `coveredBy`: the test that covers it, or `null` for a risk the user accepted.

The check fails when a difference isn't listed, when a listed one no longer exists, or when a `coveredBy` file is missing. It prints the `null` ones on every run.

## What has worked

- **Headers**: the test server reads production's own policy file and swaps in only the hosts it stands in for. A host the policy leaves out then stays out.
- **Blocked hosts**: one guard on every browser the suite opens fails a test on any CSP refusal. It finds blocks nobody wrote a test for. In production, report `securitypolicyviolation` events where errors already go, by host only.
- **Other hosts**: the stand-in runs on an origin of its own, or the browser never needs the policy's leave.
- **Old page, new API**: stamp the test build with a release. Answer one call in a shape it can't read until the page loads again, then change what the site says is live.
- **Stubs in WebKit**: requests can go through the page's service worker, past the test's stubs. Block service workers in a test that stubs answers, and check that the stub was hit.
