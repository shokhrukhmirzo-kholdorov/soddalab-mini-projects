# 47 Red Ribbon

[O‘zbekcha](README.uz.md)

[![Red Ribbon](preview.jpg)](https://lab.soddalab.uz/47-red-ribbon/)

**[Open it live](https://lab.soddalab.uz/47-red-ribbon/)**

A red satin ribbon winds into the shape of a New Year tree, wraps a sign-in form and ties a bow around the button. Press **Sign in**: four walls fold up into a gift box, the lid springs open, and a golden tree rises from inside. Then the ribbon starts its next round. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the cream plates |
| Press **Sign in** or Enter | The gift box closes and opens again with the golden tree. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 7.1 on, the form is skipped too. |
| `lang` | `uz` shows the form and the greeting in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Ribbon** (`ribbon.js`): the ribbon slides along one closed path, so it moves on by exactly one round in every loop. Its satin sheen, creases and golden edges are made in code.
- **Bow** (`ribbon.js`): four loops and two tails open around the button, then the whole bow flies to the lid of the box.
- **Gift box** (`box.js`): the walls lie flat on the floor and fold up one after another; the lid lands, trembles and springs open.
- **Golden tree** (`goldtree.js`): one small branch is generated and repeated a few hundred times, with baubles and 190 lights on a string.
- **Studio and sparkles** (`decor.js`): a white wall and floor, hanging stars, and golden sparkles that follow the end of the ribbon.
- **Form** (`fields.js`, `main.js`): text drawn on cream plates with golden rims.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
