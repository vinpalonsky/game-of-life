import pygame
import pytest

import main as game


def key(k):
    return pygame.event.Event(pygame.KEYDOWN, key=k)


def press(x, y, button=1):
    return pygame.event.Event(pygame.MOUSEBUTTONDOWN, pos=(x, y), button=button)


def drag(x, y, buttons=(1, 0, 0), rel=(0, 0)):
    return pygame.event.Event(pygame.MOUSEMOTION, pos=(x, y), rel=rel, buttons=buttons)


CLEAR = key(pygame.K_c)
SPACE = key(pygame.K_SPACE)


@pytest.fixture
def play(monkeypatch):
    """Run the real game with one list of events per frame. Returns what each frame showed."""
    def run(*frames):
        pending = list(frames)
        shown = []

        def next_events():
            return pending.pop(0) if pending else [pygame.event.Event(pygame.QUIT)]

        def record(surface, font, generation, population):
            background = pygame.Color(game.BACKGROUND_COLOR)
            alive = {
                (row, col)
                for row in range(game.CELLS_ROWS)
                for col in range(game.CELLS_COLUMNS)
                if surface.get_at((col*game.CELL_WIDTH+1, row*game.CELL_HEIGHT+1)) != background
            }
            shown.append((generation, population, alive))

        monkeypatch.setattr(game.pygame.event, "get", next_events)
        monkeypatch.setattr(game, "draw_status", record)
        game.main()
        return shown[:len(frames)]
    return run


def test_opens_paused_with_cells(play):
    first, second = play([], [])
    assert first == second
    assert first[1] == len(first[2]) > 0


def test_clear_empties_the_board(play):
    assert play([CLEAR]) == [(0, 0, set())]


def test_drag_draws_and_right_drag_erases(play):
    drawn, erased = play([CLEAR, drag(80, 40)], [drag(80, 40, (0, 0, 1))])
    assert drawn == (0, 1, {(5, 10)})
    assert erased == (0, 0, set())


def test_click_without_moving_draws_one_cell(play):
    assert play([CLEAR, press(80, 40)]) == [(0, 1, {(5, 10)})]


def test_right_click_erases(play):
    assert play([CLEAR, drag(80, 40)], [press(80, 40, button=3)])[1] == (0, 0, set())


def test_wheel_does_not_draw(play):
    assert play([CLEAR, press(80, 40, button=4)]) == [(0, 0, set())]


def test_fast_drag_leaves_no_gaps(play):
    [(_, _, alive)] = play([CLEAR, press(0, 40), drag(400, 40, rel=(400, 0))])
    assert alive == {(5, col) for col in range(51)}


@pytest.mark.parametrize("pos", [(800, 300), (300, 600), (-1, 300), (300, -20)])
def test_drag_outside_the_window_is_ignored(play, pos):
    assert play([CLEAR, drag(*pos)]) == [(0, 0, set())]


def test_crowded_board_does_not_crash(play):
    paint = [drag(col*8, row*8) for row in range(16) for col in range(100)]
    frames = play([CLEAR, *paint], [])
    assert frames[1][1] == 1600


def test_generation_matches_the_board_shown(play):
    blinker = [drag(72, 80), drag(80, 80), drag(88, 80)]
    before, after = play([CLEAR, *blinker], [SPACE])
    assert before == (0, 3, {(10, 9), (10, 10), (10, 11)})
    assert after == (1, 3, {(9, 10), (10, 10), (11, 10)})
