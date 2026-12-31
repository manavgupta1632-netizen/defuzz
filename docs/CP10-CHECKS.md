# CP10 engineering checks

1 January 2027 · [Acceptance criteria](QA.md) · [Independent session guide](USABILITY.md)

Scope includes shipped functionality through CP09. This is a technical regression record. No independent usability results or team contribution claims are inferred from automation.

| ID | Result | Evidence and limits |
|---|---|---|
| Q01 | Pass | Website retained. Modern and quickly stayed open. |
| Q02 | Pass | Fully specified control had no outstanding questions and scored 100%. |
| Q03 | Pass | Tentative blog excluded from confirmed tasks. |
| Q04 | Pass | Negative login statement remained an exclusion. |
| Q05 | Pass | Missing payment method and complexity raised. |
| Q06 | Pass | Conflicting dates stayed unresolved. Repeated and Unicode evidence retained offsets. |
| Q07 | Pass | Roman Hindi quotes, English brief, both question languages, uncertainty and negation checked. |
| Q08 | Partial | Synthetic masks checked in browser input, saved content, answers and scope-change requests. No application console calls in src. External service logs have not been comprehensively audited. |
| Q09 | Pass | Markup displayed as text. Malformed and unsupported provider evidence rejected in stub tests. |
| Q10 | Pass | Limits, timeout, quotas and retry covered. Hosted lost-acknowledgement test in answers.spec.ts and isolated database replay in the demo. |
| Q11 | Pass | Local migrations enforce link expiry, purpose, replacement, revocation, single submission and read window. |
| Q12 | Pass | Local roles and prior hosted owner tests cover isolation and deletion. |
| Q13 | Pass | Equivalent counts and payment synonyms are covered without creating a draft. |
| Q14 | Pass | An omitted payment feature survives a design request. |
| Q15 | Pass | Page change, payment removal, booking addition and uncertain blog classified with baseline and source checks. |
| Q16 | Pass | Output edits, language switch, copying and fallback selection exercised. |
| Q17 | Pass | Local stale tabs, historical copies, deletion and account-switch guards checked. Google return previously confirmed by owner. |
| Q18 | Pass | Prior owner phone-to-laptop confirmation, synthetic hosted answers and local duplicate guards. |
| Q19 | Pass | Locked history, purpose and expiry tests. Hosted concurrency and separate PostgreSQL contention checked at CP07. |
| Q20 | Pass | Reject all, selective acceptance, new approval and reopening original. Hosted repeated write rejected at CP08. |
| Q21 | Pass | 30% to 33% to N/A, reload, undo, new blockers and accepted budget reply. |
| Q22 | Pass | Keyboard flow at actual 200% zoom, reduced motion at 320px, throttled 390px and prior phone check. |
| Q23 | Partial | Signed-out demo, stubbed provider outage and export scan. No live inference service configured. Deployment logs and independent device rehearsal remain outside this run. |
| Q24 | Deferred | Optional graph is outside the shipped build. |
| Q25 | Pass | Signed-out review and canceled save leave the project shelf empty. |
| Q26 | Pass | Source integrity, owner correction and unresolved fields tested. |
| Q27 | Pass | Hosted correction flow retained manual checklist and original page value during reply review. |
| Q28 | Pass | Markdown and print layout limited to reviewed outputs. |

## Run record

[Linux CI at fd859b4](https://github.com/manavgupta1632-netizen/defuzz/actions/runs/53028978827) passed lint, type checking, 91 Vitest checks and 23 Playwright tests. Median input through review was 109.5 ms for 20 synthetic inputs in CI, excluding navigation. All 51 expected spans matched their labels and source slices (35 confirmed and 16 unclear). Zero missed claims, unsupported confirmations or offset errors on this set. Automated review by Codex. No independent human evaluation.

The initial Chrome zoom test reproduced loss of focus after Review request. The fix moves focus to the readiness summary or scope comparison heading. Sticky controls now release space on short screens. Chrome on Windows passed four targeted tests against the local production export, including keyboard navigation at 200% browser zoom in an isolated profile, a 350 ms latency sample and recovery after an interrupted client read and submission. Check the device pixel ratio and layout width together to distinguish real zoom from viewport resizing.

The isolated demo deliberately loses a committed first-save response. Retry recovers the same revision before the budget reply and approval flow. The build flagged zero files in 70 CI assets and 72 local production assets.

Vercel deployment dpl_2km3abkxtNTWHgGiiPMGe23hVtra passed the hosted mobile-width answer cycle (including lost acknowledgement and removal), throttled sample, interrupted client flow and 200% zoom test. The fifth test used the local export at 320px. Automated approval review blocked downloading production runtime messages for local filtering. No runtime logs were retrieved. Totals across the criteria are 25 passes, two partial and one deferred. Keep issue #11 open.

## Scope and limitations

The application uses local extraction rules. The optional model transport is simulated with synthetic inputs. No model name applies. Inference failures are injected. The 20 frozen requests in tests/requests/gold.ts are development fixtures. Exact matching checks both labels and evidence offsets. These numbers cannot estimate accuracy on unseen briefs.

The postbuild check in scripts/check-export.mjs scans text assets for selected credential formats, private link fragments and synthetic markers without printing matches. It cannot establish that every possible secret is absent. Application code review and marker checks do not cover provider-side retention. Do not attach browser profiles or private logs to issues.

CP10.2 still requires 3–5 consenting participants to attempt the workflow unaided, a recorded change based on observed friction and a retest. No independent sessions have been reported. See USABILITY.md. Release paperwork and submission remain paused.
