# 10 Khiva

[O‘zbekcha](README.uz.md)

[![Khiva](preview.jpg)](https://lab.soddalab.uz/10-khiva/)

**[Open it live](https://lab.soddalab.uz/10-khiva/)**

A finger draws a glowing line in the desert. The line unfolds into a city plan, clay walls and minarets rise out of the sand, tiles land on the Kalta Minor minaret, and lamps light up at dusk. Then the wind turns the city back into sand. The scene is an artistic version of Khiva in Uzbekistan, not an exact map. There are no 3D models or image files; everything is generated in code.

## Controls

| Action | Result |
|---|---|
| Move the mouse | The camera shifts slightly |
| Click the scene | A click on the sand leaves a glowing ring |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the loading text in Uzbek |

If it runs slowly, try `?quality=lite`.

## How it works

- **Plan** (`plan.js`): houses, walls and towers are laid out once, and the same data draws the lines in the sand and places the buildings.
- **City** (`city.js`): all buildings are one merged mesh, and every vertex knows when it should grow.
- **Tiles** (`tiles.js`): clay, brick and glazed patterns are computed in one shader, without image files.
- **Desert** (`desert.js`): ripples, the pressed trail and the glowing plan are details added to one sand surface.
- **Particles** (`particles.js`): sparks, sand, dust and birds are computed from time alone, so the scene loops without a jump.
- **Camera look** (`engine.js`): depth of field, bloom and color grading are added after rendering.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
