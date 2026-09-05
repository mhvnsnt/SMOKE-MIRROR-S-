# These workflows do not run from here

GitHub Actions only reads workflows from `.github/workflows/` at the
**repository root**. Anything in this directory is inert.

- `unreal-builder.yml` — **moved** to `/.github/workflows/unreal-builder.yml`,
  where it actually executes. Fixed on the way: LFS checkout, project
  auto-discovery, Android cook flavor, and log-artifact scope.
- `agent-orchestrator.yml` — **still here, still inert.** Left deliberately: it
  is issue/comment-triggered with GCP OIDC and `contents: write`, and activating
  an autonomous agent workflow is a decision to make on purpose, not a side
  effect of fixing the build. Move it to the root when you want it live.
