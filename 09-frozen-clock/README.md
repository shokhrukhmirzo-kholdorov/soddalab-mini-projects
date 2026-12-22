# 09 Frozen Clock

[O‘zbekcha](README.uz.md)

[![Frozen Clock](preview.jpg)](https://lab.soddalab.uz/09-frozen-clock/)

**[Open it live](https://lab.soddalab.uz/09-frozen-clock/)**

A golden astronomical clock is frozen at 11:58, with ice on its rim and fireworks standing still in the sky. Its hands fly off and draw a sign-in form. Press **Sign in**: the clock strikes midnight, the ice breaks, and "2027" lights up. Then time runs backwards and freezes again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the dark glass |
| Press **Sign in** or Enter | Midnight strikes and the ice breaks. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 8 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Timeline** (`timeline.js`): several clocks drive the scene: one for the world, one for the movement and one for the ice.
- **Clock** (`clock.js`): the gears are generated so that their teeth mesh, and the dial, moon phases and hands are built in code too.
- **Ice** (`ice.js`, `crystal.js`): on the way back, every shard flies along the same path to the place it came from.
- **Sparks** (`sparks.js`): fireworks, golden trails and "2027", all computed from time alone.
- **Landscape** (`landscape.js`, `branches.js`, `nature.js`): moonlit mountains, a forest and a frozen lake with a real reflection.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
