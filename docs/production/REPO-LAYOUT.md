# REPOSITORY LAYOUT

## Current state

    /                       AI Studio Node/Vite scaffolding (preserved, not the game)
      index.html
      server.js
      vite.config.ts
      package.json, bun.lock, tsconfig.json
      metadata.json
      public/
      app/applet/           agent orchestrator + CI + terraform (preserved, active)
        .github/workflows/  unreal-builder.yml, agent-orchestrator.yml
        .github/agent/      core.py, tools.py
        infra/gcp/terraform/
        scripts/
      docs/                 ← this commit
        constitution/       the master constitution, 00–21
        production/         roadmap, scope, capability map, source tree, integration
        reference/          visual references + the rules extracted from them
      data/                 ← this commit — machine-readable extracts
        schemas/

## Planned — DECIDED (D8): the UE project lives at the repository ROOT

    /                       the Unreal project root
      Lyra.uproject         ← renamed at M1
      Config/
      Content/
      Plugins/
      Source/

**Corrected from an earlier subdirectory plan.** Root matches every UE
convention and Lyra's own assumptions; the existing Node scaffolding coexists
fine alongside it. `.gitignore` and `.gitattributes` are depth-agnostic and were
verified against both placements, so nothing depended on this.

The `unreal-builder.yml` project path is updated once, at M1, together with the
project and module rename.

## Nothing was deleted

The existing prototype scaffolding is preserved in place. If any of it should
be removed, that is a separate, explicit decision — not a side effect of adding
design documentation.

## Where things belong

| Kind of thing | Location |
| --- | --- |
| Design law | `docs/constitution/` |
| Production sequencing | `docs/production/` |
| Visual reference + extracted rules | `docs/reference/` |
| Anything a generator or agent reads | `data/` |
| Anything the engine reads | `/Game/` (once it exists) |
| Build and agent tooling | `app/applet/` |

Design decisions do not live in code comments, commit messages, or chat logs.
They live in `docs/constitution/` or they are not decisions.
