import json
from pathlib import Path

import pytest

import life

# Known results, also used by the tests of the web version
KNOWN = json.loads((Path(__file__).resolve().parents[2] / "tests/known-results.json").read_text())


def empty_board():
    return [[life.CELL_DEAD] * life.CELLS_COLUMNS for _ in range(life.CELLS_ROWS)]


def board_with(alive):
    cells = empty_board()
    for row, col in alive:
        cells[row][col] = life.CELL_ALIVE
    return cells


def alive_in(cells):
    return {(r, c) for r, row in enumerate(cells) for c, cell in enumerate(row) if cell == life.CELL_ALIVE}


def evolve(alive, generations=1):
    cells = board_with(alive)
    for _ in range(generations):
        life.simulate_evolution(cells)
    return alive_in(cells)


def test_lonely_cell_dies():
    assert evolve({(10, 10)}) == set()


def test_blinker_turns():
    assert evolve({(10, 9), (10, 10), (10, 11)}) == {(9, 10), (10, 10), (11, 10)}


def test_crowded_cell_dies():
    plus = {(10, 10), (9, 10), (11, 10), (10, 9), (10, 11)}
    assert (10, 10) not in evolve(plus)


@pytest.mark.parametrize("known", KNOWN["patterns"], ids=lambda known: known["name"])
def test_known_pattern_repeats(known):
    start = {(35 + r, 50 + c) for r, c in known["cells"]}
    rows, cols = known["shift"]

    assert evolve(start, known["period"]) == {(r + rows, c + cols) for r, c in start}


def test_built_in_patterns_are_the_known_ones():
    built_in = [sorted([y, x] for x, y in pattern["shape"]) for pattern in life.PATTERN_SHAPES]
    assert built_in == [known["cells"] for known in KNOWN["patterns"]]


def test_crowded_board_matches_known_result():
    soup = KNOWN["soup"]
    end = evolve({tuple(cell) for cell in soup["start"]}, soup["generations"])
    assert end == {tuple(cell) for cell in soup["end"]}


def test_random_start_adds_cells():
    cells = empty_board()
    life.generate_random_cells(cells)
    assert alive_in(cells)


def test_lonely_corner_cell_dies():
    assert evolve({(0, 0)}) == set()


def test_opposite_edges_are_joined():
    last = life.CELLS_ROWS-1
    assert evolve({(0, 9), (0, 10), (0, 11)}) == {(last, 10), (0, 10), (1, 10)}


def test_glider_crosses_the_corner_and_survives():
    glider = {(60 + y, 60 + x) for x, y in life.PATTERN_SHAPES[5]["shape"]}
    assert len(evolve(glider, 400)) == 5
