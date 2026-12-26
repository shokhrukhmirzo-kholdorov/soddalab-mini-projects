# 52 Upside-Down World

[O‘zbekcha](README.uz.md)

[![Upside-Down World](preview.jpg)](https://lab.soddalab.uz/52-upside-down-world/)

**[Open it live](https://lab.soddalab.uz/52-upside-down-world/)**

Above a sea of clouds, one snowy village stands on a floating island and another hangs upside down over it. Two trails of light run between them and draw the frames of a sign-in form. Press **Sign in**: the form crumbles into sparks, the upper village turns over and lands behind the tree, and the two become one island inside a golden ring. Then they part again. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears in the golden and the icy field |
| Press **Sign in** or Enter | The two villages join into one island. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 7.3 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Two worlds** (`worlds.js`, `island.js`): the lower island has the big tree, cottages and a bridge; the upper one is a dense little town. Each house stands on its own spot and has its own size and roof.
- **Houses** (`houses.js`, `batch.js`): walls, beams, tiles, snow and lamps are built from simple shapes and joined by material, so a whole village takes only a few draw calls.
- **Life** (`life.js`, `waterfall.js`): chimney smoke, people with lanterns, and waterfalls that open when the islands join.
- **Sea of clouds** (`clouds.js`): a few volumetric puffs are drawn once on the graphics card and laid out in layers.
- **Sky** (`sky.js`): dusk, stars, long clouds and snowy mountain ridges.
- **Trails and ring** (`trails.js`): sparks wind down in a spiral, draw the frames of the fields and later gather into the golden ring.
- **Form** (`form.js`, `fields.js`): rims of gold and ice with crystals, and a golden button.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
