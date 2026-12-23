# 36 Two Tickets to Saturn

[O‘zbekcha](README.uz.md)

[![Two Tickets to Saturn](preview.jpg)](https://lab.soddalab.uz/36-saturn-tickets/)

**[Open it live](https://lab.soddalab.uz/36-saturn-tickets/)**

Book two cinema seats and fly to the planet in the film. Choose a showtime, pick up to four of the 48 armchairs in the 3D hall, or let “Side by side” find the best free pair. When you confirm, the screen shatters, the armchairs fly through it and land under the rings of Saturn, and your ticket is ready. The cinema, the film and the prices are samples: no payment is taken, and nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the booking is yours.

| Action | Result |
|---|---|
| Press a showtime | Opens the hall for that showing |
| Press an armchair in the hall | Selects or releases that seat, up to four |
| Press a seat in the seating plan | The same; on a phone, a button opens the plan |
| Arrow keys in the plan | Move between the seats |
| **Side by side** | Finds the free pair closest to the centre |
| **Clear** | Releases all selected seats |
| **Take both seats**, then **Confirm** | The screen opens and the flight begins |
| **Change seats** | Goes back to the hall |
| **New ticket** | Starts again |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`): the demo is a function of time. After the first touch the booking follows the visitor, and the demo returns after 25 quiet seconds.
- **Seats** (`seats.js`, `armchair.js`): 48 armchairs are drawn as instances; the 3D hall and the HTML plan read the same list.
- **Screen** (`screen.js`, `projector.js`): the film plays in a shader, then the screen breaks into pieces that open the way.
- **Flight** (`flight.js`): the selected armchairs fly along one path and land next to each other.
- **Saturn** (`sky.js`, `planet.js`): the planet and its rings are ray traced in the sky shader, with the shadows they cast on each other; the ground below is built from noise.
- **Interface** (`ui.js`, `text.js`): real HTML with labels for screen readers, in two languages.
- **Shared code** (`../shared/`): the engine with adaptive quality, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
