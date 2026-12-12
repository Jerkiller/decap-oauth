---
name: update-npm
description: Update this project's npm dependencies to their latest versions, run security and Cloudflare Worker checks, then commit the changes on a new branch and open a PR to main.
---

# Update npm dependencies

Use this skill to update every dependency declared in `package.json`, validate the Cloudflare Worker, and open a pull request against `main`.

## 1. Check prerequisites and create a branch

- Confirm this is the expected repository and inspect `package.json`, `package-lock.json`, `wrangler.jsonc`, and available npm scripts.
- Confirm `git status --short` is empty before changing branches or files. If there are uncommitted changes, stop and ask the user to commit or stash them; never include pre-existing work in this update.
- Confirm the `origin` remote exists and `gh auth status` succeeds. If either check fails, explain the blocker and stop.
- Fetch `origin`, switch to `main`, and fast-forward it from `origin/main`. If that cannot be done without a merge or conflict, stop rather than resetting or overwriting local commits.
- Create a new branch from the updated `main`, named `chore/update-npm-YYYYMMDD`. If that name already exists, choose an unused suffix; do not reuse or overwrite an existing branch.

## 2. Update dependencies and audit

- Update all dependencies in `dependencies` and `devDependencies` to the latest published versions, including major versions. Use `npx --yes npm-check-updates --upgrade` to update the manifest, then run `npm install` to refresh `package-lock.json`.
- Respect the runtime requirements in `package.json` and this environment. This project has no explicit `engines` field. If the latest packages require a newer Node.js runtime or conflict with the project's Cloudflare/Vitest compatibility, explain the incompatibility and stop for guidance rather than silently weakening constraints.
- Preserve the compatibility relationship between `@cloudflare/vitest-pool-workers`, `vitest`, `wrangler`, and their transitive peer dependencies. If npm reports peer conflicts, resolve them explicitly rather than bypassing checks.
- Run `npm audit`. Apply available non-breaking remediation with `npm audit fix`, then rerun `npm install` if needed and run `npm audit` again.
- Never use `npm audit fix --force` or bypass peer-dependency checks. If a vulnerability needs a breaking change or cannot be fixed safely, document the affected package and recommended next step; do not claim the audit is clean.
- Resolve compatibility issues caused by the upgrades with the smallest necessary code/config changes. Do not make unrelated changes.

## 3. Validate the Worker

- Run `npm test -- --run` for the Cloudflare Workers Vitest suite.
- Run `npx tsc --noEmit` for the source type check. Run `npx tsc --noEmit -p test/tsconfig.json` too if the test project defines that separate configuration.
- If `package.json` gains or changes a build, type-check, or lint script, use the repository script rather than assuming it is unnecessary.
- Start the local Worker with `npm run dev -- --host 127.0.0.1 --port 8787`. Confirm it starts successfully.
- Verify the Worker responses with HTTP requests: `/` must return the running-message response, `/api/auth` must redirect to GitHub, `/api/callback` must return `400` when `code` is missing, and an unknown route must return `404`. If local secrets are unavailable, do not attempt a real OAuth callback exchange.
- For route verification, use `curl` or an equivalent HTTP client and do not require a production deployment.
- Stop the preview process you started after checking the routes. Do not terminate unrelated processes.
- If type checking, tests, local serving, or route checks fail, investigate and fix issues caused by the dependency updates. Do not create a PR with unresolved failures; report any confirmed pre-existing failure separately.

## 4. Review, commit, and open a PR

- Review `git diff` and `git status`. Ensure the changes are limited to dependency updates, the lockfile, `wrangler.jsonc`/generated Worker configuration when required by upgraded bindings or Wrangler, and directly necessary compatibility fixes. Do not stage unrelated or generated files.
- Run `npm run cf-typegen` after changing any Wrangler bindings or configuration that affects generated types.
- Stage all task-related changes and commit them on the new branch with a concise message such as `chore: update npm dependencies`.
- Push the branch to `origin` and create a PR with `gh pr create --base main`. Do not merge the PR.
- Include a concise summary of the dependency updates, test/type-check/local-route results, and audit findings in the PR description. Clearly list any vulnerabilities that remain.
- Report the branch name, commit, PR URL, checks run, and any remaining audit findings to the user.
