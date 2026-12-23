# 44 Sneaker Knitted in Mid-Air

[O‘zbekcha](README.uz.md)

[![Sneaker Knitted in Mid-Air](preview.jpg)](https://lab.soddalab.uz/44-knitted-sneaker/)

**[Open it live](https://lab.soddalab.uz/44-knitted-sneaker/)**

A shop page that finds your size and knits the pair in front of you. Enter the length of both feet: glass feet take the same length and golden gauges measure them. The page recommends a size for the longer foot, then blue threads fly around the form and close loop by loop, the sole joins and the lace threads itself. The shop, the price and the cart are samples. Nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the page waits for your numbers.

| Action | Result |
|---|---|
| **Find my size** | Opens the size finder |
| Type the length of the left and the right foot | The glass feet change and a size is recommended |
| Press a size in the chart, or use the arrow keys there | Chooses that size yourself |
| **Confirm** | The pair is knitted |
| Drag the sneaker, or use the left and right arrow keys | Rotates it |
| **−** and **+**, then **Add to cart** | Puts that many pairs in the cart |
| **Cart**, **Remove** | Opens the cart, or takes the pair out |
| **Change size** | Back to the size finder |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Size chart** (`chart.js`): lengths in whole millimeters, without gaps or overlaps; a comma and a point both work.
- **Knitted cloth** (`cloth.js`, `upper.js`): the loops are drawn in code and the surface opens loop by loop in knitting order.
- **Threads** (`threads.js`): thin tubes bent in the vertex shader wind around the form.
- **Foot** (`foot.js`): a glass foot taken from a distance field of smoothly joined shapes.
- **Sole and lace** (`sole.js`, `lace.js`): sculpted foam, a lattice, rubber pieces and one long lace.
- **State** (`state.js`): your numbers, the recommended size and the cart.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
