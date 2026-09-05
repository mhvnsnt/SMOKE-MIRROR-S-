# 08 — INPUT, CAMERA, MOVEMENT

## The architectural rule

**Never build separate "mobile controls" and "Xbox controls."**

              GAME ACTION
                   ↑
                   │
           INPUT ABSTRACTION
                   │
        ┌──────────┼──────────┐
        │          │          │
      Touch      Xbox     Keyboard

One game. Multiple devices. The gameplay never knows or cares which device is
attached.

    Physical Input
        ↓
    Enhanced Input
        ↓
    Input Actions
        ↓
    Gameplay Actions
        ↓
    CommonUI
        ↓
    Dynamic device-specific prompt

Built on Lyra's Enhanced Input / CommonUI patterns rather than a bespoke input
system — that architecture is already routed cross-platform with gamepad UI
navigation.

## Input actions

    IA_Move        IA_Look        IA_Interact
    IA_Grab        IA_Throw       IA_AimLight
    IA_Release     IA_Jump        IA_Crouch
    IA_Run         IA_Menu        IA_Pause

`Xbox A`, a touch button, and `Keyboard E` all trigger `IA_Interact`. Nothing
downstream knows the difference.

## Full controller map

The complete design-space map. **Exposure is progressive — see below.**

| Control | Action |
| --- | --- |
| Left stick | Move |
| Right stick | Camera / look |
| A | Interact / confirm |
| B | Cancel / release |
| X | Secondary interaction |
| Y | Light mode / utility |
| RT | Grab / manipulate |
| LT | Aim / focus |
| RB | Throw / secondary manipulation |
| LB | Alternate light action |
| D-pad ↑ | Cycle light |
| D-pad ↓ | Quick utility |
| D-pad ← / → | Previous / next |
| L3 | Sprint *(and the camera-discovery candidate)* |
| R3 | Focus / inspect |
| Menu | Pause |
| View | Map / journal / later system |

## Progressive exposure

The controller becomes more complex as the player becomes more confident. This
is the schedule, and it is a design rule, not a tutorial plan:

    First 20 minutes:   Left Stick → Move
                        A          → Interact

    Then:               RT         → Grab
    Then:               Right Stick→ Camera
    Then:               B          → Release
    Later:              everything else

**A control that has not been exposed does nothing, displays nothing, and does
not appear in the controls screen** (Law 3). The controls menu lists only
bindings that currently do something *for this player*.

## Touch

| Region | Function |
| --- | --- |
| Left side | virtual movement joystick |
| Right side | camera touch zone |
| Contextual | interaction button, **only when relevant** |

The buttons are invisible until necessary. The opening must not look like a
typical mobile game covered in buttons, currencies, health bars, quests, timers
and notifications.

**The interface emerges from darkness exactly like the environment does.**

Unreal's native touch interface assets provide the virtual joystick foundation;
the emergence behavior and opacity ramp are ours.

## Glyphs

Selected dynamically from the active device and switched live on device change:

| Device | Prompt |
| --- | --- |
| Xbox-style | `[A]  Interact` |
| PlayStation-style (if supported) | platform glyph |
| Touch | contextual button |
| Keyboard (development) | `[E]  Interact` |
| Unknown gamepad | generic fallback |

No settings menu. No restart. **No "Controller detected" notification.** The
glyph simply changes.

## Feedback

Every major interaction gets visual, audio, and — where hardware permits —
haptic response. Haptics are short and physical, never sustained rumble:

    0 ms    click
    80 ms   electrical pulse

## Camera

Default and V1 exposure: **first person**. The darkness only works because the
player has no external view of themselves. When they collide with something
invisible, *they* collided with it. When amber reveals something massive, the
scale lands harder.

The camera system is modular from day one:

    Camera Interface
      ├── FirstPersonCamera    ← exposed
      ├── ThirdPersonCamera    ← capability
      └── CinematicCamera      ← capability

Full eventual set and what each is for:

| Mode | Best for |
| --- | --- |
| First person | darkness · suspense · precision · inspecting materials |
| Close third person | traversal · physical interaction · carrying |
| Standard third person | exploration · large geometry · construction |
| Wide cinematic | huge environments · player-built structures · world events |
| Contextual | specific authored moments |

### Discovery, not a setting

The player presses L3 one day and the camera pulls back. No popup. No
`You unlocked Third Person!`. Nothing.

    Wait. I can see myself.

After many hours believing they were an unseen first-person presence, they now
see their body, their clothing, their equipment, how damaged or dirty they are —
possibly the visual consequences of their own choices. They have discovered
something about the game and about themselves.

That is worth infinitely more than a camera option in the settings menu.

Touch players get an equivalent discoverable control. After discovery,
accessibility settings may expose it explicitly.

## Movement

V1 exposes: **walking**. That is the entire vocabulary, and it is enough.

Architecture supports without exposing: running · crouching · jumping ·
climbing · crawling · tunneling · environmental traversal · physics-assisted
movement.

Movement discovery is progression. The intended realization is *"I can do more
than I thought"* — arrived at by trying, never by reading.

## Interaction language

Physical and simple on every device:

    grab · pull · push · throw · aim · carry

Forbidden:

    Open Inventory → Select Mirror → Choose Rotation → Confirm

Required:

    Grab mirror → drag mirror → light changes
