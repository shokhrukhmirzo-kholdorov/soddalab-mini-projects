# 17 A Universe on Your Wrist

[O‘zbekcha](README.uz.md)

[![A Universe on Your Wrist](preview.jpg)](https://lab.soddalab.uz/17-wrist-universe/)

**[Open it live](https://lab.soddalab.uz/17-wrist-universe/)**

Build your own wristwatch out in space. Planetary gears close up into a movement, molten metal from a sun casts the case, a slice of a planet becomes the dial and a coil of leather unwinds into the strap. A small moon then circles the finished watch, which can show the time of your device. The whole model fits in one link, so you can copy it and open the same watch later. Prices are sample data. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| Drag on the scene, or the slider, during **Assemble the movement** | Brings the gears together |
| **Case**, **Dial**, **Strap** | Pick a material; the watch and the price change |
| Drag, or the slider, during **Pull the strap** | Unwinds the strap |
| Drag the finished watch | Turns it to any side |
| Arrow keys on the scene | The same moves without a mouse |
| **Your device time** | The hands show the time of your device |
| **Copy link** | Copies a link that opens this very watch |
| **Start over** | Begins again |

## Options

Add these to the address, for example `?quality=lite&start=20`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Story time** (`controls.js`, `script.js`): one timeline drives the camera, the watch and the panel.
- **Movement** (`movement.js`): wheels with real tooth counts; the center train makes the exact 60 to 1 ratio.
- **Dial** (`dial.js`, `sky.js`): the disk is cut from a planet whose stone pattern runs all the way through.
- **Case** (`casing.js`, `molten-stream.js`): two streams of metal flow around the edge and set into the chosen alloy.
- **Strap** (`strap.js`): the band goes from a coil to a loop with its length kept.
- **Choice** (`choice.js`, `data.js`): a new material travels over the part as a wave; price and link come from one table.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
