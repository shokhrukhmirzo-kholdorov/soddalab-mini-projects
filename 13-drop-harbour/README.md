# 13 A Harbour in a Drop

[O‘zbekcha](README.uz.md)

[![A Harbour in a Drop](preview.jpg)](https://lab.soddalab.uz/13-drop-harbour/)

**[Open it live](https://lab.soddalab.uz/13-drop-harbour/)**

A working port fits inside a ball of water on a desk. Pick a ship and a container, and a crane lifts it and shows what is inside. Then a truck carries it along a road of water, through the wall of the drop and out onto the desk. The ships, cargo and weights are sample data: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the port waits for your orders.

| Action | Result |
|---|---|
| Drag the drop, or press the turn arrows | Turns the port |
| Choose a berth in the list | The camera goes into the water and opens the cargo list |
| Choose a container | The crane lifts it |
| **View contents** | The container opens in layers |
| Press a row of the contents | Brings those crates forward |
| The back arrow | Returns to the cargo list |
| **Track** | The truck sets off on the water road |
| **Open the gate** | Opens the film of water and the cargo comes out dry |
| **Choose the next cargo** | Starts again; shipped cargo leaves the totals |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Water drop** (`water-drop.js`): the port is drawn in a world of its own, and the surface of the ball refracts it.
- **Events** (`event.js`): the place of the crane, container and truck is computed from time alone.
- **Port** (`port.js`, `ship.js`, `crane.js`): berths, ships, cranes and stacks are built from simple shapes in code.
- **Road** (`road.js`): a ring of water that carries the truck through the wall of the drop.
- **Desk** (`desk.js`): dark stone with a mirror reflection and light focused by the drop.
- **Panel** (`panel.js`, `setting.js`): real HTML; every total is added up from the cargo lists.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
