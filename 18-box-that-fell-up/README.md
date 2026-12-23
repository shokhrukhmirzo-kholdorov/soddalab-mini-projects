# 18 The Box That Fell Up

[O‘zbekcha](README.uz.md)

[![The Box That Fell Up](preview.jpg)](https://lab.soddalab.uz/18-box-that-fell-up/)

**[Open it live](https://lab.soddalab.uz/18-box-that-fell-up/)**

A floating warehouse has cells on its floor, walls and ceiling. Pick up the yellow box and carry it to a free cell. Turn the building by a quarter and gravity points to another side, so the box can fall sideways or straight up to the ceiling. Every move is written in a log and can be undone, and the whole warehouse folds into a cube. The cells are sample data. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the warehouse is yours.

| Action | Result |
|---|---|
| Press and hold the yellow box, then drag | Carries it; a green cell will take it |
| **Pick up the box** / **Put it back** | The same with buttons |
| **Cells** | A map of four sides; press a free cell and the box goes there |
| Round arrows, or `R` and `Shift+R` | Turn the warehouse a quarter, and gravity with it |
| **Fold to cube** / **Unfold** | Folds the building and opens it again |
| **Log** | Lists the moves; **Undo** takes the last one back |
| Swipe sideways on an empty place | Turns the warehouse too |
| Drag the folded cube | Turns it to any side; press the box cell to open the move history |
| Arrow keys on the map | Move between cells |
| `Esc` | Puts the box back or closes the card |

## Options

Add these to the address, for example `?quality=lite&start=10`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Model** (`model.js`): cells, loads, gravity and the log live in one place; the panel and the scene only read it.
- **Demo** (`film.js`): a pure function of time, so any second always gives the same frame.
- **Live mode** (`live.js`): actions change the model, and the box and camera follow smoothly.
- **Warehouse** (`warehouse.js`, `geo.js`): four sides of cells that fold into a cube piece by piece.
- **Marks** (`markers.js`): green and red rims, the falling trail and the arc between two addresses.
- **Sky** (`sky.js`): clouds are computed once in 3D and also light the scene.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
