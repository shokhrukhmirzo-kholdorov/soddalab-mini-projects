# 30 The Home Inside the Lamp

[O‘zbekcha](README.uz.md)

[![The Home Inside the Lamp](preview.jpg)](https://lab.soddalab.uz/30-home-in-the-bulb/)

**[Open it live](https://lab.soddalab.uz/30-home-in-the-bulb/)**

Smart home settings for a room inside a light bulb, and the bulb stands in that very same room. Every change shows in both rooms at once: the light opens like a flower, warm or cool air circles the armchair, and a golden 24-hour ring sets the time. Save the evening as a scene and bring it back with one press. The home is a sample: nothing is sent, and what you save is kept only until the page is closed. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you, and the demo returns after 25 seconds without a touch.

| Action | Result |
|---|---|
| **Living room**, **Bedroom**, **Study** | Change the furniture in both rooms |
| The light switch, or press the bulb | Turns the light on and off |
| Brightness slider | Dims the light and shows its power in watts |
| **−** and **+** under Climate | Change the temperature by one degree; the air starts to move |
| **‹** and **›** under Schedule, or drag the golden ring | Set the time of the scene |
| **Save scene** | Keeps the settings as a scene |
| Press a saved scene or **Wake up** | Applies it to both rooms |
| **Start over** | Begins again from the first step |

## Options

Add these to the address, for example `?quality=low&start=25`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Room in a room** (`bulb.js`): there is no copy inside the bulb: the same room is drawn again with a shrunken camera, and once more in the bulb inside it.
- **Camera** (`camera.js`): one path that passes through the glass without a cut.
- **Story and state** (`script.js`, `playback.js`, `state.js`): the demo sets every value from time, and a visitor’s settings blend in smoothly.
- **Time ring** (`time-ring.js`, `ring-drag.js`): a golden 24-hour ring that turns under your hand.
- **Air** (`airflow.js`): glowing threads circle the armchair while the room warms up or cools down.
- **Interior** (`room.js`, `furniture.js`, `cat.js`, `chandelier.js`): a wooden room, a knitted throw, a sleeping cat and a filament that opens into a chandelier.
- **Panel** (`panel.js`): real HTML: all sections are open on a computer, one at a time on a phone.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
