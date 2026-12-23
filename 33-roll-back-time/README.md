# 33 Roll back time like a rug

[O‘zbekcha](README.uz.md)

[![Roll back time like a rug](preview.jpg)](https://lab.soddalab.uz/33-roll-back-time/)

**[Open it live](https://lab.soddalab.uz/33-roll-back-time/)**

A before and after comparison without the usual straight line. The old concrete attic rolls up like a rug, and the renovated room appears behind it while the furniture stands up like a pop-up book. Stop the roll anywhere, switch to evening light, or open a round porthole into the past. The project data is a sample. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it follows you.

| Action | Result |
|---|---|
| Drag the edge or the round handle | The roll stays under your finger |
| Click a place in the room | The roll moves there |
| Slider in the panel | Sets the share of the new room |
| ← →, with Shift for larger steps | Move the roll |
| Home, End | Show only the old room or only the new one |
| **Daytime**, **Evening** | Changes the light in the window and the lamps |
| Press and hold **Look into the past** | Opens a porthole into the old room; keep holding and drag or use the arrows to move it |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Roll** (`roll.js`): the edge, the mask, the mesh of the roll and the pointer all read the same table, so they always agree.
- **Two rooms** (`room.js`, `material.js`): both eras share one window and one material, so the page opens fast.
- **Furniture** (`furniture.js`, `tree.js`): every group stands up on its own; every leaf of the tree is separate.
- **Garden** (`garden.js`): sunlit leaves behind the window are drawn in code, with distant layers blurred.
- **State** (`state.js`, `script.js`): the demo is a function of time; after a touch the roll, porthole and light obey the visitor.
- **Panel** (`panel.js`): real HTML that is updated from the same state as the scene.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
