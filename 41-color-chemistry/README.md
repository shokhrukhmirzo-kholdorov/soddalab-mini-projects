# 41 Color Chemistry

[O‘zbekcha](README.uz.md)

[![Color Chemistry](preview.jpg)](https://lab.soddalab.uz/41-color-chemistry/)

**[Open it live](https://lab.soddalab.uz/41-color-chemistry/)**

A photo hangs above a marble table, dissolves from its lower edge and pours into five glass flasks: the five main colors of its pixels. Lock the colors you like, swap the others, pour two of them together and slide the ratio of the mix. The result turns into glass tiles and five CSS variables ready to copy. You can use a photo of your own: it is opened in your browser only and never sent anywhere. There are no 3D models or image files; even the sample photo is a small 3D villa photographed in code.

## Controls

The scene plays a demo until you touch it. Then every step waits for you.

| Action | Result |
|---|---|
| **Extract colors** | The photo dissolves into the five flasks |
| **Your own photo**, or drop a photo on the page | The palette is read from your photo |
| Press a color card | Copies its HEX code |
| Press the lock on a card, or a flask in the **Keep** step | Locks or unlocks that color |
| **Other colors**, **Undo** | Swaps the unlocked colors, or brings the previous ones back |
| Choose two colors and move **Stream ratio** | Mixes them in the glass |
| **Set as color 5** | The mix takes the place of the fifth color |
| **Copy the CSS code** | Copies five CSS variables |
| The step names at the top | Go to any step |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Palette** (`palette.js`): a histogram and k-means in OKLab pick five clearly different colors; the same photo always gives the same palette.
- **Color math** (`color.js`): OKLab and OKLCH, mixing along the shortest hue arc like CSS `color-mix`, and paint that shows its exact HEX on screen.
- **Glass and liquid** (`glass.js`, `liquid.js`): refraction, reflections, vortexes, thick streams and drops are computed in shaders.
- **Marble table** (`marble.js`): veins, reflections of the flasks and colored patches of light.
- **Sample photo** (`villa.js`): a courtyard with a pool, built in 3D and photographed once at the start.
- **State** (`state.js`): the 3D scene, the cards and the code all read one palette.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
