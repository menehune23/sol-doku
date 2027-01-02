# Sol-doku spec

This file describes what Sol-doku does today, in plain terms. It must match the code. Any change to it needs the owner's approval first.

## Overview

Sol-doku is a sci-fi Sudoku game played with letters from [Sol](https://github.com/menehune23/sol), a phonetic alphabet for English. It runs in the browser as a static web app and is meant to be used as a Home Screen (bookmark) app, so it behaves like a native app rather than a web page.

## Hosting and releases

- **Production:** GitHub Pages, at https://menehune23.github.io/sol-doku/. The `gh-pages` branch holds a copy of `static/`, without the sound demo page (`sounds.html`).
- **Staging:** a Devin App at https://sudoku--uqgdkmd8.preview.devinapps.com, served by `server.py`, which serves `static/` with `Cache-Control: no-cache`. It only stays up while its Devin session is available.
- **Local:** `python3 server.py` serves `static/` on port 8011, or on `PORT` if set.
- **Versions:** staging builds are prereleases, like `1.0.24-rc.1`, and production uses plain versions, like `1.0.24`. The rc number goes up with each staging build. `tools/bump_version.sh` stamps the version into `index.html`, `sw.js`, and `version.json`: with no argument it makes the next rc, and `release` drops the rc part. Production is only updated with the owner's approval.
- **Updates:** the app checks `version.json` when it opens and each time you come back to it. If the server has a different version, it downloads the new files, saves the game, and reloads itself. It won't retry the same version within 5 minutes.
- **Offline:** after the first visit, the app keeps its files and fonts on the device, so it opens and plays without internet. Offline, the update check fails quietly and play continues.
- **Installing:** on Android, and in Chrome or Edge on a computer, the browser's menu can install the app. Once installed, it opens in its own window with its own icon.

## Screen layout

From top to bottom, the app is centered vertically on every screen:

1. **Top bar:** the SOL-DOKU title, dimmed to 75%, with the `// Level: <level>` kicker below it and the level in bold, on the left. On the right are four buttons: Pause, Settings, Reset grid, and New game. The title never wraps and shrinks to fit the room the buttons leave. The kicker stays 11 px and drops "Level:" on screens under 360 px wide.
2. **Status bar:** Time (with the best time for the level under it) and Errors (with the flawless streak for the level under it, as `Flawless N / best M`). Time and Errors hide when their settings are off, and the bar hides when both are off. When only one is shown, its best sits beside it on the same line. The time sits in a fixed-width slot for mm:ss, which widens once for hh:mm:ss, so nothing shifts as it ticks.
3. **Grid:** a 9×9 grid with thicker 3×3 box lines. While Paused or READY, corner brackets in the title's color drift in to touch the grid and back out. It takes whatever height is left and stays square.
4. **Tools:** Hint and Undo are stacked left of the keypad, and Notes and the eraser, labeled Delete, are stacked right of it. On a solved grid, the tools and keypad stay blurred behind a "Solved" overlay, like Paused, and tapping it opens Results.
5. **Keypad:** the grid's nine letters in Sol order, in a centered 3×3 pad of square keys.
6. **Footer:** the Sol guide, which shows the selected letter's Solat and an example word, like "as in **h**ot". With the Sol guide off, it shows "What is Sol?" instead. An info button next to it links to the Sol repository. A **Print this grid** link sits under the Sol guide, lined up with the left edge, dimmer than the footer and brighter than the version.
7. **Version:** shown as plain text, like `v1.0.23`, pinned to the bottom of the screen above the home bar and lined up with the right edge of the controls. It can't be tapped and doesn't block taps.

The layout is sized in rem, and the root font size scales between 16 px and 1.625 times that to fit the screen. The app is never wider than 32.5 rem.

## Grids and levels

- Every grid is generated on the device. It has exactly one solution, and its clues are placed symmetrically.
- **No guessing:** every grid can be solved by logic alone, using only the techniques its level needs. The generator only removes a clue if the grid still has exactly one solution and can still be finished that way.
- Each level adds techniques. A grid needs at least one of its level's own techniques, and it may need any mix of those and the ones below. Naked singles alone don't make a grid Hard; it also needs locked candidates or a naked pair. A Master grid needs at least two steps that use Master techniques.
- Each level has a clue minimum, so the drop in clues is spread across the levels and each is a similar step up: Easy 40, Medium 35, and Hard 32. Expert and Master have no clue minimum.
- Each grid uses nine Sol letters picked at random from the 35, shown in Sol order on the keypad.
- Generation takes up to 2.5 s, behind a "Generating grid" screen.

| Level | Description | Adds techniques |
|---|---|---|
| Easy (default) | New to Sudoku | Full house, and hidden singles in a box |
| Medium | Comfortable with the basics | Hidden singles in a row or column |
| Hard | Ready for notes | Naked singles, locked candidates, and naked pairs |
| Expert | Experienced solvers | X-Wing, hidden pairs, and naked and hidden triples |
| Master | Seasoned pattern hunters | Swordfish, Skyscraper, 2-String Kite, Y-Wing, XYZ-Wing, W-Wing, and simple coloring |

## Playing

The selected key acts as a brush. Only one brush is active at a time: one of the letters or the eraser.

- **Keys:** tapping a key selects it, and tapping it again deselects it. Cells holding the selected letter are highlighted, other letters dim. In Notes mode, cells whose notes include it get a light fill and show that note, highlighted, with a dot in place of each of their other notes.
- **Writing:** with a letter selected, tapping an empty cell writes that letter and clears that cell's notes. A filled cell is never overwritten.
- **Picking up:** with no key selected, tapping a filled cell selects that cell's letter. While a key is selected, other taps on filled cells do nothing.
- **Erasing by tap:** tapping a letter you wrote while its own key is selected erases it.
- **Eraser:** with the eraser selected, tapping a letter you wrote erases it. In Notes mode it also clears notes from empty cells. The eraser is disabled when there's nothing it could clear.
- **Tapping away:** tapping empty space outside the grid and controls deselects the key. This happens on release, and only if the finger moved 10 px or less, so a drag or scroll doesn't count.
- **Starting cells:** given letters and hinted letters can't be erased or changed.
- **Edge buffer:** where two writable cells meet, the outer 5% of each cell ignores touches, but never so much that less than 24 px responds. Touches there do nothing, so a tap between cells can't land on the wrong one. Givens, and edges next to a given or the grid border, respond all the way out. Mouse clicks use the whole cell.
- **Completed letters:** a key shows a checkmark once all nine of its letters are on the grid. With Errors on, only correct letters count.
- **Keyboard:** 1–9 select keys, Escape deselects, Backspace, Delete, or 0 toggle the eraser, N toggles Notes, H asks for a hint, and Ctrl or Cmd+Z undoes. On desktop, a right-click anywhere toggles Notes.

### Notes

- Notes mode makes the brush add or remove small notes in empty cells instead of writing letters.
- Outside Notes mode, notes are hidden, and a small triangle in the top-right corner marks each cell that has them. In Notes mode while a key is selected, cells whose notes don't include it look the same, with the default triangle:
  - **Default:** the triangle is the color of the minor grid lines.
  - **Match:** when the cell's notes include the selected letter, the triangle is white, like matched starting letters.
- With Auto-clear notes on, writing a letter, by hand or by hint, also removes it from the notes in its row, column, and 3×3 box.

### Undo

- Undo steps back through every letter and note change in the current grid, and a new grid starts with none. The cells it changed glow briefly.
- Undo selects the key of the letter or note it adds or removes, and turns Notes mode on for a note or off for a letter. When it changes several letters' notes at once, no key is selected.
- Undo is disabled when there's nothing to undo and on a solved grid.

### Hints

- A hint fills one cell with its correct letter and selects that letter.
- Wrong letters get corrected first. Otherwise, the hint picks a cell that can be solved next by logic from the correct letters, or the most constrained open cell if none can.
- If the selected letter fits one of those cells, the hint uses it.
- Each grid allows 3 hints. Three dots in place of the Hint icon show them, and each used hint dims one. Tapping Hint asks "Use a hint?" first, like Reset grid. Once all 3 are used, the button is disabled. Reset grid gives them back.
- A hint can't be used to set a best time, and solving with one ends the flawless streak for that level.

### Errors

- Writing a wrong letter counts as an error, even with the Errors setting off.
- With Errors on, wrong letters show in red with stripes, and the mistake sound plays.
- An error ends the flawless streak for that level if the grid is solved with it. Resetting the grid first keeps the streak.

### Timer

- The timer counts while you play. It stops while the app is paused or in the background, while a dialog is open, while a grid is being generated, and once the grid is solved.
- It shows mm:ss, and hh:mm:ss after an hour, with zero padding. It stops at 99:59:59.

## Solving

- When every cell is correct, the solved sound plays as a 2.8 s rising sweep. It swells to its loudest at 2 s. The grid's glow rises gradually from its dimmest point to full with it, then pulses slowly. Pausing freezes the glow, and continuing picks it up where it was.
- On a solved grid, tapping a letter highlights its matches, and tapping it again clears them. Hint, Undo, Notes, and the eraser are unavailable.
- The results dialog opens 3 s after solving. It shows the level, time, previous best, hints used, errors, the flawless streak, even at 0, and the best flawless streak. A new record pulses on Time and gets a "New best" chip after its label. A new best streak does the same on the flawless streak, and the best flawless streak row is hidden. Errors pulses when it's 0. If Timer is off at the solve, Time and Previous best are left out.
- The results title is always "Grid solved!". If hints were used, the results say "Hints used — time record disabled, flawless streak reset". If Timer was off, it leaves out "time record disabled".
- Sparks rise from the top edge of the results, each with a soft tick panned to where it leaves. Flawless solves keep sparking while the results are open, and other solves get a 1 s burst. Closing the results stops new sparks, but those already flying finish. Sparks stay sharp above the results if they're reopened quickly.
- The results have New game, which opens the level picker, and View grid, which closes them. "Solved · View results" opens them again.

### Records and streaks

- Each level has a best time, in whole seconds. A solve sets it only if Timer was on, it used no hints, and it beat the old best.
- Each level has a flawless streak, which goes up with each solve that has no errors and no hints. A solve with errors or hints resets it to 0.
- Each level has a best flawless streak, the highest flawless streak it has reached. Resets don't lower it.

## New game and Reset

- **New game:** opens a level picker that shows each level's best time and flawless streak, with the best streak after it as `/ best M`. The current grid's level starts selected and is scrolled into view. Generate grid starts a new grid at the chosen level.
- **Reset grid:** asks "Reset grid?" first. Reset clears your letters, notes, hints, errors, and time, and keeps the same starting grid.
- **Power cycle:** both play the reset sound while the grid collapses to a scan line and powers back on.
- **Clean slate:** both start with no key selected, the eraser off, and Notes off.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Color | Oxide | Sets the accent color: Oxide, Dune, Phosphor, Aurora, Ion, Nebula, Flare, or Lunar |
| Sound | On | Plays sound effects |
| Volume | 100% | Sets sound volume, from 5% to 100% in 5% steps. The whole row responds to a drag, not just the thumb |
| Timer | On | Shows the elapsed time |
| Errors | On | Marks wrong letters in red |
| Auto-clear notes | Off | Removes placed letters from notes |
| Sol guide | On | Shows the selected letter's Solat |

**Clear settings / data**, at the very bottom of Settings, erases everything the app stores: the game, settings, color, level, best times, and streaks. It takes two presses. The first press shows "Press again to clear" for 3 s, and a second press in that time clears everything and restarts on the READY screen.

## Print

- **Print this grid** opens a dialog with Print grid, Print solution, and Close, and the note "Opens PDF in a new tab".
- Each print button makes a one-page grayscale portrait PDF with the game's fonts embedded. Its name is unique to the grid and level, like `sol-doku-easy-k3x9q2.pdf`.
- **Where it opens:** on iPhone and iPad, in every browser and the Home Screen app, the PDF goes to the share sheet, which can print or save it. Elsewhere it opens in a new tab.
- **Content:** Print grid shows only the starting clues, and Print solution shows the whole grid, with starting clues in black and added letters in gray. Print ignores any letters or notes you've added.
- The grid's nine letters are listed below it in Sol order, each with its Solat and example word, with the sound in bold. Letters are centered in their cells at the app's size, and menehune23.github.io/sol-doku runs along the bottom.
- To the legend's right, a cut-corner box with a light gray border shows "// How to play" in Share Tech Mono, then "Fill every row, column, and 3×3 box with all nine symbols." in lighter regular Chakra Petch. It has a fixed width and lines up with the grid's right edge, so it's the same size and in the same place on every grid.

## Pause and READY

- **Pause button:** pauses the game, just like leaving.
- **Leaving the app:** leaving pauses the game, whether or not the grid is solved. It closes any open dialog right away, without its sound.
- **Paused screen:** everything else is dimmed, and the grid is blurred and dimmed less, with "PAUSED" and "Press anywhere to continue" centered over it.
- **READY screen:** when there's no saved game and the app makes the first grid on its own, it starts on a READY screen instead. It shows "READY", then "Fill every row, column, and 3×3 box with all nine symbols", then "Press anywhere to start".
- **Continuing:** any press or key continues. That press only continues the game and doesn't act on anything under it, which lets it wake the audio before any other sound plays. The screen fades out in 0.2 s.
- **Reloading:** a paused or READY screen stays up if the app reloads.
- **Results:** the results reopen after you continue only if they were showing when you left, or if they hadn't come up yet. Other dialogs stay closed.

## Dialogs

- Dialogs are bottom sheets: New game, Reset grid, Hint, Settings, Print, and Results.
- They open and close in 0.2 s with matching sounds, and blur and dim everything behind them.
- **Closing:** you can close a sheet by swiping it down, tapping its grabber, tapping outside it, pressing Escape, or using its own buttons. Tapping outside only closes it if the press also started outside.
- **Scrolling:** a sheet's content scrolls when it doesn't fit, with soft fades at its edges.

## Sounds

- All sounds are made live with Web Audio, with no audio files. `sfx.js` holds them, and the game and the sound demo page both use it.
- **Sounds:** clicks up and down for buttons and toggles, clacks for keys, write and erase for letters and notes, letter erase, undo, hint, mistake, dialog open and dismiss, reset, solved, and spark ticks.
- **Variation:** each sound varies a little in pitch (±10%) and level (±25%), so repeats don't sound identical.
- **Overlapping sounds:** when one action sets off several sounds, only the most important plays. Dialog sounds layer with button clicks.
- **Timing:** a press plays the sound its release will make, so sounds are never late. Sounds more than 400 ms late are dropped.
- **Backgrounding:** the audio shuts down when you leave the app and restarts on the next press. It doesn't interrupt other audio, like music.
- **Sound demo page:** `sounds.html` plays every sound and has level sliders for tuning. It's on staging only.

## Native-app behavior

- **No page behavior:** there's no text selection, callout menu, dragging, rubber-band scrolling, or pull to refresh.
- **Release to act:** buttons act when you release them, not on the browser's delayed click. A press that turns into a scroll is canceled.
- **Debounce:** a second press on the same control within 120 ms of releasing it is ignored.
- **Held look:** keys and Notes show a held look while pressed, for at least 110 ms.
- **Open dialogs:** while a dialog is open, the page behind it can't scroll.
- **Home Screen sizing:** as a full-screen Home Screen app on iPhone or iPad, it sizes itself to the full screen. iPad Split View and Stage Manager windows size it to the window.

## Accessibility

- **Touch targets:** every control is at least 44 px tall and wide, except the color swatches in Settings and the info button next to the Sol guide. Grid cells share the screen width, so they can be narrower. Keys are 40 px squares. Their symbols match the size of the grid's symbols, up to 14 px. The grid shrinks to fit short screens, so the page never scrolls.
- **Text size:** text is at least 11 px.
- **Contrast:** text has at least 4.5:1 contrast with its background (WCAG AA), except on disabled controls, on unmatched letters and notes while a key is selected, and on the version number.
- **Zoom:** pinch zoom works, but double-tap zoom doesn't.
- **Reduced motion:** if reduced motion is on, animations and sparks are turned off.
- **Screen readers:** the icon-only buttons have spoken names, such as "Pause" and "Settings".

## Saved data

Everything is saved in the browser's local storage, under keys that start with `sudoku.`:

| Key | Contents |
|---|---|
| `sudoku.v1` | The current game, including the selected key, eraser, Notes mode, and paused or READY state |
| `sudoku.settings` | Settings |
| `sudoku.hue` | Color |
| `sudoku.level` | Last level played |
| `sudoku.best` | Best time per level |
| `sudoku.streak` | Flawless streak per level |
| `sudoku.streakBest` | Best flawless streak per level |
| `sudoku.soundLevels` | Sound demo page levels |

## Files

| File | Purpose |
|---|---|
| `static/index.html` | Page markup and dialogs |
| `static/style.css` | All styling and animation |
| `static/app.js` | Game logic, input, dialogs, timer, pause, and updates |
| `static/sudoku.js` | Grid generation, solving, and grading |
| `static/sfx.js` | Synthesized sounds |
| `static/print.js` | Builds the print PDF |
| `static/solat.js` | Each letter's Solat and example word |
| `static/pdffonts.js` | Fonts embedded in the PDF, generated by `tools/make_pdf_fonts.py` |
| `static/sol.js` | Sol letter shapes, generated by `tools/make_sol.py` from the Sol font |
| `static/sounds.html` | Sound demo page |
| `static/version.json` | Current version, used for updates |
| `static/sw.js` | Service worker that keeps the app on the device for offline play |
| `static/manifest.webmanifest` | App name, icons, and full-screen mode for installing |
| `static/icon-*.png` | Install icons |
| `static/fonts/` | The Chakra Petch and Share Tech Mono fonts the app uses, and the Sol font |
| `server.py` | Local and staging server |
| `tools/bump_version.sh` | Version stamping |
| `icon/render.py` | Builds the Home Screen icon into `index.html`, and the install icons |
