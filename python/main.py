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

def draw_cells(surface, cells, live_cells_color):
    population = 0

    for i in range(CELLS_ROWS):
        for j in range(CELLS_COLUMNS):
            if cells[i][j]==CELL_ALIVE:
                population+=1
                pygame.draw.rect(surface, live_cells_color, pygame.Rect(CELL_WIDTH*j, CELL_HEIGHT*i, CELL_WIDTH, CELL_HEIGHT))

    return population

def draw_status(surface, font, generation, population):
    generation_text = font.render('Generation: %d' % generation, False, TEXT_COLOR)
    population_text = font.render('Population: %d' % population, False, TEXT_COLOR)

    surface.blit(generation_text, (TEXT_LEFT_MARGIN, TEXT_TOP_MARGIN))
    surface.blit(population_text, (TEXT_LEFT_MARGIN, TEXT_TOP_MARGIN+generation_text.get_height()+TEXT_SEPARATION))

def live_cells_color(population):
    return pygame.Color(BASE_COLOR).lerp(LERP_COLOR, population/(TOTAL_CELLS//5))

def mouse_interaction(pos, edit_mode, cells):
    (mouse_x, mouse_y) = pos
    cells[mouse_y//CELL_HEIGHT][mouse_x//CELL_WIDTH] = CELL_ALIVE if edit_mode==CREATE_CELL else CELL_DEAD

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
    population = 0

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

                mouse_interaction(event.pos, CREATE_CELL if button1 else DELETE_CELL, cells)

        surface.fill(BACKGROUND_COLOR)
        population = draw_cells(surface, cells, live_cells_color(population))

        if simulate:
            simulate_evolution(cells)
            generation+=1

        draw_status(surface, font, generation, population)
        pygame.display.flip()
        clock.tick(FPS)

    pygame.quit()

if __name__ == '__main__':
    main()
