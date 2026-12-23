# 37 Pocket Sun

[O‘zbekcha](README.uz.md)

[![Pocket Sun](preview.jpg)](https://lab.soddalab.uz/37-pocket-sun/)

**[Open it live](https://lab.soddalab.uz/37-pocket-sun/)**

A rooftop solar estimate you can hold in your hand. Drag the sun along its arc and watch the shade of the tree move over the panels, add or remove panels, and open the house to see how the energy travels to it. The daily estimate is nominal power × sun hours × 0.8, and the power right now also takes the tree shade into account. The numbers are sample data for a first idea, not a design for a real roof. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the sun is yours.

| Action | Result |
|---|---|
| Drag the sun, or the **Sun height** slider | Moves the sun along its arc; light and shade follow |
| Drag a free spot | Turns the island |
| **−**, **+** and **+4** | Remove or add panels, up to 16 |
| **Equivalent sun hours** slider | Sets the sun hours per day, from 1 to 8 |
| **Noon** and **Sunset** | Bring the sun to its highest point or let it set |
| **Open the house** and **Close the house** | Show or hide the energy path inside |
| Arrow keys on a slider | The same steps without a mouse |
| **Start over** | Returns to the beginning |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`): the demo is a function of time; a visitor’s sun, panels and hours replace its values smoothly.
- **Estimate** (`tally.js`): the daily estimate, the power right now and the share of the panels in the tree shade are worked out in one small file.
- **Panels** (`panels.js`): each panel flies in and lands on its own place on the roof.
- **House** (`house.js`, `furniture.js`): the house opens to show the rooms and the inverter.
- **Energy path** (`stream.js`): light runs from the panels through the inverter into the home, brighter when there is more power.
- **Sky and garden** (`sky.js`, `tree.js`, `plant.js`): the color of the sky follows the height of the sun, and the tree casts the shade that you see.
- **Shared code** (`../shared/`): the engine with adaptive quality, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
