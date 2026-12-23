# 32 What is behind the wheel?

[O‘zbekcha](README.uz.md)

[![What is behind the wheel?](preview.jpg)](https://lab.soddalab.uz/32-behind-the-wheel/)

**[Open it live](https://lab.soddalab.uz/32-behind-the-wheel/)**

A car presentation that you scroll. A dark silhouette is covered by a wave of liquid silver, the wheel opens like an iris, and the camera flies through a tunnel of brake discs into the cabin. At the end the car comes apart into three layers: body, cabin and chassis. Time moves with your scrolling, forward and backward. The car is invented for this scene. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it follows you.

| Action | Result |
|---|---|
| Mouse wheel, swipe, arrow keys, Space, Page Up, Page Down | Move through the story in both directions |
| Home, End | Go to the beginning or the end |
| Side indicator | Goes straight to Silhouette, Body, Wheel, Tunnel, Cabin or Layers |
| Drag the wheel in its section | Turns it and opens the nine blades |
| Press the tiny car | It turns and flashes its headlights |
| **Body**, **Cabin**, **Wheels** in the last section | Shows one layer and its figures; **All layers** brings the rest back |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Timeline** (`path.js`): a pure function from time to the state of the camera and every part, the same in both directions.
- **Liquid silver** (`liquid.js`): a wave rises around the car, with streams and drops torn from its tips.
- **Car body** (`shape.js`, `car-body.js`): one smooth surface comes from a formula and is cut into parts with thin gaps.
- **Wheel** (`wheel.js`): nine blades open like an iris above a drilled brake disc.
- **Tunnel and cabin** (`tunnel.js`, `cabin.js`): the tunnel already stands inside the wheel at a quarter of its size, so the flight has no cuts.
- **Interface** (`ui.js`): headings, indicator, layer picker and description card are real HTML.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
