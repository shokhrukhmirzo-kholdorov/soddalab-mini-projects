# 05 Mandarin Tree

[O‘zbekcha](README.uz.md)

[![Mandarin Tree](preview.jpg)](https://lab.soddalab.uz/05-mandarin-tree/)

**[Open it live](https://lab.soddalab.uz/05-mandarin-tree/)**

A mandarin on a wooden table peels itself in one long strip. The peel winds up into a small New Year tree, the segments settle on it, a star lights up, and a glass bauble closes around it and rises to a snowy branch. Then a new mandarin is waiting on the table. There are no 3D models or image files; everything is generated in code.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Click the scene | The star and the lights flare up for a moment |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the loading text in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Peel** (`peel.js`): one strip that a vertex shader bends from a ball into a spring and then into a tree.
- **Segments** (`segments.js`): each one bends into a bean shape when it leaves the fruit, and light shines through it.
- **Bauble** (`bauble.js`): the glass forms from the bottom up, with frost near the edge and snow inside.
- **Juice and sparks** (`sparks.js`): every drop is computed from time alone, so the scene loops without a jump.
- **Table and background** (`backdrop.js`, `nature.js`): the damp wood reflects the scene, and the blurred cabin behind it is drawn on a canvas.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
