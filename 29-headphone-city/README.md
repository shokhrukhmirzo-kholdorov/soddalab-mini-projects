# 29 The City on a Headphone Wire

[O‘zbekcha](README.uz.md)

[![The City on a Headphone Wire](preview.jpg)](https://lab.soddalab.uz/29-headphone-city/)

**[Open it live](https://lab.soddalab.uz/29-headphone-city/)**

A checkout where the wire of a pair of headphones grows into a road. Choose the courier and the road runs to a red door with a scooter on it; choose pickup and it turns to a metro station with parcel lockers. The headphones move into a box, a coin shows how you pay, and a ribbon closes the order. The shop is a demo: no card details are asked for, and nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the order is yours. After 25 seconds without a touch the demo goes on from your step.

| Action | Result |
|---|---|
| The large button in the panel | Goes to the next step, from **Open the basket** to **Confirm order** |
| **Courier** or **Pickup** | Builds the road to your door or to the lockers |
| Press a free locker | Opens it for your box |
| **Pay on collection** or **Pay now** | Leaves the coin outside or drops it into the box |
| Up and down arrow keys | Switch between two options |
| **New order** | Starts again with an empty order |

## Options

Add these to the address, for example `?quality=low&start=7`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`, `data.js`): the demo is a pure function of time, a visitor’s order is a small set of choices, and the picture moves smoothly towards either.
- **Road** (`road.js`): one ribbon that starts as a braided wire and widens into a road with arches below.
- **Motion** (`motion.js`): the paths of the headphones, scooter, box and coin, all pure functions of the progress values.
- **Objects** (`headphones.js`, `gift.js`, `lockers.js`, `house.js`): leather headphones, a box that folds like a flower, parcel lockers, a house and a scooter.
- **City** (`city.js`, `station.js`, `trees.js`): marble towers and bridges, a metro station with a passing train, blossoming trees.
- **Panel** (`panel.js`): real HTML that is drawn from the same state as the 3D scene.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
