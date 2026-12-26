# 51 Paper Winter

[O‘zbekcha](README.uz.md)

[![Paper Winter](preview.jpg)](https://lab.soddalab.uz/51-paper-winter/)

**[Open it live](https://lab.soddalab.uz/51-paper-winter/)**

A single sheet of paper bends, pleats and unfolds into a winter village with mountains, pines and lit windows. In front of it a paper sign-in form opens. Press **Sign in**: a red banner greets you, and the sheet folds itself into a crane that flies over the snow, comes back and turns into a sheet again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in green ink on the paper strips |
| Press **Sign in** or Enter | The form folds up, a banner opens and the paper crane takes off. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 8.45 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Paper** (`paper.js`): fibres, wrinkles and golden veins are drawn once by the graphics card, then used on every surface.
- **Sheet and crane** (`sheet.js`, `crane.js`): the sheet rolls, pleats and folds diagonally; the crane then unfolds from exactly the shape of the folded sheet, and folds back into it at the end.
- **Village** (`village.js`, `terrain.js`, `ridges.js`): the land opens row by row like an accordion, then mountains, houses and pines unfold on it.
- **Branches and snowflakes** (`branches.js`, `main.js`): plum branches with red flowers frame the picture, and cut-out snowflakes fall behind the form and the banner, never over the text (`behind.js`).
- **Timing** (`timeline.js`): the poses of the sheet, the crane and the camera depend only on the time, so the loop closes without a jump.
- **Form** (`form.js`, `text.js`): two strips with folded ends, a red button and a banner with 3D letters.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
