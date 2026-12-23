# 22 The Train to the Cloud

[O‘zbekcha](README.uz.md)

[![The Train to the Cloud](preview.jpg)](https://lab.soddalab.uz/22-train-to-the-cloud/)

**[Open it live](https://lab.soddalab.uz/22-train-to-the-cloud/)**

A file upload drawn as a paper railway. An envelope folds itself into an orange train, and every chunk the server confirms unfolds a piece of track ahead of it. Cut the connection and the track ends in the storm; resume, and the train goes on from the same place without sending the confirmed chunks again. The file is a sample: nothing is uploaded or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the upload is yours.

| Action | Result |
|---|---|
| **Start upload**, or drag the envelope to the depot in the clouds | The envelope unfolds into a train and the upload begins |
| **Cut connection** | The train stops, and the panel shows what the server already holds |
| **Resume** | The upload goes on from the last confirmed chunk |
| **Copy link** | Copies the sample link when the whole file has arrived |
| **New file** | Folds a new envelope and starts again |

## Options

Add these to the address, for example `?quality=low&start=10`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Upload model** (`model.js`): 100 MB in 25 chunks; a confirmed chunk is never resent, a half-sent one is. Every number on the page comes from here.
- **Railway** (`rails.js`, `track.js`): each confirmed chunk unfolds the next piece of track with its column.
- **Train and envelope** (`train.js`, `envelope.js`): both are flat sheets with creases, and each crease folds on its own.
- **Paper** (`paper.js`): builds the folded faces and draws fibers and worn creases.
- **Sky** (`sky.js`): a clear and a stormy sea of clouds are computed once and blended by the state of the connection.
- **Camera** (`shots.js`): six points of view, with separate distances for upright phones.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
