# Decisions, evidence and disclosures

Planning baseline adapted from Defuzz Master Plan dated 31 December 2026. The original and SVG are kept outside the public tree. This plan interprets that document. Verify the organizer's actual rules independently.

## Open decisions for CP00

See [verified dates, team scope, submission requirements and open conflict](CP00-AUDIT.md). Keep any organizer clarification private and record its operational outcome here.
- [ ] Three roles identified in proposal. Confirm GitHub handles, availability, service owners and spending limits. Invite only named collaborators with approval.
- [ ] Confirm website-first scope, acceptance of unresolved sign-off items and treatment of typed names. Verify retention, provider data use and deletion before using real data.
- [ ] Verify brand availability and rights to fonts and logo. No project license selected yet.
- [ ] Recheck current tool versions, pricing, provider quotas and hosting terms before provisioning. Record exact model and fallback.

## Baseline decisions

Keep all F1–F14 in the target, F15 optional. Prioritize the client loop, scope comparison and privacy preview. Mask before any extraction. Reconcile scoring with Round 1 before CP09. Separate evidence rows support conflicts. Bind links to revisions to avoid accidental stale approval. Prefer polling over sockets for the first version.

Proposals only — partial score credit and a generated client reply. Revisit after usability tests. Roadmap — Telegram, WhatsApp, Devanagari and other languages, files and voice, PDF, team accounts and identity verification. None are release gates.

Record each change with date, decision maker, rationale, affected F and Q IDs, migration impact and superseded decision. Update SPEC and PLAN together.

## Discovery script

Ask about the last unclear request, assumptions, resulting work, current clarification process, scope changes and concerns about AI. Ask permission separately for quoting. Survey frequency, time spent, current tools and willingness to try a link. Keep raw notes private. Summarize role group, recurring problem, consequence, sample size and limitations. Never fabricate evidence.

## Submission ledger

| Round | Evidence needed | Status |
|---|---|---|
| Plan | Problem and evidence, users, solution, workflow, technical plan, originality, feasibility, impact | Selected for Round 2 |
| Build | Deployed link, repo, architecture, integrations, feedback, updated PDF, plan changes, three future improvements, individual contributions | Pending |
| Finish | Final links, report or slides, evaluation, fixes, privacy, accessibility, limitations, roadmap, required participant details | Pending |

Keep a private record of deadline, submitted revision, submitter, time and receipt per round. Confirm each round's actual requirements before submission.

## Disclosure ledger

- Source document attributes initial planning and logo concept to Claude. Asset use pending confirmation.
- Codex assisted with checkpoint planning, documentation and repository setup.
- Before release record actual model versions, coding tools, templates, services, packages, font licenses, team contributions and usage of generated material. Keep credentials and personal details private.

- CP01 uses Next.js static export, locally bundled Inter and EB Garamond, Lucide and a deterministic English rule subset. Codex assisted with application code, tests and CI. Local synthetic sample replaces any model stub. Native navigation avoids intermittent blank static transitions. No server, persistent storage or third-party inference yet.

- CP02 — local privacy preview shipped in Round 2. Do not promise it again as a future improvement. Proposed alternative is bilingual clarification with preserved source quotes, subject to actual Round 2 scope. Codex assisted with masking rules, UI and tests. Automatic matching is heuristic. Only the approved copy goes into local extraction. The mapping remains in component memory. Repeat privacy checks before enabling remote processing or saving.

- CP03 — structured deterministic extraction is the only active path. It operates on the approved preview. Optional adapter tests use a simulated transport, a constrained prompt, Zod 4.6.7, at most one invalid-output retry, abort timeout, per-user hourly and global daily call budgets. No remote provider is enabled. Model suggestions always require review. Before activation wire a server-only transport, authentication, explicit disclosure, shared atomic metering and a visible error/retry control. Repeat provider and privacy checks against that implementation. Codex assisted with the rules, examples and tests.
- Q07 requires selectable question language, so a limited bilingual question set shipped early. Preserve separate edits for each language. CP09 still needs broader Hinglish evaluation. Do not count the shipped language toggle or privacy preview as new Round 3 work.

- CP04 — Codex assisted with evidence navigation, corrections, draft history, clipboard fallback, Markdown and print styling. Only visible question groups in the selected language are copied or exported. Reveal controls never populate the export. Owner text entered after the privacy preview is not automatically masked. Review it before sharing. Drafts and undo history live in the tab until leaving or reloading.
31 Dec 2026 — CP05 keeps static export. Explicit browser saves use IndexedDB and remain accessible to the same browser profile. Optional Supabase saves use owner-scoped reads and transactional RPCs. Google links to the existing guest identity. No automatic upload of browser drafts.

CP06 — The static deployment uses /c/#<secret> and Supabase RPCs for question sharing. A fragment keeps the secret out of the initial HTTP request. The client clears the fragment after opening and sends it in a POST body. Refresh requires reopening the original link. The database stores the hash and frozen questions. Anyone with the link may answer once. Revoke it or save a new revision to invalidate it. The owner reviews the entire batch. Rejection leaves the draft intact. Approving creates a new revision. Freeform or multiply matched questions are evidence only. Manually edited outputs stay intact. This flow uses local masking and heuristics. Each valid link allows 60 opens per minute. Issuance is capped at 30 links per project per hour. Unknown links do not create tracking rows.
- CP10 — 09c5f23 adds retry for an interrupted client read and requires a new preview after editing. See [Round 2 validation](ROUND2-VALIDATION.md) for scope, remaining checks and proposed improvements. No independent usability sessions reported.

CP07 — The user requested implementation before the original Round 3 window. Preserve commit dates. The approval view shows saved title, version, edited brief, checklist and pending decision labels. Raw requests, draft questions and edit history stay private. Anyone holding the link may respond once. A typed name records the stated identity only. Change requests reopen the draft. A new save invalidates active links and retains the approved parent.

CP07 shipped 1 Jan 2027. A typed name records a decision without verifying identity. Later edits fork a draft and preserve the approved snapshot.

CP08 uses the static saved page with a changes query flag and an explicit revision. Only an approved cloud version can open comparison. Older approvals are read-only to avoid overwriting newer work. Compare the exact edited sign-off fields, identify lines by field and zero-based index within that approval and retain UTF-16 quote offsets in the masked message. Recompute before application. Ambiguous and covered rows never apply automatically.

Store decisions on the resulting private version snapshot using the existing owner-scoped save transaction. Project ID plus expected revision serializes concurrent writes. A replay conflicts and the owner can reopen history. No new migration. Rejection-only sessions stay in memory. The revised text uses output edits so original extraction evidence and outstanding decisions remain unchanged.

CP09 uses the ten weighted groups and binary settlement in Q21. Round 1 partial credit could reward unresolved choices such as payments without a method. Award credit only after every required decision in a group has confirmed evidence. Exclude N/A groups from both totals and generated questions, retain evidence and manual wording. This measures structured completeness only.
