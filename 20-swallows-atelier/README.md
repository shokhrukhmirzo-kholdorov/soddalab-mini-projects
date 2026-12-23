# 20 Swallows’ Atelier

[O‘zbekcha](README.uz.md)

[![Swallows’ Atelier](preview.jpg)](https://lab.soddalab.uz/20-swallows-atelier/)

**[Open it live](https://lab.soddalab.uz/20-swallows-atelier/)**

Order a suit step by step in a Florentine atelier. Cloth streams off the spool and breaks into folded swallows, and each bird lands as one piece of the jacket and unfolds without a seam. Choose the chest size, cloth, cut, lapel and buttons; change the lapel and the birds refold only that part. At the end one bird on the shoulder opens the order with measurements and the final price. Prices are samples and nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| Chest size: type it, or use **+**, **−** and the slider | The yellow tape and the mannequin follow, from 80 to 130 cm |
| **Confirm size** | Goes on to the cloth |
| Press a cloth, cut, lapel or button | The suit and the price change |
| **Go to buttons**, **See the finished suit** | Next step |
| Press the bird on the shoulder, or **Open the order** | Opens the summary |
| Numbers on the yellow tape | Return to an earlier step |
| Drag the scene | Turns the suit |
| **New order** | Starts again |

## Options

Add these to the address, for example `?quality=lite&start=10`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`, `controls.js`): the demo is a function of time; once a visitor steps in, every gate waits for a choice.
- **Flock** (`flock.js`, `bird.js`): every bird knows its place in the cloth, its flight path and its piece of the suit.
- **Suit** (`suit.js`, `shape.js`): thick shells of cloth with lining and rounded edges; three lapels share one mesh.
- **Cloth** (`cloth-material.js`): twill, herringbone, stripe and check are woven in a shader, thread by thread.
- **Room** (`atelier.js`, `props.js`, `florence.js`): wooden walls, tools and the city outside the window.
- **Order** (`order.js`, `panel.js`): metres and prices are computed in one place and shown in real HTML.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
