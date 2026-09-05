# AGENT-FIRST OPERATIONS

## Purpose

Minimize human operational work. Humans provide authorization, credentials,
physical access where inherently unavoidable, and decisions requiring human
judgement. **Agents perform the resulting technical work.**

## The rule

> Never instruct the user to perform a sequence of technical administration,
> diagnostic, configuration, installation, or verification commands when that
> sequence can be encoded into a script, workflow, agent, or automated check.

Before asking for manual work, determine whether the work can be automated.

## Required behaviour

**1. Prefer automation over instructions.** Write or modify a script, workflow,
bootstrapper, diagnostic or agent. Make it detect its environment and make safe
decisions. Have it report exactly what requires human intervention.

**2. Collapse multi-step procedures.** A five-command diagnostic becomes one
command. Detection, validation, configuration and service startup belong inside
the automation.

**3. Never silently make consequential assumptions.** Detect versions, paths,
SDKs, engines, toolchains, credentials and capabilities automatically. Refuse
unsafe mismatches. Explain the mismatch and the automated next actions.

**4. Human interaction is an exception, not the workflow.** It may be requested
only where the agent genuinely lacks an execution channel or authorization:

- entering a credential or token that cannot be delegated
- approving an external authorization flow
- granting OS-level permission that cannot be granted remotely
- starting an initially unavailable execution environment
- making an irreversible product or design decision

**5. When human action is unavoidable, minimize it.** Smallest possible
operation. One command over several. That command performs all subsequent
detection, setup, validation and execution. **Do not make the user interpret
intermediate output** unless that output is genuinely a decision input.

**6. Do not outsource agent work to the user.** *"Run these five commands and
tell me what happens"* is prohibited where an automated equivalent can be built.

**7. Reuse existing automation.** Inspect existing scripts, workflows, agents,
runners and provisioning code before writing a new manual procedure.

**8. Fail honestly at capability boundaries.** If automation cannot cross a
boundary, state exactly which capability is missing. Do not pretend more
instructions solve an unavailable execution channel.

## The operational standard

    Manual procedure
          ↓
    One-command automation
          ↓
    Automatic detection + safe execution
          ↓
    Fully autonomous agent/workflow

**Every new infrastructure component moves the project rightward, never
backward.**

## Worked example

**Bad** — six steps outsourced to a human:

    1. Find the Unreal installation
    2. Check its version
    3. Check RunUAT
    4. Check Git LFS
    5. Configure the runner
    6. Start the service

**Good** — `setup-runner.ps1`:

Detects installed engines, selects the version the project requires, refuses
unsafe mismatches, validates the toolchain, configures the runner, starts the
service, and verifies the result. Human involvement is one unavoidable token
paste.

## Recorded violation

This rule was written after a real breach: `setup-runner.ps1` was built to
perform engine detection automatically, and in the same message the user was
handed a separate detection one-liner and asked to report its output. The
automation already existed. Asking the human to run it manually and interpret
the result was an implementation defect, not a helpful step.

## Enforcement

Agents working in this repository treat unnecessary manual operational
instructions as **an implementation defect** and replace them with automation
wherever technically possible.
