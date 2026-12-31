# Team workflow

Use main as the integration branch. Pull with `git pull --ff-only`, then create a branch such as `git switch -c cp02/browser-masking`. Reference the checkpoint issue in your PR. Keep each planned commit independently reviewable. Each person uses their own Git identity. Prefer a second reviewer for data access, AI and approval changes.

Run the checks available at that point, inspect `git diff --cached`, push your branch and fill out the PR template. For a passing checkpoint record the tested SHA or PR, date, reviewer, results and next action in STATUS. Merge, verify main, then close the issue. If a regression appears, reopen the issue, add a failing case and fix or revert the offending change. Preserve approved data on rollback.

## Local setup by stage
- Today only Git and a Markdown viewer are needed. GitHub CLI is optional. Keep raw research outside the repository.
- CP01 uses Node 24 and npm as the starting environment. Scaffold Next.js 16 with TypeScript, App Router, Tailwind, ESLint and src/ in a clean temporary directory. Merge scaffold files selectively to preserve this README, .gitignore, docs and .github. Commit package-lock.json. Document the actual versions. Subsequent clones use `npm ci`.
- Add scripts for dev, lint, typecheck, test, test:e2e and build. Once present run `npm run dev` locally, then lint, typecheck, unit tests, production build and Playwright against a clean synthetic database. Install Playwright Chromium with `npx playwright install chromium`. CI must use a fake provider for untrusted PRs.
- CP02–05 add Zod, @google/genai, @supabase/supabase-js and @supabase/ssr as needed. Use `Copy-Item .env.example .env.local` only on first setup if the target does not exist. Fill secrets locally. Only NEXT_PUBLIC values may enter client bundles. Keep service credentials server-only. Never commit populated files.
- For integration, assign a team owner for each service. Create a dedicated Supabase project, apply versioned migrations, configure anonymous and Google sign-in and exact callback URLs. Set a capped Gemini key and tested model. Configure Vercel environment variables separately for preview and production. Use APP_URL for generated links. Verify provider terms, quotas and event eligibility before use. Avoid live data during the hackathon.
- Deploy only from a reviewed revision. Check auth redirects, public links, deletion and provider failure on the target origin. For a failed deployment restore the last verified build and use a reviewed forward migration if needed. Never reset a shared database.
