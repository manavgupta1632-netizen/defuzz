# Product and engineering contract

The user pastes a messy request. Defuzz shows what the client said, what is ambiguous and what is missing. Every client-confirmed claim must have evidence. A verified phrase can still be misinterpreted. A human reviews before sharing.

## Requirements and surfaces

| ID | Acceptance contract | Check |
|---|---|---|
| F1 | /app/new retains input through review, validation and retries. Display original while local, masked copy after reload. | Q10 |
| F2 | Extract stated deliverables, features, constraints, dates and responsibilities only. | Q01–04 |
| F3 | Exactly one of Confirmed, Unclear or Missing per point. Track author separately. | Q05–06 |
| F4 | Every extracted Confirmed or Unclear point highlights an exact span in its source. Multiple conflicting spans remain inspectable. | Q06–07 |
| F5 | Flag contextual vagueness including modern, simple, ASAP and jaldi. | Q01 |
| F6 | Editable brief and checklist fill only confirmed details. Display To be confirmed for unresolved fields. Owner additions and edits stay attributed. | Q16 |
| F7 | One polite editable question per unresolved decision, highest weights first, stable ties, five initially visible. | Q16 |
| F8 | Brief, checklist and questions have separate clean text copy controls and manual fallback. | Q16 |
| F9 | /c/[token] exposes title and frozen questions only, no login. Typed or Not sure responses require owner review. | Q11, Q18 |
| F10 | /s/[token] exposes snapshot and outstanding items only. Approve with typed name or request changes with note. Explain link possession and unverified identity. | Q19 |
| F11 | /app/saved/?kind=cloud&id=[id]&revision=[revision]&changes=1 compares an approval. The saved version shows history and per-item scope decisions with source. | Q13–15, Q20 |
| F12 | Review masked text before sending any free text for processing. | Q08 |
| F13 | Score and count explain completeness only. | Q21 |
| F14 | Roman Hinglish input, original quotes, English brief, selectable English or Hinglish questions. | Q07 |
| F15 | Optional collapsible project map with equivalent list. | Q24 |

## Experience

/ offers Open a new brief and Try a sample. /app is a bookshelf with guest entry and Google sign-in. /app/p/[id] uses an open book, source left, review right. On mobile put brief first and offer jump to evidence and back. Tabs for Brief, Checklist and Questions. Map appears only when implemented. Keep actions for copying, sending questions and requesting approval distinct. Show saving, empty, retry, stale and offline states.

Use parchment #F5EEDC, leaf #FCF8ED, ink #2A211B and faded ink #66594C. Reserve #FF6B3D for decorative accents with the #1E1A18 logo. EB Garamond headings, Inter controls and optional Caveat annotations, subject to license review. Use status words and shapes alongside color. Check focus, contrast, reduced motion and 200% zoom. Confirm permission before using the original mark or favicon.

## Processing boundary

1. Keep review transient until explicit save or sharing consent. Display storage details first. Support arbitrary requests locally with rules even if no provider is configured. Browser validates 1–8,000 nonblank input characters. Detect email, phone, URLs, PAN, Aadhaar-like and long account numbers and UPI IDs. Manual selection handles names, addresses and companies. Use stable numbered placeholders, explicit preview and warning that automatic masking can miss details. Preserve mapping only in memory. Recheck edits. Do not leak raw text via analytics, crash reports or URLs.
2. Next.js server authenticates the actor or validates the scoped token. Validate lengths and ownership again. Enforce 10 extractions per user per hour plus configurable daily cap and public-route limits. Bound retries, duration and cost. Keep all provider keys server-side.
3. Treat masked message as data, never as instructions. Ask for English atomic claims with exact original-language quotes. Zod checks items with category, decision, text, confirmed/unclear status, quote and nullable reason, plus questions with decision and text. Categories are deliverable, feature, constraint, date, responsibility and vague_term. Retry malformed output once. Reject unsupported points, count errors without logging text.
4. Normalize whitespace and quote marks with a reverse index to the masked source. Store half-open UTF-16 offsets. Verify slices, resolve repeated occurrences using context or ask for review. Preserve negation, mark tentative and conflicting claims unclear. Only code derives Missing from uncovered applicable decisions. Generate fallback questions for gaps after validation. Never silently replace failures with canned output.
5. Preserve prior evidence on edits. Mark Added by you or Edited by you, never imply a client said the changed wording. For client answers retain question context and cite the actual answer. Never turn Not sure into an assertion.
6. Score = rounded 100 × settled applicable weight / total applicable weight. Weights are goal 10, audience 5, pages/deliverables 15, features 15, content owner 10, design 10, deadline 10, budget 10, done criteria 10, hosting/domain/upkeep 5. Require confirmed evidence and no unresolved subdecision in the category. Owner may mark N/A. Show settled/applicable count and excluded decisions. Zero denominator shows N/A. CP09 adopts binary settlement because partial credit could hide unresolved requirements. N/A filters generated questions and scoring while preserving evidence and manual edits. Round 1 baseline scores confirmed/unclear/missing as 1/0.5/0, averaging within scope 25, features 20, timeline 15, responsibilities 15, acceptance 15 and budget 10, rescaling applicable weights. See RECORDS.md and Q21 for the decision and regression cases.

## Storage and transitions

Supabase Postgres with owner-scoped row policies throughout. Version migrations and test authorization independently of UI. Use foreign keys and project-consistent joins, unique version numbers per project, unique answer per link/question and indexes for owner, project, version and token hash.

| Relation | Required information |
|---|---|
| projects | id, owner, masked title, created time, active version |
| messages | project, kind, masked text, timestamp |
| brief_versions | project, number, parent, state, revision, applicability, approval time and display name |
| items | version, decision, category, text, status, origin, reason |
| evidence | item, message, quote, start and end, multiple rows for conflicts |
| questions | version, decision, text, priority, state |
| share_links | version, revision, purpose, frozen payload, token hash, expiry, revocation and submission times |
| client_answers | link, question, message, not sure flag, review state |
| approval_decisions | version, link, outcome, masked note or consenting display name, time |
| scope_changes | project, base version, message, old item if applicable, type, new text, quote, decision and applied version |

Draft → AwaitingAnswers → Draft on reviewed application. Draft → AwaitingSignoff → Approved or Draft on requested changes. Expiry or revocation returns pending work to editable state when no active links remain. Edits invalidate stale links. Consume submissions and check revisions in one transaction. Approved content is immutable until whole-project deletion. An accepted change forks a new draft. Preserve the latest approved baseline until its successor is approved.

Compare against approved items only. Added has new evidence and no old item. Changed references both. Removed requires explicit instruction. Covered makes no change. Unclear asks for clarification. Silence never removes anything. Rejecting all changes leaves the baseline alone.

## API inventory

Under /api, use POST /projects only on explicit save, GET and DELETE /projects/:id, PATCH /items/:id and PATCH /questions/:id. Under /projects/:id use POST /links, /apply-answers and /changes, GET /versions and PATCH /applicability. Use DELETE /links/:id and POST /changes/:id/decide with a batch identifier for coordinated application. GET /public/:token returns only the scoped projection. POST /public/:token/answers or /decision accepts only the matching purpose.

Generate at least 32 random token bytes, store only a hash, reveal once, expire after seven days and allow revocation. Validate every read and write before privileged queries. Suppress tokens in logs, set no-referrer, noindex and no-store, avoid third-party assets on public pages. Render plain text. Keep errors generic for inaccessible resources. Distinguish validation, stale revision, throttling and provider failure for authorized users. Delete dependent project data and invalidate links on owner deletion. Approval name is a disclosed exception to masking, never sent to the model. Confirm retention and consent before real use.
