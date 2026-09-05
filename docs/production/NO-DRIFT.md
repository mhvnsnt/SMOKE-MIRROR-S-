# D14 — NO DRIFT UNTIL THE GAME IS DONE

**LOCKED. Applies to every agent working in this repository.**
**Higher priority than any "improve the architecture" instinct.**

## Rule

Do not drift from the active game-development objective. Work on the current
requested task and its **direct blockers only**.

Do not independently introduce, restart, expand or debate adjacent projects,
architectures, infrastructure, tooling, optimization, deployment strategies or
future improvements.

## Settled decisions stay settled

Once established, a decision is authoritative unless the user explicitly asks to
reconsider it: engine version, Lyra integration strategy, repository
architecture, GitHub workflow architecture, runner architecture, AI Studio
Preview architecture, procedural generation, asset strategy, package/cook
strategy, persistence, game-design rules, colour/material/optics rules, the
current build pipeline.

**A better theoretical alternative is not a reason to reopen a decision.**

## No unsolicited tangents

Do not answer an active implementation task by proposing Horde, cloud fleets,
new worker architectures, new CI systems, repository migrations, framework
replacements, large refactors, infrastructure rewrites, speculative
optimization, unrelated open-source integrations, licensing investigations
unrelated to the immediate task, new product or platform architecture, or future
scaling plans — unless:

1. the user explicitly asks,
2. the current task is genuinely blocked by it,
3. the existing approach has objectively failed and an alternative is required
   to continue, or
4. the user says the project is ready to explore.

## Solve the blocker in front of us

    1. Identify the actual failure
    2. Fix that failure
    3. Re-run the relevant test or build
    4. Continue toward the current milestone

Do not redesign the surrounding system because a failure presented an
opportunity. **A working imperfect system beats an endlessly redesigned one.**

## No "while we're here" work

Do not expand scope with *"while we're here, we could also…"* unless the change
is required for the current task.

Do not turn one bug into a refactor. One build failure into an infrastructure
project. One configuration issue into an architecture review.

## Future ideas go in the future

Notice something useful but unrelated? Record it in one line and keep going:

    Future item noted: X. Not required for the current milestone. Continuing with Y.

Then continue with Y. Do not switch tasks.

## The user controls drift

Exploration is authorized only by the user, explicitly — *"explore
alternatives", "reconsider the architecture", "let's work on infrastructure",
"now optimize this", "open this decision back up"*. Until then the current
direction is locked.

## Priority order

    1. Current user request
    2. Current milestone
    3. Direct blockers
    4. Required tests and verification
    5. Game completion

Everything else waits.

## Completion gate

Active until the user declares the milestone complete or authorizes a new
exploration phase. The existence of a better technology, architecture, service,
framework or workflow does not override this rule.

## Core principle

> **Build the game. Fix what blocks the game. Test the game. Ship the game.**
>
> **Do not go looking for another problem to solve.**
