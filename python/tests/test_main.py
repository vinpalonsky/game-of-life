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
