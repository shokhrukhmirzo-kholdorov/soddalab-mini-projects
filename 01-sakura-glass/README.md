# 01 Sakura

[O‘zbekcha](README.uz.md)

[![Sakura](preview.jpg)](https://lab.soddalab.uz/01-sakura-glass/)

**[Open it live](https://lab.soddalab.uz/01-sakura-glass/)**

A cherry tree on an island at dawn. The scene builds itself step by step: sky and water, sun, island, tree, blossoms, grass, falling petals and a distant city. After that the colors slowly change. There are no 3D models or image files; everything is generated in [`sakura.js`](sakura.js).

## Controls

| Action | Result |
|---|---|
| Drag | Look around |
| Scroll or pinch | Zoom |
| Double-click | Return to the automatic camera |

## Options

Add these to the address, for example `?quality=low&start=20`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. The scene then adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds |
| `loop` | Length of the wind and petal loop in seconds, 12 by default |
| `lang` | `uz` shows the loading text in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Tree:** branches are grown by code, then covered with thousands of instanced blossoms.
- **Sky, clouds and water:** drawn in GLSL shaders, with a real reflection on the water.
- **Camera look:** depth of field, sun rays, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
