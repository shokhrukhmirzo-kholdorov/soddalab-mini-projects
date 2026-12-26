# 54 Northern Lights

[O‘zbekcha](README.uz.md)

[![Northern Lights](preview.jpg)](https://lab.soddalab.uz/54-northern-lights/)

**[Open it live](https://lab.soddalab.uz/54-northern-lights/)**

A lake freezes at night under the northern lights. Two ribbons of light pour down from the sky and draw a sign-in form above the ice. Press **Sign in**: a green path lights up across the lake and the sun rises between the mountains. Then the ice melts and the night begins again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in the capsules of light |
| Press **Sign in** or Enter | A green path runs across the ice towards the dawn. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 7.45 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Aurora** (`aurora.js`): folded curtains of light are drawn into a separate texture; the sky and the ice both read it.
- **Lake** (`lake.js`): water turns into ice behind a moving front. The ice has cracks in several layers, fern frost, and a blurred reflection of the whole scene.
- **Mountains** (`mountains.js`): the relief is computed with an erosion formula once at the start and saved as a panorama, one for wide screens and one for tall ones.
- **Shore** (`shore.js`, `nature.js`): a red wooden cabin with lit windows, spruces and snow.
- **Drawing the form** (`strokes.js`): light pours along a curve, then runs around the two capsules.
- **Form** (`fields.js`, `labels.js`): text in the clean font of the system, drawn on dark glass.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
