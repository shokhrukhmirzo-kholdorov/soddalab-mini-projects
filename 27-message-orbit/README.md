# 27 Message Orbit

[O‘zbekcha](README.uz.md)

[![Message Orbit](preview.jpg)](https://lab.soddalab.uz/27-message-orbit/)

**[Open it live](https://lab.soddalab.uz/27-message-orbit/)**

A notification center as a space station above the Earth. Three messages arrive as glass capsules and wait in orbit. Bring the urgent one into the port and it opens into a model of light: a broken antenna you can turn by hand. Read the others together and send them all to the archive. “Read” and “resolved” are separate marks, so a message that has been read does not hide a problem that is still open. The messages are sample data: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it waits for your next step, and the demo returns after 25 seconds without a touch.

| Action | Result |
|---|---|
| The large button in the panel | Always does the next step: turn on the watch, bring in the urgent one, open the capsule, read the rest together, archive |
| Drag the opened model | Turns it |
| **Resolve** | Marks the antenna problem as resolved |
| **Back to the list** | Closes the open message |
| **Messages** and **Archive** | Switch between the two lists |
| **Watch from the start** | Begins the story again |
| **O‘zbekcha** in the corner | Switches the language of the page |

## Options

Add these to the address, for example `?quality=low&start=15`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Story** (`timeline.js`, `controls.js`): one timetable for the demo and the visitor. When a visitor steps in, every gate waits for their action.
- **State** (`state.js`): the counter, the filters and the archive are computed from the marks of the messages.
- **Capsules** (`capsule.js`, `capsules.js`): glass shells with ribs, and their way from arrival to orbit, port and archive.
- **Models of light** (`hologram.js`): a broken antenna, a temperature sensor and photos of the Earth.
- **Station and port** (`station.js`, `port.js`): a plated ring with struts and masts, and sliding blades that open like a lens.
- **Earth** (`earth.js`, `coast.js`): coastlines and city lights drawn from coordinates, with clouds, air and stars in shaders.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
