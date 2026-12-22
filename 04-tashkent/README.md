# 04 Tashkent

[O‘zbekcha](README.uz.md)

[![Tashkent](preview.jpg)](https://lab.soddalab.uz/04-tashkent/)

**[Open it live](https://lab.soddalab.uz/04-tashkent/)**

New Year's Eve by the water in Tashkent, with the TV Tower on the far shore. Two ribbons of light fly from the tower and draw a sign-in form of frosted ice. Fill it in and press **Sign in**: light winds around the tower like a New Year tree, fireworks go up, and "2027" is written in sparks. There are no 3D models or image files; everything is generated in code. The tower follows photos of the real one, while the shore and the city around it are imagined.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the ice |
| Press **Sign in** or Enter | The celebration starts. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 8 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Tower** (`tower.js`): built from rods and turned profiles. 1 unit is 10 meters, so the 375 m tower is 37.5 units tall.
- **Lake** (`sky.js`): the scene is drawn a second time from under the water at half size, then stretched and rippled by a shader. A sparse copy of the spruce is used there to save work.
- **Form** (`form.js`, `fields.js`): the frost is drawn on a canvas and grows inwards from both ends. Real, transparent HTML fields sit exactly over the ice, so typing, Tab and Enter work as on any page.
- **Light and fireworks** (`light.js`, `fireworks.js`): every spark is computed from time alone, so the scene loops without a jump.
- **City, shore and trees** (`city.js`, `shore.js`, `trees.js`): the buildings, the lanterns, the snowy path and each spruce needle are generated from random numbers with a fixed seed, so they look the same every time.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
