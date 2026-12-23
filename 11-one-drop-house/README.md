# 11 Architecture from a Single Drop

[O‘zbekcha](README.uz.md)

[![Architecture from a Single Drop](preview.jpg)](https://lab.soddalab.uz/11-one-drop-house/)

**[Open it live](https://lab.soddalab.uz/11-one-drop-house/)**

A drop of ink falls on drafting paper and spreads into the plan of a house. The lines rise into a wire frame, paper folds itself into walls and a roof, and then a wave turns the paper into stone, brass and glass. At the end you step inside, and the whole house folds back into one drop. The dimensions on the title block are computed from the same plan that builds the house. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then each stage waits for you.

| Action | Result |
|---|---|
| Move the pointer, then press the paper | The drop follows you and falls where you press |
| Scroll, or drag up on a phone | Raises the walls; go back and they come down |
| **Wall height** slider | Sets the height of the walls |
| Drag sideways | Turns the house; inside it, looks around |
| Numbered stages | Jump to that stage |
| Stone and window samples | A wave changes the material of the house |
| **Enter the house** | Takes you inside |
| **Fold into a drop** | The house folds up and the story starts again |
| **Skip to the house** | Goes straight to the finished house |
| Arrow keys on the scene | The same moves without a mouse |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Plan** (`plan.js`): one list of dimensions in metres feeds the drawing, the wire frame, the finished house and the title block.
- **Script** (`film.js`): stages, camera and sun are pure functions of time, so everything also runs backwards.
- **Ink** (`ink-drop.js`, `lines.js`): the drop, its splash, and lines that grow from a flat plan into a frame.
- **Paper** (`paper.js`): sheets rise, fold and land on the walls and the roof.
- **Materials** (`house-mat.js`, `glsl.js`): one shader holds paper and stone, and a wave moves between them.
- **Visitor** (`visitor.js`, `interface.js`): pointer, wheel, touch, keyboard and the title block all move the same clock.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
