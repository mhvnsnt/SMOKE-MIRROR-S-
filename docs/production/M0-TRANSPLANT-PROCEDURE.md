# M0 — TRANSPLANT PROCEDURE

> **This is the immediate priority. Feature development is paused until an APK
> is on the phone.** The first build is allowed to be ugly, fat and entirely
> Lyra-looking. The point is to leave "building blind" and enter
> `change → build → play → observe → change`.

The exact steps to get from an empty-ish repo to a verified Lyra baseline on
your phone. Run on the machine that has Git LFS **and** the UE 5.3 toolchain —
i.e. the self-hosted runner box or your local Unreal machine.

**Do not route 3.7 GB through the agent proxy.** This procedure is written to be
run by you, not by an agent in a cloud container.

---

## The locked sequence

    M0 PREPARATION
        ↓
    Enable LFS                    ← DONE (this repo, already committed)
        ↓
    Transplant COMPLETE Lyra
        ↓
    GREEN BUILD
        ↓
    Install on YOUR Android phone
        ↓
    YOU PLAY / VERIFY Lyra
        ↓
    M0 PASSED
        ↓
    Only now: Smoke & Mirrors transformation begins

M0 passing does not mean the game is finished. It means:

> "We have proven the foundation we're about to transform is a real, complete,
> working game."

After that, be aggressive about changing it.

---

## Step 0 — What is already done

Committed to `claude/smoke-mirrors-constitution-1elwfs`, **before** any content:

- **`.gitattributes`** — LFS rules active for `.uasset`, `.umap`, DCC files,
  meshes, audio, and large raster formats. Derived from Lyra's own rules, which
  Epic shipped commented out.
- **`.gitignore`** — rewritten for Unreal. The previous file was a JavaScript
  ignore list and would have committed `Binaries/`, `Intermediate/`, `Saved/`
  and `DerivedDataCache/` — gigabytes of regenerable build output.

Both are deliberately depth-agnostic and verified against root **and**
subdirectory placement.

Deliberate deviation from Lyra: `*.png`, `*.jpg`, `*.ico` are **not** in LFS.
In a UE project textures live in `.uasset`; loose images here are docs
references and app icons. Source-art PNG/TGA is excluded by `.gitignore`.

---

## Step 1 — Prerequisites

    git lfs version        # must succeed; install Git LFS if not
    git lfs install        # once per machine

### Know the cost before you push

- GitHub's included LFS allowance is **1 GB storage and 1 GB bandwidth/month**.
  Lyra is **3.7 GB**. You will need a paid data pack.
- Bandwidth is consumed by every clone and every CI checkout that pulls LFS
  objects. Configure the runner to cache its checkout rather than cloning fresh.
- Verify current GitHub LFS pricing and quota before the first push. Numbers
  above are what to plan for, not a quote.

---

## Step 2 — Get the repo with the LFS rules in place

    git clone https://github.com/mhvnsnt/SMOKE-MIRROR-S-
    cd SMOKE-MIRROR-S-
    git checkout claude/smoke-mirrors-constitution-1elwfs
    git lfs install

Confirm the rules arrived:

    test -f .gitattributes && grep -c "filter=lfs" .gitattributes

Expect a non-zero count. **If `.gitattributes` is missing, stop.** Adding
content first is the failure mode this whole procedure exists to prevent.

---

## Step 3 — Placement: DECIDED (D8)

`Lyra.uproject` goes at the **repository root**. No decision to make here.

    SMOKE-MIRROR-S-/
    ├── Lyra.uproject
    ├── Config/  Content/  Plugins/  Source/
    ├── docs/  data/
    └── .gitattributes  .gitignore

`REPO-LAYOUT.md` has been corrected to match.

---

## Step 4 — Transplant Lyra, complete and unmodified

Copy the entire Lyra working tree **except its `.git`**:

    # from the parent directory containing both checkouts
    rsync -a --exclude='.git' Lyra/ SMOKE-MIRROR-S-/

Keep Lyra's `Source/`, `Content/`, `Plugins/` (all 13 plus all 5 under
`Plugins/GameFeatures/`), `Config/` (all platform trees), `Build/`, and
`Lyra.uproject`.

**Change nothing at this stage.** No rename, no deletion, no Smoke & Mirrors
code. Renaming happens at M1, after the baseline is verified — a rename before
verification means a failed build could be the rename's fault or Lyra's, and
you'd have no way to tell.

Lyra's own `.gitignore` and `.gitattributes` will be overwritten by ours. That
is intended; ours are supersets with the LFS rules active.

---

## Step 5 — THE CRITICAL VERIFICATION

**Do this before committing. It is the most important step in this document.**

    git add -A
    git lfs status | head -20
    git lfs ls-files | wc -l

Expected: **tens of thousands** of files listed by `git lfs ls-files`.

    # sanity-check a known-large asset resolves to a pointer, not a blob
    git lfs ls-files | grep -i "Characters" | head -5

If `git lfs ls-files` returns **0**, LFS is not engaged. **Do not commit.**

    git reset
    # confirm `git lfs install` ran in THIS clone, and .gitattributes exists
    # at the same directory level as (or above) the content, then retry

Committing 3.7 GB into plain git objects is the one mistake here that is
genuinely expensive to undo — it requires rewriting history across the whole
repository.

Also confirm nothing regenerable slipped in:

    git status --short | grep -E "Binaries/|Intermediate/|Saved/|DerivedDataCache/"

That must print nothing.

---

## Step 6 — Commit and push

    git commit -m "chore: transplant complete Lyra Starter Game (UE 5.3) as the M0 baseline"
    git push -u origin claude/smoke-mirrors-constitution-1elwfs

This push will be slow. Let it finish. If it fails on network, retry — LFS
resumes rather than restarting from zero.

---

## Step 6b — Runner setup (one operation, D13)

`app/applet/scripts/setup-runner.ps1` does the whole thing: detects installed
Unreal versions, selects the one the project declares, refuses an unsafe
mismatch, validates git and git-lfs, registers with labels `self-hosted` and
`unreal`, starts the service, and verifies the result.

The repository is public, so this needs no credentials of its own. One line in
an Administrator PowerShell:

    iwr -useb https://raw.githubusercontent.com/mhvnsnt/SMOKE-MIRROR-S-/main/app/applet/scripts/setup-runner.ps1 | iex

**The only human action is the token**, because a registration credential
cannot be delegated. Everything after it is automated.

## Step 7 — First real build

Trigger **Unreal Engine Build Runner** (workflow_dispatch) with
`build_target: Android`, `cook_flavor: ASTC`, `upload_package: false`.

### The workflow was broken in four ways — all now fixed

1. **It lived at `app/applet/.github/workflows/`.** GitHub Actions only reads
   `.github/workflows/` at the repository root, so it had never run and never
   would. Moved to the root.
2. **`actions/checkout@v4` had no `lfs: true`.** With LFS enabled it would have
   checked out pointer files and failed deep in the cook with unhelpful asset
   errors. Now checks out LFS and runs `git lfs pull`, with a preflight smoke
   test that fails loudly if a `.uasset` is still a pointer.
3. **It hardcoded `LyraStarterGame.uproject`**, which does not exist. Now
   auto-discovers the `.uproject` at the root, so the M1 rename cannot silently
   break it again.
4. **Log artifact included `Intermediate/Build/`** — gigabytes of object files.
   Now `Saved/Logs/` only.

Also added: `-cookflavor` for Android texture format, and a step that prints
the package path and APK size on the runner.

`agent-orchestrator.yml` is still inert in `app/applet/`. Left there
deliberately — it is issue-triggered with GCP OIDC and `contents: write`, and
activating an autonomous agent workflow should be a deliberate choice, not a
side effect of fixing the build.

### The runner is your own machine

Do not round-trip a multi-GB package through GitHub artifacts. The build lands
on the runner's disk and the workflow prints the path:

    adb install -r <path-to-apk>

Or build locally, skipping CI entirely:

    RunUAT BuildCookRun -project="<repo>\Lyra.uproject" ^
      -targetplatform=Android -cookflavor=ASTC ^
      -build -cook -stage -package -archive ^
      -archivedirectory="<repo>\ArchivedBuilds" -clientconfig=Development

---

## Step 8 — M0 verification, by hand, on your phone

Install the archived APK on your actual Android device. Not the editor. Not a
PIE session. The phone.

Then work the M0 checklist in `DEVELOPMENT-MILESTONES.md` — front end, menus,
settings, controls, touch, Xbox controller, live glyph switching, gameplay,
maps, character, weapons, abilities, UI, audio, VFX, save behaviour, pause,
respawn, performance.

M0 passes when you can say, having played it:

> "Yep. This is a complete, working Lyra Starter Game. This is the foundation
> we're transforming."

---

## After M0

Report back. Transformation begins at M1 (rename), then M2 (the empty
experience), per `DEVELOPMENT-MILESTONES.md`.

Then, before deleting or excluding anything, the mobile size work runs in this
order — see `MOBILE-SIZE-STRATEGY.md` and `LYRA-CONTENT-WEIGHT-AUDIT.md`:

    stop enabling the shooter game features   (free, ~141 MB)
      → DirectoriesToNeverCook for verified-unreferenced content
      → configure Android texture format
      → COOK A REAL ACT 0 BUILD AND MEASURE
      → only then consider deletion

## A note on the 3.7 GB

Not every byte needs independent versioning forever. Once the baseline exists
and is verified, we can revisit which generated or non-source artifacts stay out
of version control.

**Do not optimise that now.** A clean, reproducible, complete baseline is worth
more than a smaller repository, and pruning before verification risks removing
something the build actually needed — with no known-good state to compare
against.

Note also that 1.6 GB of the 3.7 GB is `.git` history; the working tree you
actually copy is 2.2 GB. And the cooked Android package is a different
measurement again — see `MOBILE-SIZE-STRATEGY.md`.
