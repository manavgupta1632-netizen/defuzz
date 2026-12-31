# Defuzz · Round 2 validation

31 December 2026 · Windows, Node 24, Chrome · CP06 baseline 8ac9fd6, CP10 candidate 09c5f23. [Live app](https://defuzz-blue.vercel.app/) · [Full criteria](QA.md) · [Independent session guide](USABILITY.md)

## What changed

The Round 1 proposal described a rules engine with optional local inference. The shipped review uses deterministic matching in the browser. This keeps the core review available without accounts, model keys or a running local inference service. No model processed test requests. An editor can correct a match without changing the quotation. Early version history lets a reviewer compare replies with saved wording. The current language switch covers selected English and Roman Hindi expressions.

A client who lost connectivity while opening a valid link previously saw the same screen as someone using an expired link. The new page retains the secret in memory for a retry. A failed submission keeps the masked draft. Editing after preview requires a new preview. An uncertain network outcome does not prove delivery. Confirm with the project owner before requesting a replacement link.

## Acceptance record

Pass means the stated regression passed within the tested scope. Partial means a named part remains unverified. Deferred means the dependency is outside the current build. The physical phone run and automated tests are separate evidence.

| ID | Outcome | Observation or remaining check |
|---|---|---|
| Q01 | Pass | Website confirmed. Vague design and speed stayed open. |
| Q02 | Pass | Fully specified fixture produced no redundant questions. |
| Q03 | Pass | Tentative blog stayed off the checklist. |
| Q04 | Pass | Login exclusion retained without a positive task. |
| Q05 | Pass | Payment method and complexity raised without inventing a provider. |
| Q06 | Pass | Conflicting deadlines and repeated Unicode quotes kept separate offsets. |
| Q07 | Pass | Five pages, payment and both question languages verified on the specified example. |
| Q08 | Partial | Guest and client synthetic identifiers masked in observed traffic and replies. No comprehensive service log audit. Scope-change input deferred. |
| Q09 | Pass | Markup remained text. Invalid model output and retry behavior exercised with stubs only. |
| Q10 | Partial | Blank and length cases passed, provider quota and timeout simulated. No live inference service or ambiguous cloud-save retry test. |
| Q11 | Pass | Wrong purpose, expiry, revoke, reuse and read-window reset checked against migrations. Anonymous reads returned only the frozen projection. |
| Q12 | Pass | Two hosted identities tested owner isolation, unauthorized writes and deletion. Cascades also checked locally. |
| Q13 | Deferred | Repeated approved scope requires CP08. |
| Q14 | Deferred | Omission handling requires CP08. |
| Q15 | Deferred | Mixed change classification requires CP08. |
| Q16 | Pass | Editing, copy controls and denied-clipboard fallback passed. |
| Q17 | Pass | Google return preserved the guest project. Owner confirmed the brief opened. Stale tab rejected. |
| Q18 | Pass | Phone-to-laptop receipt confirmed by project owner. Separate synthetic run covered uncertain replies, polling and repeated submission. SQL tests rejected duplicate application. |
| Q19 | Deferred | Client sign-off requires CP07. Accepting replies is an owner action. |
| Q20 | Deferred | Change batches and reapproval require CP07–08. |
| Q21 | Deferred | No readiness score in the release. |
| Q22 | Partial | Keyboard, focus restoration, reduced motion and 320px layout passed. Physical phone workflow confirmed. The signed-out sample passed on Vercel at 390px with the cache disabled, 350 ms latency and 128 KB/s download. Actual 200% browser zoom remains unverified. |
| Q23 | Partial | Signed-out guest flow, hosted answers and interrupted requests exercised. Bundle marker scan described below. No live model or independent rehearsal. |
| Q24 | Deferred | Optional graph excluded. |
| Q25 | Pass | New review and canceled save kept synthetic input out of project storage. |
| Q26 | Pass | Photo date, ASAP, exclusions, gap corrections and citation integrity checked. |
| Q27 | Pass | Five-to-seven-page correction preserved the manual checklist. Ask again, rejection and approval exercised. |
| Q28 | Pass | Markdown and print output checked with manual edits and hidden information. |

## Scope of evidence

- The frozen 20 synthetic examples contain 35 confirmed and 16 unclear spans. All 51 expected spans and labels matched, with zero missed or unsupported confirmations on that set. These fixtures were available during development. No independent human accuracy estimate or time saving claim is supported.
- A marker scan of 61 exported JS, HTML and text files found a Supabase library prefix check, zero matching long secret-key strings, and no tested service-role variable, private-key header, model-key variable or synthetic email marker. This limited scan cannot rule out all secrets.
- Zero independent usability sessions reported. Record consented aggregate results after 3–5 sessions. The project owner's phone test does not count as independent feedback.
- Reproduce with npm ci, lint, typecheck, test, build and test:e2e as listed in the README. Set TEST_HOSTED=1 for recovery and answer flows only with an authorized test project. Synthetic hosted tests create anonymous identities and clean up test briefs.

## Architecture and dependencies

Browser input → editable masked copy → local rules and exact offsets → editable brief, checklist and questions. Explicit saves use IndexedDB or Supabase Auth and Postgres. The owner selects questions from a saved revision. Only the URL fragment carries the initial secret. The page removes it and calls database functions over HTTPS. A transaction records one submission. The owner polls while visible, compares answers and applies decisions. Approval creates a revision and preserves manual output edits. The static Next.js export runs on Vercel. GitHub Actions runs the application checks.

Direct packages and license identifiers come from package-lock.json. Next 16.5.3, React and React DOM 19.3.1, Supabase JS 2.121.0 and Zod 4.6.7 use MIT. Lucide React 0.577.0 uses ISC. Fontsource EB Garamond 5.3.1 and Inter 5.3.2 use OFL-1.1. TypeScript, PGlite and Playwright use Apache-2.0. Vitest, Tailwind, ESLint, serve and type declarations use MIT. See the lockfile for the exact toolchain. Codex assisted implementation, test creation, debugging, deployments and documentation. The supplied plan, logo and Round 1 material informed the design. Verify original asset permissions and individual member contributions with the registered team before filing.

## Three proposed Round 3 improvements

1. **Version-specific client approval.** Today the owner reviews answers. Add a separate client decision tied to an immutable snapshot. Race two decisions and verify only one succeeds and later edits require fresh approval (Q19).
2. **Approved scope comparison.** Today saved history requires manual comparison. Classify explicit additions, changes, removals and uncertainty against an approved baseline. Silence must preserve existing scope. Apply accepted changes once (Q13–15, Q20).
3. **Explainable readiness.** Today users see open questions without a score. Add applicability controls, weights and visible reasons. Verify 30%, 33% and N/A in the defined applicability cases (Q21).

These are proposals for team confirmation. Do not claim the shipped masking or language toggle as future work.

## Candidate run

[CI on 09c5f23](https://github.com/manavgupta1632-netizen/defuzz/actions/runs/52996576121) passed. Local lint, type checking, unit tests, build and 18 default browser checks passed. Three configured checks passed against the local export, including a repeated layout test, simulated interrupted requests and a real Supabase test with synthetic data. On Vercel the interrupted-request check passed. The concurrent answer flow exceeded its 18-second wait for two question fields once. An unchanged isolated rerun completed in 52.7 seconds. Root cause remains unconfirmed. Verify on the demonstration network before presenting.

The 28 rows comprise 17 passes, four partial checks and seven deferrals. Remaining human evidence includes independent usability sessions, contributor verification, and a teammate rehearsal. See the [filing checklist](CP00-AUDIT.md) before submission.
