import pytest

import life

# Generations until each built-in pattern repeats, and how far (rows, columns) it moved
PATTERN_CYCLES = [
    ("block", 1, (0, 0)),
    ("beehive", 1, (0, 0)),
    ("loaf", 1, (0, 0)),
    ("toad", 2, (0, 0)),
    ("pentadecathlon", 15, (0, 0)),
    ("glider", 4, (1, 1)),
    ("lightweight spaceship", 4, (0, 2)),
    ("middleweight spaceship", 4, (0, 2)),
    ("heavyweight spaceship", 4, (0, 2)),
]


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


@pytest.mark.parametrize("index, cycle", list(enumerate(PATTERN_CYCLES)), ids=[c[0] for c in PATTERN_CYCLES])
def test_built_in_pattern_repeats(index, cycle):
    _, period, (rows, cols) = cycle
    start = {(35 + y, 50 + x) for x, y in life.PATTERN_SHAPES[index]["shape"]}

    assert evolve(start, period) == {(r + rows, c + cols) for r, c in start}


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
