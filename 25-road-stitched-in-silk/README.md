# 25 A Road Stitched in Silk

[O‘zbekcha](README.uz.md)

[![A Road Stitched in Silk](preview.jpg)](https://lab.soddalab.uz/25-road-stitched-in-silk/)

**[Open it live](https://lab.soddalab.uz/25-road-stitched-in-silk/)**

A travel planner on an embroidered silk map of Uzbekistan. Khiva, Bukhara and Samarkand rise from the cloth as woven models, and Charvak, Aydarkul and Ustyurt as small landscapes. A golden needle stitches your stops together with thread, and the finished plan folds into a pocket book. Distances are straight lines, and the thread shows the order of stops, not a real road. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the plan is yours.

| Action | Result |
|---|---|
| **Unroll the map**, or tap the silk | The folded cloth opens |
| **History** or **Nature** | Raises the historic cities or the nature places |
| Choose a place on the map or in the list | Adds it to the plan or removes it |
| Arrows next to a stop | Move it earlier or later |
| The number of days | Changes how long you stay |
| **Reverse order** | Turns the route around |
| **Fold into a book** | The map folds into a book with the plan inside |
| **Back to the map**, or Escape | Opens the map again |
| **Start over** | Clears the plan |

## Options

Add these to the address, for example `?quality=low&start=7`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Places** (`geo.js`): real latitudes and longitudes, the map projection and the distances; every position comes from here.
- **Cloth** (`fold.js`, `silk.js`): the ruffles, the folding and the pages use one formula that runs both in JavaScript and in the shader.
- **Cities and nature** (`models.js`, `nature.js`, `charvak.js`): each model grows out of the cloth, and the embroidery under it sinks away.
- **Needle and thread** (`needle.js`, `pointer.js`): the needle follows the pointer and pulls the golden thread through the stops.
- **Plan** (`state.js`, `panel.js`): one state holds the stops, days and filters; the demo and the visitor draw through the same page.
- **Demo** (`demo.js`, `controls.js`): a pure function of time that hands over smoothly when you take part.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
