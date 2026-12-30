import copy, random

# Cells constants
CELLS_ROWS = 75
CELLS_COLUMNS = 100
CELL_ALIVE = 1
CELL_DEAD = 0
CREATE_CELL = 1
DELETE_CELL = 0
RANDOM_SHAPES_CANT = 20
PATTERN_SHAPES = [
    {
        "size": [0, 1, 0, 1],
        "shape": [(0,0), (0,1), (1,0), (1,1)]
    },
    {
        "size": [-1, 2, -1, 1],
        "shape": [(0, -1), (1, -1), (-1, 0), (2, 0), (0, 1), (1, 1)]
    },
    {
        "size": [-2, 1, -1, 2],
        "shape": [(-1, -1), (0, -1), (-2, 0), (1, 0), (-1, 1), (1, 1), (0, 2)]
    },
    {
        "size": [-1, 2, 0, 1],
        "shape": [(0, 0), (1, 0), (2, 0), (-1, 1), (0, 1), (1, 1)]
    },
    {
        "size": [-1, 1, -5, 6],
        "shape": [(-1, -5), (0, -5), (1, -5), (0, -4), (0, -3), (-1, -2), (0, -2), (1, -2), (-1, 0), (0, 0), (1, 0), (-1, 1), (0, 1), (1, 1), (-1, 3), (0, 3), (1, 3), (0, 4), (0, 5), (-1, 6), (0, 6), (1, 6)]
    },
    {
        "size": [-1, 1, -1, 1],
        "shape": [(0, -1), (1, 0), (-1, 1), (0, 1), (1, 1)]
    },
    {
        "size": [-2, 2, -1, 2],
        "shape": [(-2, -1), (1, -1), (2, 0), (-2, 1), (2, 1), (-1, 2), (0, 2), (1, 2), (2, 2)]
    },
    {
        "size": [-2, 3, -2, 2],
        "shape": [(-1, -2), (0, -2), (1, -2), (2, -2), (3, -2), (-2, -1), (3, -1), (3, 0), (-2, 1), (2, 1), (0, 2)]
    },
    {
        "size": [-3, 3, -2, 2],
        "shape": [(-2, -2), (-1, -2), (0, -2), (1, -2), (2, -2), (3, -2), (-3, -1), (3, -1), (3, 0), (-3, 1), (2, 1), (-1, 2), (0, 2)]
    }
]

def simulate_evolution(cells):
    next_cells = copy.deepcopy(cells)

    for i in range(1, CELLS_ROWS-1):
        for j in range(1, CELLS_COLUMNS-1):
            next_cell = cells[i][j]
            cell_alive_neigbours = 0

            for r in range(i-1, i+2):
                for c in range(j-1, j+2):
                    if r!=i or c!=j:
                        if cells[r][c]==CELL_ALIVE:
                            cell_alive_neigbours+=1

            if next_cell==CELL_ALIVE:
                if cell_alive_neigbours<2:
                    next_cell = CELL_DEAD
                elif cell_alive_neigbours>3:
                    next_cell = CELL_DEAD
            else:
                if cell_alive_neigbours==3:
                    next_cell = CELL_ALIVE

            next_cells[i][j] = next_cell

    for i in range(CELLS_ROWS):
        for j in range(CELLS_COLUMNS):
            cells[i][j] = next_cells[i][j]
def generate_random_cells(cells):
    shape_fits = lambda shape_size, row, col : row >= abs(shape_size[2]) and row <= CELLS_ROWS-shape_size[3]-1 and col >= abs(shape_size[0]) and col <= CELLS_COLUMNS-shape_size[1]-1

    for i in range(RANDOM_SHAPES_CANT):
        random_cell_row = random.randint(0, CELLS_ROWS-1)
        random_cell_col = random.randint(0, CELLS_COLUMNS-1)
        random_shape = PATTERN_SHAPES[random.randint(0, len(PATTERN_SHAPES)-1)]

        if shape_fits(random_shape["size"], random_cell_row, random_cell_col):
            for (relative_col, relative_row) in random_shape["shape"]:
                new_row = random_cell_row+relative_row
                new_col = random_cell_col+relative_col

                cells[new_row][new_col] = CELL_ALIVE
