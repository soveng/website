# Contributing

See the [Node requirements](README.md#run-locally) and [source guide](STYLE.md).
If you already have write access, use the [maintainer path](#maintainer-path).
Otherwise, fork the repository and follow the steps below.

## 1. Fork the repository

Sign in to GitHub, open [`soveng/website`](https://github.com/soveng/website), click
**Fork**, then click **Create fork**.

## 2. Clone your fork

Replace `YOUR-USERNAME` with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/website.git
cd website
npm ci
```

## 3. Add the upstream repository

Run this once per clone.

```sh
git remote add upstream https://github.com/soveng/website.git
git remote -v
```

`origin` should point to your fork. `upstream` should point to `soveng/website`.

## 4. Pull the latest changes

Start with a clean working tree.

```sh
git switch master
git pull --ff-only upstream master
git push origin master
```

This downloads upstream changes and updates your fork.

## 5. Create a branch

Choose a short name describing the problem.

```sh
git switch -c short-problem-name
```

Make your changes on this branch. Keep each pull request focused on one problem.

## 6. Test and commit

Run `npm run dev` to inspect the site. JSON and Markdown changes anywhere in
`content/` restart Vite automatically, including file additions and removals.
Fix and save invalid content to retry. For `public/dialogues.xml` changes, stop
and rerun `npm run dev` to sync artwork.
Press `Ctrl+C` to stop the server.

For code or content changes, run `npm run verify`. It builds once, then runs
the Node tests, migration checks, social previews and podcast artwork checks.
It stops on the first failure. For documentation, check the claims, commands,
paths and links. [Live link checks](README.md#release-checks) run separately.

Review your changes and stage only the files you intend to commit. Replace the
example paths and message below. Describe the problem in the subject. Aim for
under 50 characters and keep it within 70.

```sh
git status --short
git diff
git add README.md CONTRIBUTING.md
git diff --cached
git diff --cached --check
git commit -m "problem: contribution steps are hard to find"
```

## 7. Push your branch

```sh
git push -u origin short-problem-name
```

## 8. Open a pull request

1. Open your fork on GitHub.
2. Click **Compare & pull request**.
3. Confirm the base repository is `soveng/website` and the base branch is `master`.
4. Explain the problem, your change, and how you tested it.
5. Click **Create pull request**.

For your next contribution, pull upstream again and create a new branch.

## Maintainer path

With `origin` pointing to `soveng/website`, check `git status` and preserve any
local work. Run `git switch master` and `git pull --ff-only origin master`.
For a single change, follow [steps 5–8](#5-create-a-branch) in the main repository.
For related changes, use the release process below before pushing.

### Related changes and release batches

Each push can trigger several deployments. Keep related work local until
the full change is ready for preview.

1. Test and independently review each focused commit. Integrate the reviewed
   commits on a local release branch based on current `origin/master`.
2. Review the combined diff and run `npm run verify`. Compare affected pages
   and interactions against the base on desktop and mobile. Check motion and
   timing. Repeat these checks if the base or release changes.
3. With push authorization, push the release branch once. Open one PR or
   update the existing PR for that work. Never push directly to `master`.
4. Check the public preview for the exact commit, including the affected
   pages and interactions. A passing check for another deployment can mask a
   failed preview. Confirm required checks and approvals before merging.
   Verify production after deployment.

If deployment quota runs out, keep working locally. Retry after the reset
without empty commits or repeated pushes.

## Review evidence

Explain the problem, what changed and what you checked on the final revision.
Include any limits. Match the evidence to the change.

- **Content.** Rebuild and check the affected pages and links. To try a closed
  cohort, set `status` to `closed` in `content/applications.json` in a scratch
  copy. Run `npm run build` and `npm run preview`. Check `/#apply`, `/faq/` and
  `/fips/` for stale form links. Check the homepage signup and FAQ update link.
  Restore the original settings before verifying the current open campaign.
- **Interaction.** Reproduce the reported sequence and check a nearby working
  case, such as a direct project link after changing a search filter.
- **Signup.** Run `node --test tests/subscribe.test.cjs` with its mocked provider.
  Check failure handling and privacy. Never use real subscriber data in tests.
- **Design and motion.** Compare the base branch with the preview on desktop
  and mobile. Run the optional [browser smoke test](docs/performance/README.md#browser-smoke-test)
  when Chrome and Playwright are available. Watch transitions in both scroll directions. Check resizing,
  keyboard navigation and reduced motion. Include screenshots for layout and
  a short recording or repeatable steps for motion.
- **Performance.** Use the same device, viewport, content, cache state and
  interactions on both revisions. Report the range across runs. Label emulation
  and note which devices you could not test.

Before release, follow the [release checks](README.md#release-checks).
