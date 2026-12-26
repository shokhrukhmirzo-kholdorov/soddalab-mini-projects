# 49 Runaway Star

[O‘zbekcha](README.uz.md)

[![Runaway Star](preview.jpg)](https://lab.soddalab.uz/49-runaway-star/)

**[Open it live](https://lab.soddalab.uz/49-runaway-star/)**

A golden star jumps out of a line of code, flies around a floating island and builds a New Year tree on its way. Two glass braces rise and hold a sign-in form. Press **Sign in**: the star bursts into light at the top of the tree and fireworks light up the sky. Then it takes the tree apart and goes back to its line of code. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in the glass fields |
| Press **Sign in** or Enter | The star flares up, the tree lights go on and fireworks start. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 7.45 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Star and its path** (`code.js`, `path.js`): two closed curves lead from the line of code to the top of the tree and back. The trail knows when each of its points was born, so it glows and fades by itself.
- **Line of code and braces** (`code.js`): the line is drawn on a dark glass plate; the braces are glass tubes that grow from the bottom up.
- **Tree** (`island.js`): the branches are generated in code. A glowing edge follows the star and shows only the part that is already built.
- **Island and sky** (`island.js`, `sky.js`): rock, snow and icicles, a moon with craters, mountains and a sea of clouds, all made of noise functions.
- **Sparks** (`sparks.js`): several thousand sparks, each with its own birth time, place and speed. They are moved on the graphics card and depend on time alone.
- **Form** (`fields.js`, `main.js`): text drawn on dark glass with a warm rim, and a golden button.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
