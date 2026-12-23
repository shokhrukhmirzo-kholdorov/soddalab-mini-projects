# 34 The ocean under the keyboard

[O‘zbekcha](README.uz.md)

[![The ocean under the keyboard](preview.jpg)](https://lab.soddalab.uz/34-keyboard-ocean/)

**[Open it live](https://lab.soddalab.uz/34-keyboard-ocean/)**

A small code editor with a 3D keyboard next to it. Open the command palette and pick a color theme: the desert buries the keys in sand, snow covers them, and the sea rolls over them as a wave with fish and corals inside. Themes are previewed live before you save one. The editor really works: type, change the font size, duplicate a line, download the file. Nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it follows you.

| Action | Result |
|---|---|
| Ctrl+K, or **Commands** | Opens the command palette |
| Type in the palette | Filters the commands |
| ↑ ↓ | Previews another theme on the keyboard |
| Enter | Saves the theme or runs the command |
| Esc | Closes the palette and brings the saved theme back |
| Press keys on the 3D keyboard, or type on your own | Writes in the editor and presses the 3D keys |
| Drag across the keyboard | Moves it sideways |
| Font, line and file commands | Change the text size, line numbers, comments and lines; download or restore the file |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Editor** (`editor-area.js`, `panel.js`): a real text field with highlighting, line numbers and a command palette.
- **Keyboard** (`button.js`): every cap is one stretched shape, and all symbols share one texture drawn in code.
- **Wave** (`glsl.js`, `waves.js`): one formula gives the surface of the water to every material, so things get wet at the right place.
- **Glass keys** (`glass.js`, `scenery.js`): lifted keys show a tiny landscape of the chosen theme.
- **Life** (`life.js`): fish and corals share one shader, and the fish swim away when you touch the water.
- **State** (`state.js`, `theme.js`): the demo is a function of time; a visitor takes over from that point.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
