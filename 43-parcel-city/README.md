# 43 Parcel Tracking

[O‘zbekcha](README.uz.md)

[![Parcel Tracking](preview.jpg)](https://lab.soddalab.uz/43-parcel-city/)

**[Open it live](https://lab.soddalab.uz/43-parcel-city/)**

Type a parcel code and the box on the walnut table opens. A cardboard city stands up inside it, with a tiled portal, a dome and a bridge, and an orange van drives the delivery route. Every record in the history shows its place in the city. When you confirm the receipt, the city folds up again and becomes a box. The codes are samples. Nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| Type a code and press **Find**, or choose a sample code | The parcel arrives on the table |
| Press the knot, or the first record | The box opens and the city stands up |
| Press a record in the history, or its place in the city | The van goes there |
| Up and down arrows in the history | Move between the records |
| **I have it** | Confirms the receipt; the city folds up |
| **Undo** | Takes the confirmation back |
| **New code** | Starts with another parcel |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Box** (`box.js`): four corrugated flaps with three creases make both the closed box and the opened star.
- **Pop-up city** (`city.js`, `buildings.js`, `materials.js`): every building folds along its own line in the shader, so nothing passes through anything else.
- **Route** (`path.js`, `motion.js`): the van, the cart and the turquoise trail follow one plan of the city.
- **Thread** (`thread.js`): the knot is untied and the ends fall to the table.
- **Barcode** (`barcode.js`): a Code 39 barcode computed from the parcel code itself.
- **State** (`state.js`): parcel codes, records, the clock and the receipt.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
