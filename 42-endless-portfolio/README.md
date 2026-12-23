# 42 Endless Portfolio

[O‘zbekcha](README.uz.md)

[![Endless Portfolio](preview.jpg)](https://lab.soddalab.uz/42-endless-portfolio/)

**[Open it live](https://lab.soddalab.uz/42-endless-portfolio/)**

An architect’s portfolio is a museum of arches over a blue pool, with one project in every arch. Open a project, write a new title right on its brass plaque and see how the letters, the frame and the picture adapt. Switch between the wide view, the phone view and both side by side to check how the title wraps. A draft is kept only in your own browser, nothing is sent. The projects are samples. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it.

| Action | Result |
|---|---|
| Press an arch, or a project in the list | The camera goes to that project |
| Double-click the plaque, or **Edit title** | The title can be edited in place |
| **Enter** or **Done**, **Esc** or **Cancel** | Keeps or drops the new title |
| **Wide**, **Phone**, **Side by side** | Shows the title in that layout |
| **Arch width**, or the edges of the arch | Makes the frame wider or narrower |
| **Save draft** | Keeps your titles in this browser |
| **Clear**, then **Undo** | Removes the draft, or brings it back |
| **Projects** | Back to the museum |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Title** (`writing.js`): one calculation measures the text, breaks the lines, fits the font and engraves the letters for every view.
- **Frame** (`frame.js`, `shape.js`): the gilded molding changes smoothly from an arch to a phone.
- **Pictures** (`photo.js`): every project is a small 3D scene drawn through the window of its frame.
- **Museum** (`museum.js`, `pool.js`): one bay of arches is repeated without end over water with caustics.
- **State** (`state.js`): demo time, the title, the view and the draft; a damaged draft is ignored.
- **Panel** (`panel.js`, `panel-parts.js`): real HTML controls and a text field that lies exactly on the plaque.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
