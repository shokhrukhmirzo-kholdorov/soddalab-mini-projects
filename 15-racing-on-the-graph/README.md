# 15 Racing on the graph

[O‘zbekcha](README.uz.md)

[![Racing on the graph](preview.jpg)](https://lab.soddalab.uz/15-racing-on-the-graph/)

**[Open it live](https://lab.soddalab.uz/15-racing-on-the-graph/)**

A speed graph turns into a road in the mountains, and two racing cars drive on it. The road climbs where a car speeds up and drops where it brakes, so the gap between two drivers can be seen at every metre. Change the brake pressure and the whole lap is calculated again. The laps are sample data: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| Choose **Driver A** or **Driver B** in the table | That car drives first |
| **Reveal speed** | The flat line rises into a road |
| **Press the brake** | The road drops in the corner |
| **Brake pressure** slider | Recalculates the speed, the lap time and the result |
| **Add A** or **Add B** | A parallel road opens for the second driver |
| **Stop at 700 metres** | Measures the gap at that point |
| Drag on the graph or on the road | Moves the distance cursor |
| **Go to the finish** | Shows who is ahead over the full lap |
| **One more lap**, **Restart** | Start again |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Telemetry** (`data.js`): speed over distance for two laps; time, brake and road height all come from it.
- **Road** (`road.js`): one formula places the road surface, the cars and the measuring line.
- **Car** (`car-body.js`, `car.js`): the body is a smooth volume turned into a mesh, with paint, carbon and glass drawn by a shader.
- **Graph** (`graph.js`): an SVG with speed above and brake pressure below, joined to the same cursor.
- **Effects** (`effect.js`): the finish ring, the golden measuring line, threads between equal distances and brake smoke.
- **State** (`state.js`, `dragging.js`): the choices of the visitor and dragging directly on the 3D road.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
