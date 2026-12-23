# 38 The Clock That Holds Three Cities

[O‘zbekcha](README.uz.md)

[![The Clock That Holds Three Cities](preview.jpg)](https://lab.soddalab.uz/38-three-city-clock/)

**[Open it live](https://lab.soddalab.uz/38-three-city-clock/)**

Find a meeting time that suits several cities. Mark Tashkent, add Tokyo, Dubai or six other cities, and the clock shows the hours when everyone is at work. Turn its ring to choose the start, confirm, and take the meeting as a calendar file made on your own device. Time zones and summer time come from the browser, so the hours are right for the date you choose. Nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the clock is yours.

| Action | Result |
|---|---|
| **Mark Tashkent** | Puts the first city on the globe |
| **Add Tokyo**, **Add Dubai**, or the **+ City** list | Adds a city, up to six in total |
| **×** next to a city | Removes that city |
| Date field | Sets the day of the meeting |
| **Show shared hours** | Opens the clock and marks the hours that suit everyone |
| Drag the ring, or use the slider and arrow keys | Moves the start in steps of 30 minutes |
| **Confirm** | Fixes the time and seals the golden envelope |
| **Get the calendar file**, or press the envelope | Downloads the meeting as an `.ics` file |
| **New meeting** | Starts again |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`): the demo is a function of time; every action of a visitor opens the next step.
- **Time zones** (`timezones.js`): the offsets come from the `Intl` data of the browser, summer time included; the shared hours are the overlap of the working days.
- **Mechanism** (`mechanism.js`): the gears turn by the number of their teeth, and the matching hours glow in green on the 24-hour ring.
- **Globe** (`globe.js`, `continents.js`): the Earth is thick glass with frosted continents, and it opens in two halves to show the mechanism.
- **Cities** (`tashkent.js`, `tokyo.js`, `dubai.js`, `small-cities.js`): small models of the cities stand on rings around the globe, with their real landmarks.
- **Calendar file** (`envelope.js`, `interface.js`): the `.ics` file is written in the browser and holds the start in universal time.
- **Shared code** (`../shared/`): the engine with adaptive quality, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
