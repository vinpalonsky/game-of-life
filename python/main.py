import pygame

from life import (
    CELL_ALIVE, CELL_DEAD, CELLS_COLUMNS, CELLS_ROWS, CREATE_CELL, DELETE_CELL,
    generate_random_cells, simulate_evolution,
)

# Window constants
W_WIDTH = 800
W_HEIGHT = 600
FPS = 30
BACKGROUND_COLOR = "black"

# Text constants
FONT_SIZE = 24
TEXT_COLOR = (255, 255, 255)
TEXT_TOP_MARGIN = 10
TEXT_LEFT_MARGIN = 10
TEXT_SEPARATION = 5

# Cells constants
BASE_COLOR = "whitesmoke"
LERP_COLOR = "red4"
TOTAL_CELLS = CELLS_ROWS*CELLS_COLUMNS
CELL_WIDTH = W_WIDTH//CELLS_COLUMNS
CELL_HEIGHT = W_HEIGHT//CELLS_ROWS

def draw_cells(surface, cells):
    population = sum(row.count(CELL_ALIVE) for row in cells)
    color = live_cells_color(population)

    for i in range(CELLS_ROWS):
        for j in range(CELLS_COLUMNS):
            if cells[i][j]==CELL_ALIVE:
                pygame.draw.rect(surface, color, pygame.Rect(CELL_WIDTH*j, CELL_HEIGHT*i, CELL_WIDTH, CELL_HEIGHT))

    return population

def draw_status(surface, font, generation, population):
    generation_text = font.render('Generation: %d' % generation, False, TEXT_COLOR)
    population_text = font.render('Population: %d' % population, False, TEXT_COLOR)

    surface.blit(generation_text, (TEXT_LEFT_MARGIN, TEXT_TOP_MARGIN))
    surface.blit(population_text, (TEXT_LEFT_MARGIN, TEXT_TOP_MARGIN+generation_text.get_height()+TEXT_SEPARATION))

def live_cells_color(population):
    return pygame.Color(BASE_COLOR).lerp(LERP_COLOR, min(1, population/(TOTAL_CELLS//5)))

def mouse_interaction(start, end, edit_mode, cells):
    """Edit every cell between two window positions, so fast movements leave no gaps."""
    (start_x, start_y), (end_x, end_y) = start, end
    steps = max(abs(end_x-start_x)//CELL_WIDTH, abs(end_y-start_y)//CELL_HEIGHT) + 1

    for step in range(steps+1):
        row = round(start_y+(end_y-start_y)*step/steps)//CELL_HEIGHT
        col = round(start_x+(end_x-start_x)*step/steps)//CELL_WIDTH

        # While dragging, the mouse can leave the window
        if 0<=row<CELLS_ROWS and 0<=col<CELLS_COLUMNS:
            cells[row][col] = CELL_ALIVE if edit_mode==CREATE_CELL else CELL_DEAD

def main():
    pygame.init()
    surface = pygame.display.set_mode((W_WIDTH, W_HEIGHT))
    pygame.display.set_caption("Conway's Game of Life")
    clock = pygame.time.Clock()
    font = pygame.font.Font(None, FONT_SIZE)

    cells = [[CELL_DEAD for _ in range(CELLS_COLUMNS)] for _ in range(CELLS_ROWS)]
    running = True
    simulate = False
    generation = 0

    generate_random_cells(cells)

    while running:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE:
                    running = False
                if event.key == pygame.K_SPACE:
                    simulate = not simulate
                if event.key in (pygame.K_r, pygame.K_c):
                    simulate = False
                    generation = 0
                    cells = [[CELL_DEAD for _ in range(CELLS_COLUMNS)] for _ in range(CELLS_ROWS)]
                    if event.key == pygame.K_r:
                        generate_random_cells(cells)
            if event.type == pygame.MOUSEMOTION:
                (button1, _, button3) = event.buttons
                if not button1 and not button3: continue

                previous_pos = (event.pos[0]-event.rel[0], event.pos[1]-event.rel[1])
                mouse_interaction(previous_pos, event.pos, CREATE_CELL if button1 else DELETE_CELL, cells)
            if event.type == pygame.MOUSEBUTTONDOWN and event.button in (pygame.BUTTON_LEFT, pygame.BUTTON_RIGHT):
                mouse_interaction(event.pos, event.pos, CREATE_CELL if event.button == pygame.BUTTON_LEFT else DELETE_CELL, cells)

        if simulate:
            simulate_evolution(cells)
            generation+=1

        surface.fill(BACKGROUND_COLOR)
        population = draw_cells(surface, cells)
        draw_status(surface, font, generation, population)
        pygame.display.flip()
        clock.tick(FPS)

    pygame.quit()

if __name__ == '__main__':
    main()
