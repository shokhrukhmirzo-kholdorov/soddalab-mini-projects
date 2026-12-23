# 19 Search Inside a Telescope

[O‘zbekcha](README.uz.md)

[![Search Inside a Telescope](preview.jpg)](https://lab.soddalab.uz/19-telescope-search/)

**[Open it live](https://lab.soddalab.uz/19-telescope-search/)**

Type two letters and planets, moons, stars and galaxies gather inside a large brass lens above a night desert. Choose one and the lens becomes a portal: you fly to Saturn and close in until its smooth rings break up into separate blocks of ice. The result then lands on a desk in an observatory as an engraved disc with facts. Values are rounded, and the view is drawn by the computer. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the search waits for you.

| Action | Result |
|---|---|
| Type in the search field, or press `/` first | Matching objects appear in the lens |
| Up and down arrows, or press an object | Choose a result |
| Enter, or press the chosen object again | Flies there |
| Slider, **+** and **−**, wheel or pinch | Moves closer or farther away |
| **Bring the result to the desk** | Shows the card with facts |
| Drag the brass ring counter-clockwise, or **Back to search** | Returns to the desert |
| `Esc` | Clears the search or goes back |
| **O‘zbekcha** at the top | Changes the language |

## Options

Add these to the address, for example `?quality=lite&start=12`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Catalog** (`catalog.js`): a small atlas with a search that accepts Uzbek and English names.
- **Bodies** (`bodies.js`, `body-shader.js`): planets, stars, galaxies and nebulae share one family of shaders.
- **Rings** (`space.js`, `ice.js`): the rings go from a smooth band to separate faceted blocks of ice.
- **Lens** (`lens.js`): a cast brass ring whose glass shows a second scene as a portal.
- **Path** (`path.js`): the flight from desert to desk is a set of pure functions of time.
- **Background work** (`background.js`): heavy materials are prepared between frames, after the page opens.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
