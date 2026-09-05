# 07 — COLOR

Color is a first-class creative interface, hex codes are the authoring language,
and the palette is a **progression system** rather than decoration.

## THE GAME HAS NO FIXED MASTER PALETTE

Color is an infinite procedural / material / optical domain. Specific palettes
are **discovered as environmental languages**, not shipped as a chart.

The colors below are the **OPENING PALETTE — ACT 0 / ACT I**. They are a
deliberately tiny visual vocabulary, and they are part of the lie:

> "Blue darkness, green interaction, orange light. I understand this game's
> visual language."

They absolutely do not.

### Established colors are anchors (Law 14)

New colors are **additions, never replacements**. A color already established
for a part of the game keeps its role permanently. `#4000FF` is the Act I
atmospheric identity; establishing a darker `#081052` for Act 0 corrected only
*where* `#4000FF` appears, not whether it exists.

**Anchors do not become obsolete because the palette grew.** They become part of
the history and vocabulary of the world.

## The optical light state

A color is not a name. It is one state in a much larger space:

    struct FOpticalLightState
    {
        FLinearColor Color;
        float Intensity;
        float Energy;
        float BeamWidth;
        float Range;
        float Scatter;
    };

`#FF8A00` is not "orange." It is one particular optical state. The player can
alter hue, saturation, intensity, energy, beam spread, direction, and filtering
independently, which makes the combination count enormous.

**But it must stay playable, not become a color-picker simulator.** The player
interacts with light through physical objects and physical placement, not
through a settings panel with six sliders.

## Color is not a reward

Forbidden:

    Level 1 → Blue unlocked
    Level 2 → Red unlocked
    Level 3 → Green unlocked

That structure destroys the systemic potential. The full space is available from
the first emitter. **Progression is the discovery of optical relationships**, not
the granting of values.

## The world's color language

Colors develop recognizable associations through consistent behavior, not
through assigned powers. There is no "red does damage."

| Color | Meaning in the world |
| --- | --- |
| Deep blues | unknown · depth · atmosphere · concealment · distance |
| Amber | revelation · warmth · navigation · local certainty |
| Neon green | systems · activation · artificial infrastructure · discovery |

Gameplay behavior emerges from material response, filtering, absorption,
reflectivity, transmission and surface shape — never from a color having been
declared special.

## The opening palette — Act 0 and Act I

**PROVISIONAL.** Test in-engine before locking (see below).

| Role | Working hex | Semantic |
| --- | --- | --- |
| Opening void | `#081052` | UNKNOWN / VOID |
| Discovery signal | `#72FF18` | DISCOVERY / SYSTEM SIGNAL |
| Atmospheric energy | `#4000FF` | HIGH-STATE BLUE / THE WORLD AWAKE |
| Revelation | `#FF8A00` | WARM ILLUMINATION / LOCAL CERTAINTY |

### The blue escalation

The blue itself is a progression:

    #081052        →        #1020A0        →        #4000FF
    barely                  waking                   full Royal Blue
    perceptible                                      identity

The player begins in a blue they can barely prove exists, and much later
encounters the full assertive Royal Blue. `#4000FF` in the first room would give
away that this is a designed, confident, colorful game — it must be earned.

### Opening blue candidates

Target character: deep · almost ultraviolet · slightly electric · extremely low
luminance · **not purple** · not fully black · just enough to suggest the volume
of the room.

| Name | Hex | Character |
| --- | --- | --- |
| Deep Void Blue | `#070B3D` | almost invisible, cold |
| UV Abyss | `#0A0E52` | deep saturated blue |
| **Liminal Blue** | **`#081052`** | **leading candidate** |
| Spatial Blue | `#08186B` | more spatial readability |
| Electric Midnight | `#10106E` | slight energy |
| Near-UV Blue | `#13006B` | more ultraviolet |
| Cold Depth | `#061A5C` | blue rather than violet |

### Discovery green candidates

Target: almost chemically alive. Not Xbox green (too UI-associated), not lime
(too yellow), not cyan-green (too blue), not generic neon (too videogame).

| Hex | Character |
| --- | --- |
| `#8CFF00` | radioactive yellow-green |
| `#76FF00` | aggressive neon slime |
| `#63FF1A` | slime with blue-green influence |
| `#7CFF2B` | alien chemical green |
| `#5CFF00` | stronger toxic green |
| `#9AFF00` | high-voltage chartreuse |
| **`#72FF18`** | **leading candidate** — green dominant, slight yellow, enough blue to avoid pure chartreuse, extreme visibility against deep blue |

The `#081052` → `#72FF18` contrast is deliberately aggressive without resorting
to the expected blue/orange pairing for the *first* signal. Orange is saved.

## How the palette expands

Not through `NEW COLOR UNLOCKED!` — through discovery. Over time the player
encounters cyan environments, violet phenomena, magenta materials, red thermal
behavior, yellow filtering, white-spectrum sources, near-ultraviolet phenomena,
strange near-blacks, iridescence, gradients, spectral transitions,
impossible-looking combinations, colors that only emerge under particular
materials, colors produced by mixture rather than emission, and colors that
behave differently depending on the surface they strike.

Eventually the player discovers that "color" is not one mechanic:

    COLOR
    │
    ├── emitted color
    ├── reflected color
    ├── absorbed color
    ├── transmitted color
    ├── filtered color
    ├── mixed color
    ├── perceived color
    ├── material-dependent color
    ├── environmental color
    ├── spectral behavior
    └── unknown behavior

## Color causes progression, it does not merely represent it

    discover → experiment → understand → combine
      → accidentally discover something new → exploit it
      → alter world → discover consequence

A new color reveals a new material. That material reveals a new geometry
behavior. That geometry exposes a new space. That space contains another color.
That color interacts with another material. That interaction produces something
the player has never seen.

**Never:** `level 1 → unlock blue → level 2 → unlock red.`

## Color is continuous data, never an enum

Forbidden:

    EColorType::Blue
    EColorType::Red
    EColorType::Green

That single decision would destroy the concept.

Required:

    FLinearColor
      + spectral / optical parameters
      + intensity
      + wavelength response
      + material interaction
      + environmental conditions

Two nearly identical colors can behave differently against different materials.
Two visibly different colors can produce the same result under one material.
That is the procedural design space, and an enum has none of it.

## Colors are tokens, not literals

Scattered hardcoded hex values make the enormous color space unreachable
without touching the renderer. Colors resolve through a namespace:

    Palette
     ├── Ambient.DeepBlue
     ├── Discovery.NeonGreen
     ├── Warm.Amber
     ├── Optical.Target.*
     └── Procedural.*

Authored values live in `/data/palette.json`. Procedural values are generated
into the same namespace at runtime. Nothing in gameplay code names a hex.

## Test in engine, not in a color picker

A hex that looks perfect in a browser swatch can look completely different
inside a dark Unreal scene. Every identity color must be validated against:

- the exact opening blue, in situ
- concrete and chrome materials
- the scene's actual exposure and auto-exposure behavior
- bloom settings
- mobile LCD **and** OLED panels
- a phone at moderate brightness, outdoors
- every scalability tier (`11`)

Only then is a value promoted from candidate to locked, and locked values live
in `/data/palette.json` — never as literals in code.

## API

    SetLightColorFromHex(HexCode, Intensity)

Accepts `#RRGGBB` and `RRGGBB`, case-insensitive. Explicit sRGB → linear
conversion. Intensity, energy, saturation, beam width and attenuation are
separate parameters. Invalid input produces a defined fallback and a warning —
never a crash, never a silent black.

## Accessibility

Color is *informational* here, which makes color-vision accessibility a level
design problem rather than a settings toggle. Every gameplay-critical color
relationship must also be distinguishable by brightness, motion, sound, or
shape. Solve it in the environment, not with a filter bolted on at the end.

---

## HYGIENE RULE — ART DIRECTION IS NOT SCIENCE

The project's mood notes contain claims about `#4000FF` causing an iris "snap,"
a visual-cortex "short-circuit," and amber "neutralizing a cortisol spike."

**These are not established physiology. Do not build design, marketing, or
accessibility policy on them.**

What is real and usable: high-saturation blue is genuinely harder for the eye to
focus (chromatic aberration), sustained blue-only environments are fatiguing,
and a warm anchor point in a cold room is a well-established *compositional*
technique. That is enough — it is exactly the chiaroscuro this game is built on.

Keep the mythology in the fiction. Keep the physiology out of the design
documents. If a claim about the human body would need a citation, it does not
belong in a build brief.
