# Improvements

Every idea for this project, chosen or not. Ideas are never deleted; only their status changes.

**Statuses:** proposed, chosen, in progress, done, rejected (with the reason).

**Project goal (2026-12-29):** a portfolio piece, a fun personal toy and something real visitors can use. No deadline, free tools and hosting only, best technology for the job. The original idea was simply to make the game.

**How the evidence was gathered:** the bugs were reproduced by running `main.py` in a real window with pygame-ce 2.5.9 on Python 3.14, or in a scripted test without a window.

## Vincenzo's ideas

### 1. Correct the errors
- **Status:** done
- **Now:** The game crashes when more than 1,500 cells are alive (`main.py:160`) and when a drag reports a position past the right or bottom edge (`main.py:132`). Border cells never change, so gliders get stuck there (`main.py:99`). A click without movement does nothing and fast drags leave gaps (`main.py:179-185`). The generation number is one ahead of the board shown (`main.py:189-195`). One drawing call receives a row and column where it expects pixels (`main.py:133`).
- **After:** Each bug is fixed and has a test that would catch it if it came back.
- **Difficulty:** Easy. **Impact:** High.
- **Risks:** Fixing the border means choosing what lies beyond the edge. The suggestion is to join opposite edges (see idea 9).

### 2. Improve it and leave it perfect
- **Status:** done
- **Now:** The game is a working first version, and "perfect" has no clear finish line.
- **After:** "Perfect" means the chosen ideas are finished, no known bugs remain, the automated checks pass, it works on phones and with a keyboard, and the documentation matches the code.
- **Difficulty:** Medium. **Impact:** High.
- **Risks:** Without a definition like this one, the work would never end.

### 3. Make it a web page
- **Status:** done
- **Now:** Playing requires Python, pygame and a terminal.
- **After:** The game opens from a link. The suggestion is to rewrite it in TypeScript (JavaScript with error checking), built with Vite (a tool that prepares web pages for publishing), drawn on an HTML canvas, with no interface framework.
- **Alternative:** pygbag converts pygame code to run in a browser. It reuses the Python code, but the first load is heavy, and phone controls, accessibility and page design are much harder.
- **Difficulty:** Medium. **Impact:** High.
- **Risks:** The rules would exist in both Python and TypeScript. Testing both against the same known patterns keeps them in agreement.

### 4. Publish it
- **Status:** done
- **Now:** Only the source code is public.
- **After:** The page is hosted for free on GitHub Pages, probably at `vinpalonsky.github.io/game-of-life`, and updates itself when `main` changes.
- **Difficulty:** Easy. **Impact:** High.
- **Risks:** Depends on idea 3. Pushing, merging and turning on hosting each need Vincenzo's approval. Hosting can be turned off again.

## Python version and structure

### 5. Separate the rules from the window
- **Status:** done
- **Now:** Importing `main.py` immediately opens a window (`main.py:67-68`), which makes the rules hard to test.
- **After:** The rules live in their own file, and the window code only draws and reads input.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Tests should cover the current behavior first.

### 6. Switch to pygame-ce
- **Status:** done
- **Now:** `requirements.txt` asks for pygame 2.6.1, which has no ready-made package for Python 3.14.
- **After:** It uses pygame-ce, a maintained variant that has one. The game code already ran with it unchanged.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** pygame and pygame-ce must not be installed together.

### 7. Keep the Python game as the original
- **Status:** done
- **Now:** The Python game is the whole project, at the top of the repository.
- **After:** The fixed Python game moves to `python/`, and the web version becomes the main project. This shows how the project evolved.
- **Alternative:** Remove the Python version and leave it only in the git history.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Two versions to maintain. The Python one should receive fixes only, not new features.

## Simulation

### 8. Larger board with pan and zoom
- **Status:** done
- **Now:** The board is fixed at 100 by 75 cells in an 800 by 600 window (`main.py:4-21`).
- **After:** The board is much larger, and visitors can move around it and zoom.
- **Difficulty:** Medium. **Impact:** High.
- **Risks:** It affects drawing, touch and sharing, so it is cheaper to build at the start than to add later.

### 9. Choose how edges behave
- **Status:** done
- **Now:** The border is frozen.
- **After:** Opposite edges join by default, so a glider leaving on the right returns on the left. A setting offers walls, where everything outside is dead.
- **Difficulty:** Easy. **Impact:** Medium.

### 10. Other rule sets
- **Status:** chosen (2026-12-29; plan waiting for approval)
- **Now:** Only Conway's rules exist (`main.py:110-117`).
- **After:** Visitors can pick known variants, such as HighLife or Day & Night, or write their own birth and survival numbers.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Some rule sets flash the whole screen, so they need the protection in idea 27.
- **Measured:** From a random start, Seeds changes 42% of all cells every generation and Replicator 50%, against 5% for Conway's rules. A test rule with births at 0 neighbors changed 82%.
- **Plan:** The rules menu offers Conway, HighLife, Day & Night, Seeds, Life without Death, Maze and custom numbers. The rule travels with saved boards, links and RLE files, and older links still open as Conway's. Rules with births at 1 or 2 neighbors lower the speed to 4 generations per second when chosen, which visitors can raise. Births at 0 neighbors are refused. The Python game keeps Conway's rules only.

### 11. Run the simulation in the background
- **Status:** proposed (left for later)
- **Now:** Calculating and drawing share one loop (`main.py:159-204`).
- **After:** In the browser, a Web Worker (a background thread) does the calculation, so buttons stay responsive.
- **Difficulty:** Medium. **Impact:** Low.
- **Risks:** Only worth doing if measurements show that large boards make the page slow.

## Features

### 12. Speed, single step and reset
- **Status:** done
- **Now:** Space starts and stops the game at a fixed 30 generations per second.
- **After:** There is a speed slider, a button to advance one generation, and a reset that returns to the drawing the run started from.
- **Difficulty:** Easy. **Impact:** High.

### 13. Undo and step back
- **Status:** proposed (left for later; a cleared or replaced board can already be brought back with Undo)
- **Now:** Pressing C or R destroys a drawing for good.
- **After:** Drawing and clearing can be undone, and recent generations can be replayed backwards.
- **Difficulty:** Medium. **Impact:** Medium.
- **Risks:** The history needs a limit to control memory use.

### 14. Pattern library
- **Status:** done
- **Now:** Nine unnamed patterns exist only as random starting pieces (`main.py:27-64`).
- **After:** Visitors browse named patterns with previews and place, rotate or flip them. New additions could include glider guns.
- **Difficulty:** Medium. **Impact:** High.

### 15. Import and export patterns
- **Status:** done
- **Now:** Boards cannot leave the game.
- **After:** The game reads and writes RLE, the text format most Game of Life sites and programs use.
- **Difficulty:** Medium. **Impact:** Medium.
- **Risks:** Imported text must be checked and limited in size.
- **Plan:** A new file, `src/rle.ts`, reads and writes the format, with tests written first. The menu gets an "Import a pattern" window that accepts pasted text or a file, then offers to place it on the current board or open it as a new one. Export copies the living cells as text or downloads an `.rle` file. Patterns for other rules, larger than the board or damaged are refused with an explanation.

### 16. Share a board with a link
- **Status:** done
- **Now:** There is no way to show someone a creation.
- **After:** A button copies a link that contains the board, so no server is needed.
- **Difficulty:** Medium. **Impact:** High.
- **Risks:** Links have a practical length limit. Very large boards would need idea 15.

### 17. Save boards on the device
- **Status:** done
- **Now:** Closing the game loses everything.
- **After:** The last board returns automatically, and favorites can be saved in the browser.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Clearing browser data deletes them.

### 18. Better random starts
- **Status:** done
- **Now:** Up to 20 known patterns are placed at random, and those that do not fit are silently skipped (`main.py:135-148`). The start is never truly random.
- **After:** Visitors choose between scattered patterns and random cells, control the density, and can repeat a start using its number.
- **Difficulty:** Easy. **Impact:** Medium.

### 19. Statistics and stability detection
- **Status:** proposed (left for later)
- **Now:** Only the generation and population numbers are shown.
- **After:** A small population chart is added, and the game announces when the board is stable or repeating.
- **Difficulty:** Medium. **Impact:** Medium.

### 20. Export images and animations
- **Status:** proposed (left for later)
- **Now:** Sharing visuals requires a screen recording, like the one in the README.
- **After:** A button saves a picture or a short animation.
- **Difficulty:** Medium. **Impact:** Medium.

### 21. Optional sound
- **Status:** proposed (left for later)
- **Now:** The game is silent.
- **After:** Births create soft notes, turned off by default.
- **Difficulty:** Medium. **Impact:** Low.

## Look and ease of use

### 22. A distinctive visual design with themes
- **Status:** done
- **Now:** White cells on black, with the numbers drawn over the top-left cells (`main.py:195-199`).
- **After:** The page has its own identity, separate controls, and light and dark themes.
- **Difficulty:** Medium. **Impact:** High.

### 23. Color cells by age, with fading trails
- **Status:** done
- **Now:** All cells share one color that turns red as the population grows. At a normal start of about 160 cells the change is only about 11 percent, so it is barely visible.
- **After:** New, old and recently dead cells look different, which makes movement easy to follow.
- **Difficulty:** Easy. **Impact:** High.
- **Risks:** The colors must also work for color-blind visitors.

### 24. Complete drawing tools and touch support
- **Status:** done (tested with simulated touch; a check on a real phone is pending)
- **Now:** Drawing only works by dragging, and erasing requires the right mouse button, which phones lack.
- **After:** There are pen, eraser and move tools, with smooth lines, and two fingers zoom and move the board.
- **Difficulty:** Medium. **Impact:** High.
- **Risks:** Needs testing on a real phone.

### 25. Shortcuts and a help panel
- **Status:** done
- **Now:** Nothing on screen explains the keys, and the README omits the mouse and Esc.
- **After:** The existing keys (Space, R and C) still work, more are added, and a panel lists them.
- **Difficulty:** Easy. **Impact:** Medium.

### 26. A welcoming first visit
- **Status:** done
- **Now:** The game opens paused, with no explanation.
- **After:** An attractive pattern is already moving, and a short, skippable guide teaches the rules through play.
- **Difficulty:** Medium. **Impact:** High.

## Accessibility

### 27. Usable by everyone
- **Status:** done
- **Now:** Drawing requires a mouse, and patterns can flicker at 30 changes per second, which may be uncomfortable or unsafe for people sensitive to flashing.
- **After:** The board can be edited with the keyboard, controls work with screen readers, contrast is sufficient, the default speed is gentle, and the device's reduced-motion setting is respected.
- **Difficulty:** Medium. **Impact:** High.

### 28. More than one language
- **Status:** proposed (left for later)
- **Now:** All text is in English.
- **After:** The page offers other languages, chosen by Vincenzo.
- **Difficulty:** Easy. **Impact:** Low.
- **Risks:** Every future text needs translating.

## Quality and security

### 29. Automated tests
- **Status:** done
- **Now:** There are none.
- **After:** Tests check the rules with known patterns, the reported bugs, and the main actions in a real browser.
- **Difficulty:** Medium. **Impact:** High.

### 30. Automatic checks on GitHub
- **Status:** done
- **Now:** Nothing checks a change before it reaches `main`.
- **After:** GitHub Actions (free automation for public repositories) runs the tests on each change, and only publishes if they pass.
- **Difficulty:** Easy. **Impact:** High.
- **Risks:** Depends on idea 29.

### 31. Private and safe by default
- **Status:** done (Vincenzo still needs to revoke the old token on GitHub)
- **Now:** A GitHub token was stored in the local `origin` address. The address was cleaned on 2026-12-29, and no token was found in the git history. Vincenzo still needs to revoke the token on GitHub.
- **After:** The page has no trackers or outside scripts, shared links and imports are validated, and GitHub's secret scanning is confirmed to be on.
- **Difficulty:** Easy. **Impact:** Medium.

### 32. Install it and play offline
- **Status:** done
- **Now:** The game cannot be added to a phone.
- **After:** The page can be installed like an app and works without internet.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Visitors can see an old version until the page updates itself.

## Documentation and repository

### 33. Rewrite the README
- **Status:** done
- **Now:** Setup covers only Windows, some controls are missing, and the clone link uses an old username.
- **After:** It starts with the live link and a current image, then covers controls, setup on each system, and how the project works.
- **Difficulty:** Easy. **Impact:** High.

### 34. Add a license
- **Status:** done
- **Now:** Without a license, others have no clear permission to reuse the code.
- **After:** The MIT license lets anyone reuse it while keeping the credit.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Permission already given for a published version cannot practically be taken back.

### 35. Tidy the GitHub page
- **Status:** done
- **Now:** The description calls it a "terminal" game although it opens a window, and the `RandomCells` branch contains nothing that `main` lacks.
- **After:** The description, link and topics are correct, and the old branch is removed.
- **Difficulty:** Easy. **Impact:** Low.
- **Risks:** Changing the page and deleting the branch each need approval.

## Bigger moves

### 36. Puzzle mode
- **Status:** proposed (left for later)
- **Now:** There is no goal, only free play.
- **After:** Levels set challenges, such as hitting a target using five cells.
- **Difficulty:** Hard. **Impact:** High.
- **Risks:** Good levels take time to design. It should wait until the main game is solid.

### 37. Two-player mode
- **Status:** proposed (left for later)
- **Now:** All cells belong to one color.
- **After:** Two colors compete for the board on the same device.
- **Difficulty:** Hard. **Impact:** Medium.
- **Risks:** It needs different rules. Online play would need a server, which conflicts with keeping it simple.

### 38. Truly infinite board
- **Status:** proposed (left for later)
- **Now:** The board has fixed limits.
- **After:** Patterns can grow in any direction, and a specialized method called HashLife can jump millions of generations ahead.
- **Difficulty:** Hard. **Impact:** Medium.
- **Risks:** It replaces the engine from idea 8 and complicates cell ages (idea 23). Few visitors would notice the difference.

### 39. Run on the graphics card
- **Status:** proposed (left for later)
- **Now:** The processor calculates each cell.
- **After:** The graphics card simulates millions of cells at once.
- **Difficulty:** Hard. **Impact:** Medium.
- **Risks:** It is harder to test and conflicts with idea 38. It is unnecessary at normal board sizes.

### 40. Test in Firefox and Safari
- **Status:** proposed
- **Now:** The automatic browser tests only use Chrome, on a computer and on a simulated phone.
- **After:** The same tests also run in Firefox and in WebKit, the engine behind Safari.
- **Difficulty:** Easy. **Impact:** Medium.
- **Risks:** Checks on GitHub take longer, and both browsers need downloading.

## Plan for the chosen ideas

**Status:** done and published on 2026-12-29. All work happens on the branch `improve-and-web`, one idea at a time, with small commits.

1. **Python game (29, 5, 1, 9, 6, 7):** Write tests for the current behavior, separate the rules from the window, fix each bug with its own test, join the edges, switch to pygame-ce, and move the game to `python/`.
2. **Web foundation (3, 8, 9, 29):** Build the TypeScript rules and check them against the same patterns as Python. Add a 512 by 320 board on a canvas, with pan, zoom and an edge setting.
3. **Playing (24, 12, 25, 14, 18, 17, 16):** Add drawing tools and touch, speed, step and reset, shortcuts and help, the pattern library, random starts, saving, and share links.
4. **Look and welcome (22, 23, 27, 26):** Add the visual design with light and dark themes, colors by age with trails, accessibility, and the first-visit guide.
5. **Ready to publish (32, 31, 30, 34, 33):** Add offline play, privacy and input checks, automatic GitHub checks, the MIT license and the new README.
6. **Going public (4, 35, 2):** After separate approval, push, open a pull request, merge, turn on GitHub Pages, correct the GitHub description and delete the `RandomCells` branch. Then do a final check of the live page.

**Decisions:** no interface framework; the board in a share link stays in the part of the address that browsers do not send to the server; tests cover damaged links, full or blocked browser storage, rotating a phone and returning to a hidden tab.
