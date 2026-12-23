# 40 Carve Sound Like a Sculpture

[O‘zbekcha](README.uz.md)

[![Carve Sound Like a Sculpture](preview.jpg)](https://lab.soddalab.uz/40-voice-sculpture/)

**[Open it live](https://lab.soddalab.uz/40-voice-sculpture/)**

A sound editor in which the recording is a crystal sculpture. Open the sample or your own audio file, move two golden planes to choose a clip, listen to its ending, cut the silence away and take the clip as an MP3 on a glass cassette. Your file is opened in the browser only: it is not sent anywhere, and the original stays unchanged. The sample is generated in code and is not a real voice. There are no 3D models, images or sound files.

## Controls

The scene plays a demo until you touch it. Then the recording is yours.

| Action | Result |
|---|---|
| **Open the sample** | Grows the sculpture from the sample recording |
| **Open file**, or drop a file on the page | Opens your own audio: 1 second to 10 minutes, up to 80 MB |
| Drag a golden plane, or a handle on the strip | Moves the start or the end of the clip |
| Arrow keys on a handle | Move by 0.1 s, with Shift by 1 s; Page Up and Page Down by 5 s; Home and End to the edges |
| Play button, or Space | Plays the clip or stops it |
| **Hear the ending** | Plays the last six seconds |
| **Cut the silence** or **Cut the clip** | Removes what is outside the planes |
| **Download MP3**, or press the cassette | Saves the clip |
| **Cut again** | Goes back to the edges |

## Options

Add these to the address, for example `?quality=low&start=9`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **State** (`state.js`): the demo is a function of time; when a visitor steps in, the selection as it stands becomes theirs.
- **Signal** (`signal.js`): level, peaks and the silence at the end are measured from the samples of the recording.
- **Sculpture** (`sculpture.js`, `glass.js`): 120 glass crystals, each as tall as its piece of the recording is loud.
- **MP3** (`mp3.js`, `mp3-tables.js`, `mp3-worker.js`): an MP3 encoder written from scratch, running in a worker so the scene does not freeze.
- **Files** (`files.js`): size, type and length are checked before a file is read into memory in full.
- **Sample** (`sample.js`): the sample conversation is synthesized from vowels, consonants and pauses.
- **Shared code** (`../shared/`): the engine with adaptive quality, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
