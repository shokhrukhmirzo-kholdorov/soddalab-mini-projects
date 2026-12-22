# 02 Puppeteer

[O‘zbekcha](README.uz.md)

[![Puppeteer](preview.jpg)](https://lab.soddalab.uz/02-puppeteer/)

**[Open it live](https://lab.soddalab.uz/02-puppeteer/)**

A wooden snowman puppet dances on a small stage, pulls a rope and lowers a sign-in form for you. Fill it in and press **Sign in**: the strings snap, the curtain opens on a snowy New Year night, a welcome sign comes down on its chains, and the puppet waves on its own. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The puppet looks toward the pointer and the camera shifts slightly |
| Type in the two fields | The text appears on the hanging boards |
| Press **Sign in** or Enter | The show goes on. If a field is empty, the puppet shakes its head. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. The scene then adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 10 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Puppet:** arms and legs are two-bone joints solved every frame, and the strings follow them. The painted wood and the knitted hat and scarf are drawn by code.
- **Form:** the boards are drawn on canvas textures. Real, transparent HTML fields sit exactly over them, so typing, Tab and Enter work as on any page.
- **Night:** the sky, trees, snow and fireworks behind the curtain are shaders and particles.
- **Camera look:** depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
