# 46 Shadow Tree

[O‘zbekcha](README.uz.md)

[![Shadow Tree](preview.jpg)](https://lab.soddalab.uz/46-shadow-tree/)

**[Open it live](https://lab.soddalab.uz/46-shadow-tree/)**

Golden shards, glass balls, stars and gifts hang before a wall, and their shadow is a New Year tree. A golden line runs across the floor and draws a sign-in form. Press **Sign in**: the ornaments spiral together into a real tree, and its shadow writes "2027" on the wall. There are no 3D models or image files; everything is generated in code.

This is a demo form. What you type is not sent or stored anywhere, but please don't use a real password.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Type in the two fields | The text appears on the cream fields |
| Press **Sign in** or Enter | The ornaments gather into a tree. If a field is empty, the form shakes. |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. From 8 on, the form is skipped too. |
| `lang` | `uz` shows the form in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Shadow** (`shadow.js`): the tree and "2027" are drawn once on a small canvas and turned into a distance field, so one texture gives both sharp and soft edges.
- **Wall and floor** (`room.js`): the wall draws that shadow in its own shader and mixes it with the real shadows of the ornaments. The polished floor has a real reflection.
- **Ornaments** (`ornaments.js`, `shapes.js`): each of the 49 pieces has a place in the cloud, around the form or above the frame, and in the tree, and moves between them along a curve.
- **Golden light** (`sparks.js`): the trail on the floor, the rims of the form, the strands around the tree and the sparks, all computed from time alone.
- **Dust and glow** (`nature.js`): small specks in the light and the soft flashes.
- **Typing**: real, transparent HTML fields sit exactly over the 3D form, so typing, Tab and Enter work as on any page.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
