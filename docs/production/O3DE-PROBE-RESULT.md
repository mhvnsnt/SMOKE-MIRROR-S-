# O3DE INFRASTRUCTURE PROBE — RESULT

**Runs 34037067638 and 34037422240, 2026-09-06.** Two independent runs on
separate fresh hosted runners, the second under a deliberately stricter gate.
Phase 1 of issue #1 is answered.

## The verdict, split

One flat label would hide four different facts, so it is not used. Each row is
a separate claim with its own evidence.

| Claim | State | Evidence |
| --- | --- | --- |
| O3DE is obtainable on free infrastructure without an account | `AVAILABLE` | `snap install --classic o3de`, 4640 MB, 419s, no gate |
| Its runtime framework executes headlessly, GPU-less | `AVAILABLE` | AzCore internals in output, 2 cores, 7 GB RAM, no display |
| The `--rhi=null` rendering path works headlessly | `UNAVAILABLE` | never reached — see below |
| Any of the above is true of current O3DE **2605.0** | `UNAVAILABLE` | every snap channel ships **23.10.3** rev 17, May 2024; no newer track exists |

## What executed

`/snap/o3de/17/23.10.3/bin/Linux/profile/Default/AssetProcessorBatch`, first of
seven ranked candidates, exit 1, 4397 bytes of output:

    Application: Couldn't find a valid asset cache folder after 128 attempts...
    AssetProcessor: Trace::Error
     .../AssetProcessor/native/utilities/BatchApplicationManager.cpp(70)
    AssetProcessor: Path '.../Default' is not a valid project path.
    ComponentApplicationLifecycle: .../ComponentApplicationLifecycle.cpp(33)
     Cannot signal event FileIOUnavailable ... "/O3DE/Application/LifecycleEvents"

`BatchApplicationManager`, `AZ::ComponentApplicationLifecycle` and
`AZ::SettingsRegistryInterface` are engine framework internals. Those lines
exist only if the component application initialised and ran. The process
resolved an asset cache path, entered its lifecycle, consulted its settings
registry, and then refused for a stated reason.

**Exit 1 is the correct answer, not a crash.** No project was supplied. A
binary that declines coherently has demonstrated more than one that returns 0
in silence.

## What did NOT execute, and why it matters

**The renderer was never reached.** The binary stopped at project/asset
resolution *before* any RHI decision. `--rhi=null` was accepted as an argument
and never exercised. Nothing here is evidence about headless rendering, and
the verdict text says so in those words.

This is the single most important limit on the result. It is why the third row
above is `UNAVAILABLE` rather than `PARTIALLY_VERIFIED`: the code path did not
run at all.

## The three failures that preceded this, all mine

Recorded because the probe's value is in what its failures now mean. None was
an O3DE result, and each was classified `PROBE_FAILURE` correctly rather than
being reported as an engine verdict.

| Run | Reported | Actual cause |
| --- | --- | --- |
| 34035001071 | no executable found | `find -type f` rejects symlinks; snap publishes commands as symlinks in `/snap/bin`. The engine was on disk — 4640 MB of it |
| 34036303026 | no acquisition route | `snap info` queried before snapd finished seeding; the same command had worked eight minutes earlier |
| 34036480265 | ran, no runtime marker | tested `/snap/bin/o3de`, the Qt Project Manager GUI, which aborted on `could not connect to display`. A window failing to open, not an engine failing to run |

The third is the instructive one. Same infrastructure, same engine, same
install — the only difference between that failure and this PASS is *which
binary the probe chose to test*. Ranking candidates by how headless they are
by design converted an uninformative abort into a measurement.

## The gate was tightened after the first PASS, not before

Run 34037067638 passed a marker regex that accepted `/o3de/i` — a substring of
the binary's own path, `/snap/o3de/17/...`, which appears inside almost any
error message it can emit. The evidence in that run was strong (real AzCore
trace output), but the gate would also have passed on a path echo.

That is the same defect class as the original false green, so it was fixed
while the result was favourable rather than after it was not. The marker now
requires framework evidence — `ComponentApplicationLifecycle`,
`BatchApplicationManager`, `SettingsRegistry`, `AzCore`, `Trace::Error` — and
was self-tested both ways: a bare path echo is rejected, real trace output
passes. Run 34037422240 is the confirmation under that gate.

**A PASS that only held under the loose gate was never a PASS.**

## The stale-channel problem

The snap channel ships **23.10.3, revision 17, built May 2024** — roughly two
years behind **2605.0 (2026-05-27)**, the current release. An adapter built
against what the snap ships would target an engine nobody is shipping.

The GitHub release assets for 2605.0 are git-lfs **source** archives at ~1.96
GB, which means building from source — the same cost that made UE 5.3
unreachable on free infrastructure. So "O3DE is cheap to obtain" is currently
true **only of the stale build**.

**The cheap path is closed. Measured, run 34037642895:**

    latest/stable:    23.10.3 2024-05-07 (17) 4.74GB classic
    latest/candidate: ^
    latest/beta:      23.10.3 2024-05-07 (17) 4.74GB classic
    latest/edge:      ^

Every channel serves the same revision 17. `candidate` and `edge` follow
stable, `beta` is explicitly identical. **There is no newer snap track, so the
snap route cannot deliver current O3DE at any channel.** Testing 2605.0 means
the git-lfs source build, and nothing cheaper exists.

### What that does to the comparison against UE

The three options, with what is actually measured against each:

| Route | Size | Time | Account gate | State |
| --- | --- | --- | --- | --- |
| UE 5.3 | ~150 GB | 10–20 h | **Epic-linked required** | unreachable on free infra |
| O3DE 23.10.3 (snap) | 4.74 GB | 419 s | none | **proven reachable and executing** |
| O3DE 2605.0 (source) | ~1.96 GB archive | **unmeasured** | none | unknown |

The middle row is the whole result. The bottom row is the honest gap: a 1.96 GB
source archive is an order of magnitude smaller than UE's, and it carries no
account gate, but *build time on a 2-core hosted runner is unmeasured* and
GitHub-hosted jobs are capped at 6 hours. Whether current O3DE is reachable on
free infrastructure is therefore **an open question, not a solved one**, and it
should not be assumed from the 23.10.3 result.

That measurement is the next experiment for row 4, and it is no longer cheap.

## The RHI ladder, and where it stopped

Five levels, because collapsing them is how a probe reports more than it
measured:

| Level | Meaning | Reached |
| --- | --- | --- |
| 1 | O3DE starts — framework output | **yes**, runs 34037067638 / 34037422240 |
| 2 | RHI modules load (`libAtom_RHI*.so`) | **yes**, runs 34038086434 onward |
| 3 | A device initialises on the **null** backend | **no** |
| 4 | A device initialises on a **real** backend | no — and would mean `--rhi=null` was ignored, so it is classified `PROBE_FAILURE`, not success |
| 5 | Exits with no device at all | this is where every run ends |

Level 2 is real but narrower than it sounds. The DX12 **and Metal** builder
modules load on Linux, which is the tell: they load to compile shaders per
target platform. That is the asset-build side of the RHI. It is not a rendering
device, and `AssetProcessorBatch` structurally cannot create one.

## Why level 3 was not reached — measured, not guessed

Three candidates were driven against a created, registered project. The cause
took four runs to find because the probe was printing the **head** of each crash
log, which shows module loads succeeding and hides the failure entirely.

Reading the **tail** produced it immediately (run 34042394415):

    Module Manager: Trace::Error
     ModuleManager.cpp(621): HandleDependencySortError
    Module Manager: Modules Entities cannot be activated.
    Component 'AtomViewportDisplayInfoSystemComponent' is missing another
    required service: 0xf2add773

Not a GPU complaint. A viewport component could not activate because a service
it requires was never registered; the SIGSEGV follows from that.

**Two hypotheses, settled by experiment** (run 34042749446). Xvfb provides a
real X11 server with no GPU, which separates them cleanly:

| | Hypothesis | Result |
| --- | --- | --- |
| H1 | the blocker is no window system | **REFUTED** |
| H2 | the blocker is no GPU | not supported either — no RHI refusal was ever emitted |

Under `xvfb-run` with `QT_QPA_PLATFORM=xcb`, the Editor produced the **identical**
missing service. The display did help — output grew from 4139 to 4546 bytes and
execution reached the asset catalog (174 assets) and an asset-processor
connection attempt (`AzSockError::eASE_ECONNREFUSED`) — but it was not the
blocker.

**The evidence points at neither display nor GPU, but at `--rhi=null` itself
not registering the viewport services the Editor's components require.** That is
arguably correct behaviour: the null RHI exists for asset processing and
automated tests, not for running a GUI editor. The Editor is the wrong vehicle
for this question.

### The remaining route, and why it merges with row 4

Reaching level 3 needs a binary that creates a device without a viewport — in
practice a **project Launcher**. The probe searched for one and found only
`Resources/LegacyLogoLauncher.bmp`, **a bitmap**. No launcher exists, because a
prebuilt engine snap ships none until a project is **built**.

Building a project requires the engine SDK and a compiler pass. So the route to
level 3 runs through the same source-build measurement as row 4 of the verdict.
**The two remaining O3DE questions have merged into one experiment**, and
iterating over more prebuilt binaries cannot answer either.

### Four probe defects found along the way, all mine

None was an O3DE result. Recorded because the probe's value is in what its
failures mean:

| Defect | Consequence |
| --- | --- |
| `find -type f` rejects symlinks | reported "no executable" for an engine that was on disk |
| `snap info` queried before snapd seeded | reported "no acquisition route" for a package that was there |
| tested `/snap/bin/o3de`, the Qt GUI launcher | a window failing to open, read as an engine result |
| `set -e` switched on by `set +e`/`set -e` pairs | script died with no verdict at all, after the *previous fix* removed the ERROR line a `grep` was matching |

And three arguments guessed while the answer was already in a log:
`offscreen:minimal` (the engine had printed `Available platform plugins are:
minimal, xcb`), `--autotest-mode` (`Unknown option 'autotest-mode'`), and
`AzTestRunner --project-path` (it takes a **library**, and tried to
`dlopen("--project-path.so")`).

## What this licenses, and what it does not

**Licensed.** O3DE can be acquired and its runtime can be executed on free
hosted infrastructure. That was the bottleneck question — UE 5.3 could not be
reached at all — and the answer is positive.

**Not licensed.** Any claim about rendering, about current O3DE, or about
Smoke & Mirrors running on O3DE. Two experiments stand between here and a
rendering slice, in this order:

1. ~~Supply a real project so the binary reaches the RHI.~~ **Done.** A project
   was created and registered; execution reached RHI module loading and stopped
   at a component-service dependency, not at a GPU or display limit.
2. **Build a project from source to obtain a Launcher, and run the identical
   probe against it.** This is now the *only* route to level 3, and it is the
   same measurement row 4 needs. The two questions have merged.

Neither touches game architecture. The substrate remains engine-neutral, and
no adapter has been written.
