# 23 The City Under the Diode

[O‘zbekcha](README.uz.md)

[![The City Under the Diode](preview.jpg)](https://lab.soddalab.uz/23-city-under-the-diode/)

**[Open it live](https://lab.soddalab.uz/23-city-under-the-diode/)**

A video player for an electronics lesson, except that the picture is a live 3D scene. The lesson starts on a workbench with a small circuit board, then the camera goes down between the parts and the board becomes a night city with a green diode as its lighthouse. A bookmark is a red satin ribbon tied to that second. The lesson is a sample, and bookmarks stay on the page only. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then it works like a normal player.

| Action | Result |
|---|---|
| **Play** and **Pause**, or Space | Runs or stops the lesson |
| Choose a chapter, or **Next chapter** | Jumps to that part of the lesson |
| **Playback speed** | Changes the speed of the lesson |
| Left and right arrow keys | Five seconds back or forward |
| **Bookmark**, or the B key | Opens a note for the current second; **Save** ties the ribbon |
| Press a bookmark | Returns to its second |
| The cross on a bookmark | Deletes it |
| **Turn music on** | Plays quiet chords; the sound is off by default |

## Options

Add these to the address, for example `?quality=low&start=12`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Two clocks** (`time.js`, `state.js`): one clock runs the demo, the other is the time of the lesson, and seeking only moves the second one.
- **Board and city** (`board.js`, `city.js`): the same geometry is used for both; copper traces rise into arched streets.
- **Materials** (`materials.js`): one value turns every surface from circuit board to night city.
- **Diode** (`diode.js`, `lighthouse.js`): an epoxy dome with the crystal, legs and beams of light, on a building that stays hidden in the board view.
- **Ribbon** (`ribbon.js`): red satin that wraps the dome and stretches to a far street.
- **Player** (`panel.js`): real HTML buttons, timeline and lists that work from the keyboard.
- **Music** (`sound.js`): calm chords made in the browser, played only after you press the button.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
