# Repository Instructions

## Commits

- After completing and verifying any task that changes project files, create a
  Git commit before responding. Do not wait for a separate commit request.
- Commit only changes belonging to the current task. Preserve unrelated work.
- Write each commit subject as a problem statement using:
  `problem: <affected subject> <undesirable condition or missing capability>`
- Keep commit subjects under 50 characters when practical and never over 70.
- Do not push commits unless the user explicitly requests it.

## Working on this site

- Check the branch, worktrees, status and diff before editing. Keep concurrent
  changes in separate checkouts when generation would overwrite shared output.
- Use [STYLE.md](STYLE.md) to find the source and [CONTRIBUTING.md](CONTRIBUTING.md)
  to choose checks. Keep generated output and temporary comparisons out of commits.
- Preserve the design, animation detail, timing and mobile behavior during
  cleanup. Compare affected pages with the base revision before merging.
- Review the final diff. Report what changed, which checks ran and any gaps.
  If interrupted, record the last verified revision and what remains.
- For related maintainer changes, [integrate and review locally](CONTRIBUTING.md#related-changes-and-release-batches).
  Verify the combined revision before one authorized push. Never push directly
  to `master`. Check the public preview for that revision before merging.
