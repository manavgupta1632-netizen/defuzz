# Defuzz
**Fuzzy in, clear out.** A BriefReady project for freelancers and small teams.

Turn a client message into a brief with source quotes, ask about open decisions, record agreement on a specific version and review subsequent changes.

[**Open the live preview**](https://defuzz-blue.vercel.app) · [Try a sample](https://defuzz-blue.vercel.app/app/sample/) Try a synthetic request, choose **Check privacy**, edit the masked copy and select any additional names or addresses to mask. Choose **Review request** after checking the copy. If new identifiers are detected, confirm the revised preview again. Inspect matched phrases and edit or copy the three outputs. Local rules cover common English website requests and selected Roman Hindi phrases. Conflicts stay open, exclusions stay off the checklist and clarification questions are available in English or Hinglish. They can miss details or misread intent. Use synthetic text and check every match. Choose Save brief to keep the reviewed copy and edits in this browser profile. My briefs opens history and deletion. On the hosted app, choose Supabase cloud to save as a guest. Link Google before clearing browser data to retain guest access across devices. Browser copies stay on the device. No hosted model is called. For a cloud brief, open History & questions, expand Send questions and choose up to ten questions. Copy the one-time link before leaving. Anyone with the link can reply within seven days. Return to the saved brief to review, reject or ask again. Use synthetic content during testing.

## Check readiness

From **Open a new brief**, choose **Try Hinglish sample** for a synthetic example. Check the masked phone number, then review the source for “5 pages”. Expand **Brief readiness** to see each open decision and its weight. Page names and payment method still need answers. Use N/A only when a category genuinely does not apply.

The percentage tracks structured decisions. Edit a point or accept a client reply to update it. Free-form output edits and follow-up wording do not change structured evidence. The score cannot verify correctness or take the place of approval. Local rules recognize selected Roman Hindi phrases, so check translations and negations against the original quotes.

## Review a follow-up

Open an approved cloud version in My briefs and choose **Compare a follow-up**. Check privacy, then compare the masked copy against that version’s brief and checklist. Try “Eight instead of five, remove payments, add booking, maybe a blog” with an approved five-page site that includes payments.

Accept or reject each proposal. Check the preview, create one draft and send a fresh approval link. The owner sees the masked message and decisions in that version’s history. The client receives only the sign-off sheet. Typed names are unverified. Historical approvals support read-only comparisons.

The comparison uses local English rules for page totals and a small set of website features. Check the wording and open questions yourself. Ambiguous items need clarification. Original evidence and questions remain available separately from the revised text.

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. No keys or accounts are required. Leave NEXT_PUBLIC_BASE_PATH unset for local use.

Check with `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, then `npm run test:e2e`. Local smoke tests use installed Chrome. CI installs Playwright Chromium. The production build emits static files under out/. See [optional cloud setup](supabase/migrations/README.md).

## Start here
1. Read the [current handoff](docs/STATUS.md) and open the first incomplete checkpoint.
2. Follow the [commit plan](docs/PLAN.md). Each checkpoint has an owner, deliverables and a test before advancing.
3. Use the [product and engineering contract](docs/SPEC.md) and [acceptance suite](docs/QA.md) to review the change.
4. Follow [contribution and setup instructions](CONTRIBUTING.md). Record results in the same PR.

[GitHub checkpoints](https://github.com/manavgupta1632-netizen/defuzz/issues) · [Decision and disclosure log](docs/RECORDS.md)

Public repository. Use synthetic examples only. Never post client messages, raw interviews, share links, credentials or private screenshots in issues, logs or commits.

## Review and export

Select a point to jump to its original wording in the reviewed copy. Press Escape to return. Edit a status or fill a gap to update generated sections. Manually edited sections stay intact until you choose **Use generated version**. Expand the remaining questions before exporting if you want the full list. Use **Markdown** for a download or **Print / PDF** to save via the browser. Check new edits for private details. Leaving the editor clears this draft.
For static Vercel deployment, build with the public Supabase settings and use `npx vercel deploy out --prod --yes --project defuzz --local-config out/vercel.json`. Check /c/ response headers after deployment.
