# 14 A Sky of Citations

[O‘zbekcha](README.uz.md)

[![A Sky of Citations](preview.jpg)](https://lab.soddalab.uz/14-sky-of-citations/)

**[Open it live](https://lab.soddalab.uz/14-sky-of-citations/)**

A table of research papers comes alive in an old library. Sheets are dealt onto the desk, copper columns rise with the number of citations, and one paper lifts its citations into the air as a constellation. A quill grows a golden seal, and the report is bound into a book you can download as an HTML file. The papers and authors are invented: nothing is sent or stored. There are no 3D models or image files; everything is generated in code.

## Controls

The scene plays a demo until you touch it. Then the table is yours.

| Action | Result |
|---|---|
| **Open the table** | Deals the sheets onto the desk |
| Press a column heading | Sorts the table; **Citations** also raises the copper columns |
| Press a status, such as **In review** | Keeps only the papers with that status |
| Press a paper | Opens its page and its constellation |
| Press a citing work | Shows the two works side by side; press again or Esc to close |
| Choose another status on the page | The quill seals the paper with it |
| **Save the report** | Binds the report into a book |
| **Download the file** | Saves the report as an HTML file |
| **Back to the table**, **Close the table** | Return one step |

## Options

Add these to the address, for example `?quality=low&start=6`.

| Option | Meaning |
|---|---|
| `quality` | `low`, `lite`, `high` or `cinema`. Phones get `low`, computers with built-in graphics get `lite`, other computers get `high`. With `low` and `lite`, and when nothing is set, the scene also adapts itself to the speed of the device. `cinema` needs a strong graphics card. |
| `start` | Skip ahead by this many seconds. |
| `lang` | `uz` shows the page in Uzbek. |

If it runs slowly, try `?quality=lite`.

## How it works

- **Data** (`data.js`, `papers.js`): works and citations form one graph, and every number comes from it.
- **State** (`state.js`): what is selected decides the stages; in the demo it comes from time, later from the visitor.
- **Sheets** (`sheets.js`, `placement.js`): all sheets are one instanced object that moves between the desk, the filter line and the sky.
- **Threads** (`threads.js`): glowing ribbons that join a paper to the works citing it.
- **Seal and book** (`seal.js`, `book.js`): a golden seal grows from a quill, then leather covers close around the report.
- **Report** (`report.js`): a standalone HTML page with the citation map drawn as SVG.
- **Shared code** (`../shared/`): the engine with adaptive quality, depth of field, bloom and color grading.

To run it on your computer, see the [main README](../README.md#run-it-on-your-computer).
