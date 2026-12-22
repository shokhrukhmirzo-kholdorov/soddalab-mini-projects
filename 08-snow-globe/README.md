# 08 Snow Globe

[O‘zbekcha](README.uz.md)

[![Snow Globe](preview.jpg)](https://lab.soddalab.uz/08-snow-globe/)

**[Open it live](https://lab.soddalab.uz/08-snow-globe/)**

A snow globe holds a whole village: a mountain, a viaduct and a steam train. The snow gathers into a sign-in form. Press **Sign in** and the camera dives through the glass, flies along a village street at night and stops at a shop window, where the same globe is standing. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the frosted glass |
| Press **Sign in** or Enter | The camera dives into the globe. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=10`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 10 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Globe** (`globe.js`, `snow.js`): the edge of the glass is dark and bends the light, and the snow inside draws the form.
- **Village** (`world.js`, `house.js`, `train.js`, `kit.js`): houses, church, viaduct and train are joined from small pieces, and share one material.
- **Dive** (`blizzard.js`): a white blizzard covers the moment when one scene replaces the other.
- **Street and shop** (`street.js`, `shop.js`, `interior.js`): the wet stones mirror the lights, and the distant village is the same geometry at a larger scale.
- **Form** (`field.js`, `fields.js`): frosted glass with a snowy rim and a golden button.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
