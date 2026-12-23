# 12 The Falcon That Won’t Look at Your Password

[O‘zbekcha](README.uz.md)

[![The Falcon That Won’t Look at Your Password](preview.jpg)](https://lab.soddalab.uz/12-falcon-password/)

**[Open it live](https://lab.soddalab.uz/12-falcon-password/)**

A mechanical falcon sleeps in a golden egg and guards an airline account. The first letter of your login wakes it, and while you type the password it covers its eyes with its wings. When you sign in, its feathers whirl up and become a plane that flies over a night map of the world. The airline and the flights are invented: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the account is yours; any login and password will do.

| Action | Result |
|---|---|
| **Open my account**, or press the egg | The egg opens and the sign-in form appears |
| Type in **Login or email** | The first letter wakes the falcon |
| Go to **Password** | The falcon covers its eyes |
| Go back to the login field | The falcon peeks out |
| **Sign in** or Enter | Opens the account |
| **Start the flight**, or press the falcon | It beats its wings and the flight begins |
| Choose a city, or use the arrow keys | Shows that flight on the map |
| **Open flight** | The plane flies the route |
| **Sign out** | The feathers return to the egg |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Feathers** (`feather.js`, `feathers.js`): one engraved feather drawn many times; every pose of the bird is a list of places for it.
- **Falcon** (`falcon.js`, `head.js`): the pose of the bones decides where each feather lies.
- **Whirl** (`vortex.js`): the same feathers move from the bird to the vortex, the plane and back to the egg.
- **Map** (`map.js`, `continents.js`): bronze continents and city lights at night, with the trail of the flight.
- **Flights** (`flights.js`): distance, duration and arrival time are computed from coordinates and time zones.
- **Interface** (`ui.js`): real HTML form and account, laid out by the same clock as the scene.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
