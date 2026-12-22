# 03 Samarkand

[O‘zbekcha](README.uz.md)

[![Samarkand](preview.jpg)](https://lab.soddalab.uz/03-samarkand/)

**[Open it live](https://lab.soddalab.uz/03-samarkand/)**

A snowy New Year evening on a square inspired by the Registan in Samarkand. Mosaic pieces drift through the air and settle into a sign-in form. Fill it in and press **Sign in**: the pieces fly apart, the great gate opens, fireworks go up, and more tiles build "2027" above the portal. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the glass between the tiles |
| Press **Sign in** or Enter | The gate opens. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. The scene then adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 10 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Patterns** (`square.js`): the stars, vines and braided bands on the walls are drawn by shaders from simple shapes. An eight-pointed star is just two squares, one turned by 45 degrees.
- **Tiles** (`tiles.js`): outlines are split into random pieces. All pieces share one mesh, and a small texture tells the graphics card where each one is.
- **Form:** the text is drawn on canvas textures. Real, transparent HTML fields sit exactly over them, so typing, Tab and Enter work as on any page.
- **Sparks** (`sparks.js`): golden trails and fireworks are computed from time alone, so the scene loops without a jump.
- **Camera look** (`main.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
