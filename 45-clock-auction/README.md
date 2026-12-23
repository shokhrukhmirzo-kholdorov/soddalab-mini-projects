# 45 The Auction Inside a Clock

[O‘zbekcha](README.uz.md)

[![The Auction Inside a Clock](preview.jpg)](https://lab.soddalab.uz/45-clock-auction/)

**[Open it live](https://lab.soddalab.uz/45-clock-auction/)**

A vintage camera stands on a velvet table inside a giant clock, and there are 35 seconds to win it. Set your bid with a brass lever or a slider: gold coins rise with your price, silver ones with the price of the other bidder. A bid is sent only when you confirm it. When time is up, a glass dome comes down over the camera. The other bidder is run by the program. No payment, nothing is sent. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the same auction passes into your hands.

| Action | Result |
|---|---|
| **Open the lot** | Starts a new auction of 35 seconds |
| Drag the lever, move the slider or press **−** and **+** | Chooses a price; nothing is sent yet |
| **Confirm bid** | Places your bid |
| **Overview**, **Lens**, **Lever** | Changes the view |
| Press the camera | Looks into the lens; press again to go back |
| **Start again** | A new auction |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Rules** (`auction.js`): price, leader, winner and history follow from one list of bids.
- **Demo** (`script.js`): a pure function of time that uses the same rules.
- **Gears** (`gears.js`): the wheels really mesh: distances follow from the radii and speeds from the teeth.
- **Lens** (`mirror.js`, `camera-lot.js`): the real hall is drawn into a small picture and bent like a convex mirror.
- **Lever** (`lever.js`, `dragging.js`): dragging only chooses a price and settles on the nearest step.
- **Materials** (`material.js`): one shader draws brass, chrome, leather, velvet, wood and coins.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
