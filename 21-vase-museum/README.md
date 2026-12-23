# 21 The Museum Inside a Vase

[O‘zbekcha](README.uz.md)

[![The Museum Inside a Vase](preview.jpg)](https://lab.soddalab.uz/21-vase-museum/)

**[Open it live](https://lab.soddalab.uz/21-vase-museum/)**

A blue and white vase stands in the courtyard of an old palace. The pattern peels off its surface and unfolds into a menu, and the department you choose turns into a door on the vase. Behind the door is a round domed hall with shelves for seven crafts, from ceramics and copper to embroidery and old books. Any piece can be brought to the table, where a flower rises out of its pattern. The collection is sample data. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| **Departments** | The pattern unfolds into a menu of departments and crafts |
| Choose a craft | Its door opens on the vase and leads into the hall |
| **Next exhibit** and **Previous exhibit**, or the left and right arrow keys | Moves along the shelf |
| Drag | Looks around the hall; at the table it turns the piece |
| **Bring to the table** | The chosen piece comes down from the shelf |
| Mouse wheel over the table, or the **Enlarge the pattern** slider | Opens or closes the flower from the pattern |
| **Choose another** | Takes you back to the shelves |
| **Return to the courtyard** | Leaves the vase again |

## Options

Add these to the address, for example `?quality=low&start=8`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`, `controls.js`): one place holds the department, the exhibit and the story time; both the scene and the panel read from it.
- **Scale** (`camera.js`): the camera flies from the courtyard through a door on the vase while the world grows around it, so there is no cut.
- **Patterns** (`draw.js`, `patterns.js`): every drawing is written once and read in two ways: as paint and as relief.
- **Portals** (`portal.js`, `vase.js`): the departments split off the surface of the vase and land on it as doors.
- **Exhibits** (`exhibit.js`, `shapes.js`): each craft has its own shapes, pattern sheet and material for 48 shelf places.
- **Flower** (`flower.js`): nine petals come off the flat pattern and open as you move the slider.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
