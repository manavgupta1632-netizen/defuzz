# Delivery plan

See [CP00 audit](CP00-AUDIT.md) for verified dates, scope and filing conflict. Three registered roles — A frontend/lead, B extraction and scoring, C backend/deployment. D denotes shared work. A coordinates submission, B evaluation, C integration evidence. Original percentages are estimates only.

Round 2 priority order overrides numeric order. CP01 → CP02 local input safeguards → CP03 rules → CP04 → CP05 minimal optional persistence and CP06 client responses → CP10/11 Round 2 checks. Start the submission PDF in parallel. Reserve CP07–08 and a third unshipped improvement for Round 3 if selected. Repeat CP10/11 for the final. CP09 can be split by feature. CP12 is optional. Disclose any deferred promises.

## CP00 Validate the problem and event rules

D + team · pre-build

**Exit gate** — Compare proposal to official statement. Record gaps, available hours and confirmed start conditions. Do not claim interviews or event rules without evidence.

- [x] **CP00.1** `docs: verify event scope` — Record actual round dates, build restrictions, brand and prior asset permissions, video format, judging criteria and team roles. Flag unanswered questions.
- [ ] **CP00.2** `research: summarize discovery` — Optional team research target, not a prerequisite to building. Interview 5–8 freelancers, run a short survey and collect 15–20 permissioned anonymized or synthetic requests. Separate observed stories from examples. Publish only consented aggregates.
- [ ] **CP00.3** `docs: freeze round one proposal` — Map problem, evidence, workflow, three improvements, stack, data, oversight, originality, roles and expected impact to the rubric. Assign service owners.

## CP01 Create a deployable foundation

A + C · 10%

**Exit gate** — Fresh clone builds. Landing buttons reach their destinations. Verify keyboard focus and a narrow screen. Record deployment URL and CI run.

- [x] **CP01.1** `chore: scaffold application` — Follow CONTRIBUTING. Pin dependencies, add fake provider mode, environment validation and src/app, components, lib, data, tests and supabase/migrations boundaries.
- [x] **CP01.2** `ci: enforce application checks` — Add lint, type checking, Vitest, build and Playwright smoke test to CI. Fail on a broken route. Never supply live secrets to forks.
- [x] **CP01.3** `feat: establish book theme` — Add accessible tokens, landing page, sample entry, responsive workspace shell and empty dashboard. Deploy a preview with synthetic data.

## CP02 Protect input before transmission

B + A · 8% · F1 F12

**Exit gate** — Pass Q08 and Q10. Inspect network, persistence and logs with synthetic sentinels. Preview edits must match transmitted text exactly.

- [x] **CP02.1** `test: specify masking cases` — Cover all identifier classes, repeated and overlapping strings, spaced numbers, Unicode, false positives and original offsets.
- [x] **CP02.2** `feat: implement local masking` — Build deterministic placeholders, manual selection and local offset map. Keep mapping in browser memory. Explain loss on reload.
- [x] **CP02.3** `feat: add editable privacy preview` — Add paste limit, warnings, review and explicit submit. Reuse for later answers, change messages and notes. No automatic analytics capture.

## CP03 Extract and verify requirements

B + D · 12% · F2 F3 F4 F5

**Exit gate** — Pass Q01–Q07 and Q09. Review every false confirmation. A provider error must preserve input and never silently substitute a sample.

- [x] **CP03.1** `test: freeze gold examples` — Label expected points, statuses, evidence and omissions before running the model. Include adversarial cases.
- [x] **CP03.2** `feat: add structured extraction` — Implement deterministic extraction first, independent of network or keys. For optional model assistance add provider adapter, constrained prompt, schema, single invalid-output retry, timeout and user/global limits. Stub transport in tests.
- [x] **CP03.3** `feat: verify evidence and classify gaps` — Resolve offsets, handle ambiguity, negation, conflicts and vague terms. Derive missing decisions and ranked questions in code.

## CP04 Finish the standalone review flow

A + D · 10% · F1–F8

**Exit gate** — Pass Q16. From a fresh browser paste, mask, review, correct and copy without waiting for client links. Demo this milestone before adding dependencies.

- [x] **CP04.1** `feat: link review to evidence` — Show original and brief side by side, keyboard-accessible quote activation and mobile stacking. Show source message for each item.
- [x] **CP04.2** `feat: edit brief and checklist` — Preserve attribution, support manual status correction and Markdown download plus printable PDF output (Q28), unresolved placeholders, empty state and undo before save.
- [x] **CP04.3** `feat: rank edit and copy questions` — Show top five then expand, support clean independent copies of all outputs and clipboard failure fallback.

## CP05 Persist projects and version history

C + A · 8%

**Exit gate** — Pass Q12 and Q17. Reapply migrations on a clean database. Reload preserves masked evidence. Stale writes fail without overwriting data.

- [x] **CP05.1** `feat: migrate project schema` — Implement SPEC tables, constraints, indexes and owner policies. Test with two users and anonymous sessions.
- [x] **CP05.2** `feat: connect account and bookshelf` — Require explicit save consent (Q25), add guest flow, Google account linking, project list, open, save, resume and confirmed deletion. Avoid orphaning guest work.
- [x] **CP05.3** `feat: enforce snapshot lifecycle` — Implement transactional saves, revision conflicts, version history, link invalidation and immutable approved baselines.

## CP06 Collect and apply client answers

C + A + B · 8% · F9

**Exit gate** — Pass Q11 and Q18 on a second device. Verify vague answers, delayed delivery and duplicate submission. No private notes or unrelated questions appear.

- [x] **CP06.1** `feat: issue scoped question links` — Implement token lifecycle, frozen question set, copy once, revoke and safe error page.
- [x] **CP06.2** `feat: collect mobile answers` — Show minimal public view, typed answer or Not sure, preview masking and single submission with clear receipt.
- [x] **CP06.3** `feat: review answers on dashboard` — Poll every 10 seconds while active, pause on hidden tabs, show pending answers, verify quotes and compare old and new values, approve once, reject or ask again without overwriting manual edits (Q27).

## CP07 Lock client-approved versions

Implementation started early by request on an isolated branch. The checkboxes track code completion. Hosted Q19 passed on 1 Jan 2027.

C + A · 6% · F10

**Exit gate** — Pass Q19 including concurrent decisions. The approved snapshot must remain identical after every later edit.

- [x] **CP07.1** `feat: preview exact sign-off snapshot` — Create a separate link, display version, outstanding decisions, approval disclaimer and typed name or change note.
- [x] **CP07.2** `feat: transact approval decisions` — Check link type, revision and state atomically. Consume once, record decision, invalidate siblings and return changes to draft.
- [x] **CP07.3** `feat: show approval history` — Display timestamp, approved snapshot, remaining gaps and change requests. Create a new draft for future edits.

## CP08 Compare new work to approved scope

B + C + A · 8% · F11

**Exit gate** — Pass Q13–Q15 and Q20. Show original and revised versions after approval. Repeating an apply request cannot create duplicate drafts.

- [x] **CP08.1** `test: define comparison fixtures` — Include mixed edits, synonyms, unchanged wording, absent requirements and explicit removals.
- [x] **CP08.2** `feat: compare masked messages` — Compare only against selected approved version. Validate old item IDs and new quotes. Show all five categories and uncertainty.
- [x] **CP08.3** `feat: review changes and reapprove` — Accept or reject individually. Apply selected changes together to one new draft, preserve baseline and require fresh sign-off.

## CP09 Measure readiness and support Hinglish

D + B · 10% · F13 F14

**Exit gate** — Pass Q07 and Q21. Run end to end with fake provider and separately with synthetic live input. Record model and observed failures.

- [x] **CP09.1** `feat: explain readiness` — Implement weighted applicable decisions, overrides, progress count, open blockers and recalculation after edits and answers.
- [x] **CP09.2** `feat: support mixed-language requests` — Preserve Roman Hindi evidence, produce English brief and English or Hinglish questions. Test negation and uncertainty.
- [x] **CP09.3** `test: verify full demo journey` — Add synthetic sample with masked contact, mobile response, changed score, approval and later scope addition. Clearly label offline fixtures.

## CP10 Harden and validate the build

[Engineering results and remaining gates](CP10-CHECKS.md). Automated checks passed. External log review, independent sessions and rehearsal remain outstanding. Submission work is paused.

D + all · 15%

**Exit gate** — Record Q01–Q28 outcomes for shipped features, including skipped and deferred cases. Block release for leaked data, altered approvals or unsupported confirmed items. Document exclusions and rerun fixes.

- [ ] **CP10.1** `test: audit access and failure paths` — Exercise token expiry, rate limits, plain-text injection, cross-project access, provider failures, deletion, logs and recovery.
- [ ] **CP10.2** `fix: resolve usability findings` — Observe 3–5 people working unaided. Record anonymized friction, change the UI and retest. Check mobile, zoom, keyboard and focus.
- [ ] **CP10.3** `docs: publish evaluation and round two evidence` — Run full suite, record metrics and limitations, architecture, dependency list, team contributions and three future improvements for Round 2 and delivery evidence for Round 3.

## CP11 Rehearse and submit

D + all · 5%

**Exit gate** — A teammate reproduces the demo unaided. Verify actual submission separately for each applicable round. Deployment alone does not complete this gate.

- [ ] **CP11.1** `docs: assemble submission` — Use the round-specific checklist in CP00-AUDIT including the updated Round 2 PDF and filing clarification. Match actual organizer checklist, slides or report, technology, feedback, impact, fixes, limitations, disclosures, contribution format and video if required.
- [ ] **CP11.2** `chore: verify release candidate` — Check deployed URL and repository signed out, test on phone, rehearse sample fallback and live path. Record known-good revision and rollback.
- [ ] **CP11.3** `docs: record release evidence` — After team approval record submitted version, round, time and safe receipt reference. Keep private confirmations outside Git.

## CP12 Optional project graph

A · spare capacity only · F15

**Exit gate** — Pass Q24 and rerun core checks before release. If skipped, record deferred and remove empty navigation.

- [ ] **CP12.1** `feat: render project tree` — Add React Flow only if core gates through CP09 pass and hardening time is protected. Derive nodes from saved points without a model call.
- [ ] **CP12.2** `feat: make map accessible` — Collapse areas, show text statuses, dashed suggested edges, focus source on activation and provide equivalent list.
