# 28 A Song Made of Sand

[O‘zbekcha](README.uz.md)

[![A Song Made of Sand](preview.jpg)](https://lab.soddalab.uz/28-song-of-sand/)

**[Open it live](https://lab.soddalab.uz/28-song-of-sand/)**

A record player in the desert that raises its own music as sand: the dunes behind the needle are the spectrum of the sound. Mark a passage with A and B, press **Loop**, and its groove bends up into a golden ring that plays round and round. Open the ring and the song goes on. The three albums are not recordings: every instrument is computed on the page while you listen. Nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a silent demo until you touch it. Press **Play** to hear the music.

| Action | Result |
|---|---|
| **Play** and **Pause**, or Space | Start and stop the music |
| **Desert**, **Valley**, **Night** | Change the album and the colors of the sand |
| **A** and **B** buttons, or keys A and B | Mark the start and the end of a passage |
| **Loop**, then **Open the loop** | Bends the passage into a ring, then lets the song go on |
| Left and right arrow keys | Move 5 seconds back or forward |
| Press the record | Puts the needle on that groove |
| **×** | Removes the marks |

## Options

Add these to the address, for example `?quality=low&start=18`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Song** (`song.js`, `instruments.js`): the score and the instruments. Every bar is computed on its own, so the song can start from any place.
- **Player** (`sound.js`, `song-worker.js`, `effects.js`): separate threads compute the bars, and the browser’s audio clock joins them without a gap.
- **Sand** (`sand.js`, `envelope.js`): the height of the sand is the spectrum of the second just played: bass outside, high notes inside.
- **Record and needle** (`record.js`, `needle.js`): shining grooves, a brass tonearm, and a needle that always stands in the groove of the current second.
- **Ring** (`ribbon.js`, `pillar.js`): the marked groove bends from a line on the record into an upright ribbon between two golden pillars.
- **State** (`state.js`, `actions.js`): the demo follows from time, a visitor’s player from the audio clock, and the two blend smoothly.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
