class CubeSolver {
    constructor() {
        // Move definitions
        this.moves = {
            'R': this.moveR.bind(this),
            "R'": this.moveRPrime.bind(this),
            'L': this.moveL.bind(this),
            "L'": this.moveLPrime.bind(this),
            'U': this.moveU.bind(this),
            "U'": this.moveUPrime.bind(this),
            'D': this.moveD.bind(this),
            "D'": this.moveDPrime.bind(this),
            'F': this.moveF.bind(this),
            "F'": this.moveFPrime.bind(this),
            'B': this.moveB.bind(this),
            "B'": this.moveBPrime.bind(this)
        };
    }

    // Solve cube using simplified algorithm
    solve(cubeStateString) {
        try {
            // Convert string to cube state array
            const cube = this.stringToCube(cubeStateString);
            
            // Check if already solved
            if (this.isSolved(cube)) {
                return [];
            }

            // Use iterative deepening search with limited depth
            const solution = this.solveWithBFS(cube, 20);
            
            if (!solution) {
                throw new Error('Could not find solution within depth limit');
            }

            return solution;
        } catch (error) {
            console.error('Solving error:', error);
            throw error;
        }
    }

    // Convert string representation to cube array
    stringToCube(stateString) {
        const cube = [];
        for (let i = 0; i < 54; i++) {
            cube[i] = stateString[i];
        }
        return cube;
    }

    // Check if cube is solved
    isSolved(cube) {
        // Check each face has uniform color
        const faces = [
            [0, 1, 2, 3, 4, 5, 6, 7, 8],      // Top
            [9, 10, 11, 12, 13, 14, 15, 16, 17], // Right
            [18, 19, 20, 21, 22, 23, 24, 25, 26], // Front
            [27, 28, 29, 30, 31, 32, 33, 34, 35], // Bottom
            [36, 37, 38, 39, 40, 41, 42, 43, 44], // Left
            [45, 46, 47, 48, 49, 50, 51, 52, 53]  // Back
        ];

        for (const face of faces) {
            const centerColor = cube[face[4]]; // Center piece
            for (const index of face) {
                if (cube[index] !== centerColor) {
                    return false;
                }
            }
        }
        return true;
    }

    // BFS-based solver with depth limit
    solveWithBFS(initialCube, maxDepth) {
        const queue = [{ cube: [...initialCube], moves: [] }];
        const visited = new Set();
        
        visited.add(this.cubeToString(initialCube));

        while (queue.length > 0) {
            const { cube, moves } = queue.shift();

            if (moves.length >= maxDepth) {
                continue;
            }

            // Try all possible moves
            for (const [moveName, moveFunc] of Object.entries(this.moves)) {
                const newCube = [...cube];
                moveFunc(newCube);
                const cubeString = this.cubeToString(newCube);

                if (!visited.has(cubeString)) {
                    visited.add(cubeString);
                    const newMoves = [...moves, moveName];

                    if (this.isSolved(newCube)) {
                        return newMoves;
                    }

                    queue.push({ cube: newCube, moves: newMoves });
                }
            }
        }

        return null;
    }

    cubeToString(cube) {
        return cube.join('');
    }

    // Move implementations
    // Right face clockwise
    moveR(cube) {
        // Rotate right face
        const indices = [9, 10, 11, 12, 13, 14, 15, 16, 17];
        this.rotateFace(cube, indices, true);
        
        // Rotate adjacent edges
        const temp = [cube[2], cube[5], cube[8]];
        cube[2] = cube[20];
        cube[5] = cube[23];
        cube[8] = cube[26];
        cube[20] = cube[29];
        cube[23] = cube[32];
        cube[26] = cube[35];
        cube[29] = cube[51];
        cube[32] = cube[48];
        cube[35] = cube[45];
        cube[51] = temp[0];
        cube[48] = temp[1];
        cube[45] = temp[2];
    }

    moveRPrime(cube) {
        this.moveR(cube);
        this.moveR(cube);
        this.moveR(cube);
    }

    // Left face clockwise
    moveL(cube) {
        const indices = [36, 37, 38, 39, 40, 41, 42, 43, 44];
        this.rotateFace(cube, indices, true);
        
        const temp = [cube[0], cube[3], cube[6]];
        cube[0] = cube[47];
        cube[3] = cube[50];
        cube[6] = cube[53];
        cube[47] = cube[27];
        cube[50] = cube[30];
        cube[53] = cube[33];
        cube[27] = cube[18];
        cube[30] = cube[21];
        cube[33] = cube[24];
        cube[18] = temp[0];
        cube[21] = temp[1];
        cube[24] = temp[2];
    }

    moveLPrime(cube) {
        this.moveL(cube);
        this.moveL(cube);
        this.moveL(cube);
    }

    // Up face clockwise
    moveU(cube) {
        const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        this.rotateFace(cube, indices, true);
        
        const temp = [cube[18], cube[19], cube[20]];
        cube[18] = cube[9];
        cube[19] = cube[10];
        cube[20] = cube[11];
        cube[9] = cube[45];
        cube[10] = cube[46];
        cube[11] = cube[47];
        cube[45] = cube[36];
        cube[46] = cube[37];
        cube[47] = cube[38];
        cube[36] = temp[0];
        cube[37] = temp[1];
        cube[38] = temp[2];
    }

    moveUPrime(cube) {
        this.moveU(cube);
        this.moveU(cube);
        this.moveU(cube);
    }

    // Down face clockwise
    moveD(cube) {
        const indices = [27, 28, 29, 30, 31, 32, 33, 34, 35];
        this.rotateFace(cube, indices, true);
        
        const temp = [cube[24], cube[25], cube[26]];
        cube[24] = cube[42];
        cube[25] = cube[43];
        cube[26] = cube[44];
        cube[42] = cube[51];
        cube[43] = cube[52];
        cube[44] = cube[53];
        cube[51] = cube[15];
        cube[52] = cube[16];
        cube[53] = cube[17];
        cube[15] = temp[0];
        cube[16] = temp[1];
        cube[17] = temp[2];
    }

    moveDPrime(cube) {
        this.moveD(cube);
        this.moveD(cube);
        this.moveD(cube);
    }

    // Front face clockwise
    moveF(cube) {
        const indices = [18, 19, 20, 21, 22, 23, 24, 25, 26];
        this.rotateFace(cube, indices, true);
        
        const temp = [cube[6], cube[7], cube[8]];
        cube[6] = cube[44];
        cube[7] = cube[41];
        cube[8] = cube[38];
        cube[44] = cube[27];
        cube[41] = cube[28];
        cube[38] = cube[29];
        cube[27] = cube[11];
        cube[28] = cube[14];
        cube[29] = cube[17];
        cube[11] = temp[0];
        cube[14] = temp[1];
        cube[17] = temp[2];
    }

    moveFPrime(cube) {
        this.moveF(cube);
        this.moveF(cube);
        this.moveF(cube);
    }

    // Back face clockwise
    moveB(cube) {
        const indices = [45, 46, 47, 48, 49, 50, 51, 52, 53];
        this.rotateFace(cube, indices, true);
        
        const temp = [cube[0], cube[1], cube[2]];
        cube[0] = cube[9];
        cube[1] = cube[12];
        cube[2] = cube[15];
        cube[9] = cube[35];
        cube[12] = cube[34];
        cube[15] = cube[33];
        cube[35] = cube[42];
        cube[34] = cube[39];
        cube[33] = cube[36];
        cube[42] = temp[0];
        cube[39] = temp[1];
        cube[36] = temp[2];
    }

    moveBPrime(cube) {
        this.moveB(cube);
        this.moveB(cube);
        this.moveB(cube);
    }

    // Rotate a face (3x3 grid)
    rotateFace(cube, indices, clockwise) {
        // Indices in face order: 0 1 2
        //                        3 4 5
        //                        6 7 8
        const temp = [
            cube[indices[0]], cube[indices[1]], cube[indices[2]],
            cube[indices[3]], cube[indices[4]], cube[indices[5]],
            cube[indices[6]], cube[indices[7]], cube[indices[8]]
        ];

        if (clockwise) {
            cube[indices[0]] = temp[6];
            cube[indices[1]] = temp[3];
            cube[indices[2]] = temp[0];
            cube[indices[3]] = temp[7];
            cube[indices[4]] = temp[4];
            cube[indices[5]] = temp[1];
            cube[indices[6]] = temp[8];
            cube[indices[7]] = temp[5];
            cube[indices[8]] = temp[2];
        } else {
            cube[indices[0]] = temp[2];
            cube[indices[1]] = temp[5];
            cube[indices[2]] = temp[8];
            cube[indices[3]] = temp[1];
            cube[indices[4]] = temp[4];
            cube[indices[5]] = temp[7];
            cube[indices[6]] = temp[0];
            cube[indices[7]] = temp[3];
            cube[indices[8]] = temp[6];
        }
    }
}

