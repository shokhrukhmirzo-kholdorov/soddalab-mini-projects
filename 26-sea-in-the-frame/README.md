# 26 The Sea That Left the Frame

[O‘zbekcha](README.uz.md)

[![The Sea That Left the Frame](preview.jpg)](https://lab.soddalab.uz/26-sea-in-the-frame/)

**[Open it live](https://lab.soddalab.uz/26-sea-in-the-frame/)**

A film production board made of real film strips. Every scene card holds a living sea, and when you drag the card, the water lags behind and spills over the edge of the frame. Pick an editor, approve the sound and finish the edit, and the two ends of the film are spliced together. A finished scene goes to the projector, where the lighthouse beam sweeps out of the screen. The scenes and people are sample data: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the board is yours, exactly as it stands. After 25 seconds without a touch the demo returns.

| Action | Result |
|---|---|
| Drag a card to another strip | Moves the scene to **Planned**, **In progress** or **Done**; the water sloshes |
| Press a card | Selects the scene and shows its panel |
| Arrow keys on a card | Move it without a mouse |
| Press an editor’s name | Gives the scene to that editor |
| **Sound** and **Edit** | Close the two tasks; the edit takes a few seconds and splices the film |
| **Planned**, **In progress**, **Done** | Move the selected scene. **Done** opens only when both tasks are closed |
| **Show on screen** | Plays a finished scene on the projector |
| **Back to the board**, or Escape | Returns to the strips |

## Options

Add these to the address, for example `?quality=low&start=20`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Demo and controls** (`film.js`, `controls.js`): the demo is a pure function of time. When a visitor steps in, the cards, the water and the angle of the reels carry over.
- **Water** (`water.js`): every frame has water with inertia: it falls behind a moving card, sloshes and splashes over the edge.
- **Spill** (`overflow.js`): a sheet of water over the border, loose drops and gold dust.
- **Small worlds** (`scenery.js`, `sea.js`, `scenery-objects.js`): a lighthouse, an iceberg, a sailing boat and an island are each drawn into their own picture, and the card shows it like a window.
- **Film strip** (`strip.js`): sprocket holes, amber edges, bending and the seam of the splice.
- **Projector** (`projector.js`): the gate, the cone of light and the large frame on the wall.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
