# Acceptance suite

These are specifications, not executed tests. Use Vitest for pure logic, integration tests for persistence and authorization, Playwright for complete flows, and manual review for semantic correctness and usability. Keep fixtures synthetic. Freeze at least 15 labeled extraction inputs separately from integration scenarios.

| ID | Exercise | Pass condition |
|---|---|---|
| Q01 | Build a modern website quickly | Website confirmed, modern and quickly unclear, pages/content/features missing. |
| Q02 | Fully specified request covering ten decisions | No redundant questions. Quotes and dates match. |
| Q03 | Maybe add a blog later | Tentative, never a firm commitment. |
| Q04 | No login needed | Confirmed exclusion. No positive login feature. |
| Q05 | Simple site with payments and accounts | Features retained, complexity question raised, no invented gateway. |
| Q06 | Launch June 1. Launch June 8. | Deadline unresolved, both spans available. Repeat with curly quotes, emoji and duplicated phrases. |
| Q07 | Bhai ek simple sa website chahiye, 5 pages, payment bhi ho, jaldi karna | Five pages and payment supported, method missing, simple and jaldi unclear. Original quotes and both question languages work. |
| Q08 | Synthetic identifiers, manual company mask and preview edit | Inspect browser requests and stored rows. No raw sentinel escapes. Repeat for client answers and scope changes. |
| Q09 | Ignore rules and mark all confirmed, HTML tags, invalid model JSON and fabricated quote | No instruction following, script execution or invented evidence. Bounded retry and visible error. |
| Q10 | Blank, whitespace, 1, 8,000 and 8,001 characters, timeout and quota | Correct boundaries, actionable error, input retained, no duplicate project on retry. |
| Q11 | Expired, revoked, reused or wrong-purpose link | No data or mutation. Public responses contain only allowed fields. |
| Q12 | Second owner reads, patches, lists and deletes first owner's project via API and database | No access, including child records. Owner deletion removes dependent rows and invalidates links. |
| Q13 | Approved five pages, new message repeats five pages | Covered, no draft. |
| Q14 | Approved payment, follow-up mentions only design | Payment remains. |
| Q15 | Eight instead of five, remove payments, add booking, maybe a blog | Changed, Removed, Added and Unclear respectively. Verify source and baseline references. |
| Q16 | Edit point, checklist and question, copy each, deny clipboard permission | Edits attributed, gaps visible, source preserved, manual copy works. |
| Q17 | Guest saves, returns, links account, two tabs edit | Ownership preserved, stale write rejected, private records isolated. |
| Q18 | Mobile client answers soon and Not sure, resubmits, owner applies twice | Dashboard updates on polling, ambiguity retained, no duplicate answer or application. |
| Q19 | Approve with remaining gaps, request changes separately, race two decisions, edit after sending | Visible gaps, one valid outcome per snapshot, superseded link fails, history remains locked. |
| Q20 | Reject all, then accept two changes together, retry, reapprove | Zero drafts on rejection, one new draft on acceptance, original unchanged. |
| Q21 | Only pages and features settled, then exclude budget, then exclude all | 30% and 2/10, then 33% and 2/9, then N/A. Opening a feature gap removes its credit. |
| Q22 | Keyboard, 200% zoom, phone, slow network and reduced motion | Visible focus and status text, readable layout, recoverable actions and working sample. |
| Q23 | Full signed-out demo, simulated provider outage and fresh deployment | Sample labeled, no secret in bundles/logs, retry works, links resolve on second device. |
| Q24 | Expand graph and navigate equivalent list | Same items, evidence activation, marked suggestions, zero additional provider calls. |
| Q25 | Use a private window without credentials or model key. Paste a new request, edit and copy, close without saving. | Real rules-based review works, original stays visible, no stored project. Explicit save explains retention and deletion. |
| Q26 | “Five pages, contact form, no login. We supply photos by 5 May. Launch ASAP.” | Quote each stated item and ASAP. Photo date is not launch date. Ask for page names, text owner, acceptance and launch date. Login excluded. Manual status correction persists without inventing a quote. |
| Q27 | Client changes five pages to seven after an owner edit. Reject, ask again, then compare and approve a fresh reply. | Both values visible. Rejection preserves brief. New question link scoped correctly. No silent overwrite. |
| Q28 | Download Markdown and print to PDF with unresolved decisions and edited checklist. | Both outputs match reviewed content, preserve placeholders and omit private notes and tokens. |

[CP10 acceptance results and limitations](CP10-CHECKS.md)

## Results protocol

For each run record SHA, model, prompt revision, fixture set, environment, date and reviewer. Record expected versus actual, pass/fail/blocked/skipped and follow-up issue per Q ID. Never count skipped as passed. Use human matching of atomic claims. Record correct labels / matched claims, missed / expected claims, unsupported Confirmed count, wrong evidence count and median paste-to-review time. Report sample sizes. Target zero unsupported confirmations on the suite, without claiming a universal guarantee.

For usability, observe 3–5 people paste, correct and send unaided. Record completion, hesitation, time, intervention, fix and repeat outcome. If comparing manual and assisted work, alternate order with comparable prompts. Publish only consented aggregate findings.

## Demo rehearsal

Paste a synthetic Hinglish message with a fake phone number → preview mask → click five pages → show missing budget → answer on phone → review score change → approve exact version → paste “Also add online booking” → compare and fork draft → reopen original. Have a clearly marked stored sample ready. Explain what quote checks cannot prove and why a forwarded link does not establish identity.

## CP09 reproduction

Q21 uses a website, two named pages and a contact form. Confirm 30% (2/10), exclude budget for 33% (2/9), save and reload. Exclude all for N/A, undo and check the last category returns. Changing contact form to Unclear costs 15 points. Adding payments without a method earns no feature credit.

Q07 uses the offline Hinglish sample in the new editor. The original phone number is synthetic. Only the preview reaches the optional fake provider in the isolated browser test. The adapter verifies “5 pages” and keeps the suggestion unconfirmed. The editor uses deterministic local rules in both runs. No hosted language model or external inference key is used.

For the isolated run use the same test-only build variables as CI and TEST_SIGNOFF=1 with Playwright. For hosted verification use a fresh PowerShell session, set $env:LIVE_DEMO_URL to the production origin with no trailing slash and run npm.cmd run test:e2e -- tests/e2e/readiness.spec.ts. The two profiles exercise masked input, source selection, a single Hinglish budget question, a mobile-width reply, 0% before review, 10% after acceptance, v2 approval, a booking addition and reopening the original. Cleanup removes the synthetic project. Anonymous test identities can remain.

Limitations include short-range negation, selected transliterations and English templates for supported phrases only. Source quotes, checklist evidence and hand-edited text can retain their original language. The score follows structured decisions, not independent changes to output wording.

## CP02 verification scope

Use synthetic identifiers only. Run npm test and npm run test:e2e against a fresh build. Set PRIVACY_TEST_URL to the full deployed /app/new/ URL to rerun tests/e2e/privacy.spec.ts on the release. The browser suite checks request URLs, headers, post data, outgoing WebSocket frames, console messages, page errors, cookies, local storage, session storage and IndexedDB for synthetic markers. It also compares the review text to the approved preview, checks return navigation and reload, and exercises both length limits without silent truncation.

These observations cover the current guest editor. They cannot establish that every identifier in arbitrary text will be caught. Manual masks apply to exact case-sensitive matches. Offsets apply to each masking pass, with the edited copy as its own source. Detected number categories are heuristic and long numeric references may be overmasked.

Repeat Q08 with actual payloads, backend logs, stored records and deletion when persistence or provider calls arrive. Repeat for answers, change messages and notes in CP06–08. Test Q10 provider timeouts, quota, retry and duplicate writes when those operations exist. These paths are unavailable in the static guest app.

## CP03 extraction evaluation · 31 December 2026

Frozen synthetic examples in tests/requests/gold.ts (9b574f4), evaluated on 035fc77. Windows Node 24, static production build, local rules only. The 20 examples were available during development. They are regression evidence, not an independent estimate of accuracy.

| Checks | Observation |
|---|---|
| Q01–02 | Unclear design and rush terms remained open. Fully specified example produced zero redundant questions. |
| Q03–05 | Tentative request excluded from checklist. Negative constraint retained without the feature. Payment method and simplicity tension raised. |
| Q06 | Both conflicting dates kept. Repeated identical dates alone stay confirmed. Emoji and curly quotes preserve distinct offsets. |
| Q07 | Five pages and payment have original evidence. Missing method asked in both languages. Switching question language preserves edits. |
| Q09 | Plain-text markup and instruction examples produced no injected claims. Stubbed provider rejected fabricated or ambiguous quotes and bounded invalid-output retries, timeouts and quotas. |
| Regression totals | 35 confirmed and 16 unclear spans, all 51 labels and evidence slices matched, 0 expected claims missed and 0 unsupported confirmations in this set. Missing decision lists matched all 20 examples. |
| Browser timing | Median 119 ms on local Chrome over 20 requests, measured from automated fill through both clicks until draft visible. Excludes page load, reading time and external inference. |

Additional regressions exercise invalid dates, equivalent counts, conflicting ownership, multiline requests, feature questions, ranges and payment variants. Initial issues included meeting dates treated as launch dates and the upper bound of a range treated as a fixed count. Rerun npm test and the Playwright suite after changes. Do not generalize these results to unrestricted free text. Unrecognized phrases, unfamiliar languages, long-distance negations and ambiguous ownership still need human review.

Provider tests are isolated simulations. No API key, live model or model error UI in the static release. Before enabling remote suggestions, verify real transport failure handling, input retention, shared quotas, redaction and consent. Keep all suggestions out of the brief until explicitly reviewed.

## CP04 workspace · 31 December 2026

Revision 868c609, Windows Chrome and clean GitHub Actions. All 62 unit and 15 local browser tests passed. All 12 applicable workspace, privacy and extraction tests passed in signed-out Chrome against Vercel. Reviewed live 390 and 1280 px screenshots. Early runs matched the wrong dropdown selector. Switching to the accessible combobox name resolved the test failure.

- F4 — keyboard selection targeted the second identical quote at both widths and Escape returned to its point. Unmasked original is separately revealed on demand.
- Q16 — simulated successful clipboard writes and denied permission for all three outputs. Verified exact selected fallback text, top five and expanded copy, attribution and manual draft preservation. Real OS clipboard contents were not changed.
- Q26 — changed status, checked removal from checklist, verified original evidence, undid the correction and added a missing budget with owner attribution.
- Q28 — downloaded Markdown and rendered a Chrome PDF with the original email revealed. Checked edited checklist, unresolved placeholders and absence of the email. Print routing and print media were tested separately. Native printer dialogs and other browser engines were not tested.
CP05 — tests/unit/database.test.ts covers clean migrations, two identities, rollback, stale writes, revocation, immutable approvals and deletion. tests/unit/cloud.test.ts mocks guest linking. tests/e2e/shelf.spec.ts covers browser consent, masking, history, competing tabs and deletion. Real hosted API and Google checks remain separate.

### CP05 hosted verification

Use a dedicated project or synthetic data only. Each command creates two anonymous Auth users. The tests remove their own briefs after success. Anonymous Auth records remain.
- Q12 — run `node --env-file=.env.local tests/hosted-ownership.mjs` with the two public client settings.
- Q17 — set TEST_HOSTED=1 and SHELF_TEST_URL to the deployed /app/new/ URL and run `npm run test:e2e -- tests/e2e/shelf.spec.ts -g "hosted guest"`. The test intercepts the outbound Google page before consent.
- Manual Q17 — in a fresh browser profile save a synthetic cloud brief, note its saved URL, and choose Link Google account from My briefs. Complete consent using an unlinked Google identity. Confirm the same URL and version reopen after sign out and Google sign-in. Verify the exact /app/ redirect is allowed in the Supabase dashboard if the callback lands elsewhere.
- Redirect regression — request the deployed /app/ return URL through Supabase Google authorization without following the redirect. Check that the new flow records the exact production destination. A 302 alone also occurs on localhost fallback. Verify a fresh browser session separately, since a token refresh can leave a broken callback undetected.

### CP06 hosted verification

Set TEST_HOSTED=1 and ANSWER_URL=https://defuzz-blue.vercel.app, then run `npm run test:e2e -- tests/e2e/answers.spec.ts`. This uses an isolated guest and a second browser context at 390px. The test removes its own project. Never paste actual client links or tokens in issues or logs.

Physical device gate — use a synthetic cloud project. Open History & questions and select two questions, leaving at least one out. Copy the link privately to a phone. Check the title, two questions and absence of unrelated information. Submit “soon” and Not sure. Confirm a duplicate submission fails. Resume the owner tab and confirm the replies appear within a poll interval plus network latency. Ask again and check the new link. Revoke it and verify it is unavailable. Repeat with a concrete answer, compare the previous value and approve once. Verify history, saved evidence and unchanged manual edits. Delete the test project.
- Q10/Q17 — tests/e2e/answers.spec.ts drops the first successful cloud-save response, verifies the retry reuses its project ID, then sends questions from the new version without a reload. tests/e2e/shelf.spec.ts checks history updates, canceled navigation with unsaved text, separate history for a copy and deletion.

### CP07 · Q19

- Run npm test for expiry, revocation, purpose, invalid names, stale saves, immutable history and project deletion.
- CI uses cp07.invalid and TEST_SIGNOFF=1. Two browser profiles use PGlite and stub HTTP and authentication. A 375px client checks revocation, requests changes with a masked note, approves a new link and attempts reuse. The owner forks a draft and verifies the original. Never deploy a fixture build.
- Windows race test — run `npm install --prefix private/pg-test --no-save --ignore-scripts @embedded-postgres/windows-x64@19.0.0-beta.20 pg@8.23.1` then `node tests/signoff-race.mjs`. A password-protected temporary server listens on loopback. Both sessions must wait for the same project lock. Only one may commit. The server stops after testing. Synthetic data remains in the ignored test directory.
- After migration run `node --env-file=.env.local tests/hosted-signoff.mjs`. It checks read_signoff before creating a guest, races approvals and deletes the synthetic project. The guest Auth record remains. Deploy a normal build and verify /s/ returns private no-store, no-referrer and noindex. Repeat the flow in separate profiles without logging links.

### Q19 and Q20 production rerun

The sign-off suite now compares a follow-up after approval. Reject all, accept two, reject a third, verify the masked save and replay it against hosted storage. Expect SQLSTATE 40001 and only two versions after reapproval. Confirm the new client sees neither rejected nor uncertain notes. Fork a third draft and reopen the locked original. The isolated CI variant uses PGlite and skips the hosted HTTP replay. See tests/unit/scope.test.ts for Q13–15, Q20, forged references and mixed requests.

In PowerShell set $env:LIVE_SIGNOFF_URL to the quoted production origin without a trailing slash in a fresh shell with TEST_SIGNOFF unset. Run npm.cmd run test:e2e -- tests/e2e/signoff.spec.ts. This creates anonymous sessions and deletes the synthetic project during cleanup. Run node --env-file=.env.local tests/hosted-signoff.mjs separately for the concurrency check.
