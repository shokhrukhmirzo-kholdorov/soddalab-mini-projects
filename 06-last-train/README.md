# 06 Last Train

[O‘zbekcha](README.uz.md)

[![Last Train](preview.jpg)](https://lab.soddalab.uz/06-last-train/)

**[Open it live](https://lab.soddalab.uz/06-last-train/)**

By moonlight, a steam locomotive crosses a stone bridge and arrives at a snowy mountain station, and its carriages carry the sign-in form: the fields are on two carriages and the button is on the front of the engine. Press **Sign in** and the train races into a golden tunnel marked 2027. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the carriages |
| Press **Sign in** or Enter | The train leaves. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=10`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 10 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Motion** (`motion.js`): the train, the carriages and the camera are pure functions of time, and the light of the tunnel hides the point where the loop starts again.
- **Train** (`locomotive.js`, `carriage.js`, `kit.js`, `materials.js`): small pieces with the same material are merged into one mesh, which keeps drawing fast.
- **Station and track** (`station.js`, `railway.js`, `tunnel.js`, `ground.js`): lanterns, wet stone, a bridge with arches and a tunnel of rough boulders.
- **Sky** (`sky.js`): the sea of clouds is drawn by a shader that steps through its volume.
- **Smoke and sparks** (`particles.js`): steam, smoke and embers are computed from time alone.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
