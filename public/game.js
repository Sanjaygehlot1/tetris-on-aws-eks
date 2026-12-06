
const canvas = document.getElementById("gameBoard");
const ctx = canvas.getContext("2d");

const nextCanvas = document.getElementById("nextBoard");
const nextCtx = nextCanvas.getContext("2d");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
    I: "#39d9e6",
    J: "#527cff",
    L: "#ff9e42",
    O: "#f5d547",
    S: "#50db91",
    T: "#b57aff",
    Z: "#ff637d"
};

const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ]
};

let board;
let currentPiece;
let nextPiece;

let score = 0;
let level = 1;
let lines = 0;
let highScore = Number(localStorage.getItem("tetrisHighScore")) || 0;

let gameRunning = false;
let gamePaused = false;
let gameOver = false;

let dropCounter = 0;
let lastTime = 0;
let animationId = null;

document.getElementById("highScore").textContent = highScore;

function createBoard() {
    return Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );
}

function randomPiece() {
    const types = Object.keys(SHAPES);
    const type = types[Math.floor(Math.random() * types.length)];

    return {
        type,
        matrix: SHAPES[type].map(row => [...row]),
        x: 0,
        y: 0
    };
}

function spawnPiece() {
    currentPiece = nextPiece || randomPiece();
    nextPiece = randomPiece();

    currentPiece.x = Math.floor(
        (COLS - currentPiece.matrix[0].length) / 2
    );

    currentPiece.y = 0;

    drawNextPiece();

    if (collides(board, currentPiece)) {
        endGame();
    }
}

function collides(grid, piece) {
    const matrix = piece.matrix;

    for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
            if (!matrix[y][x]) continue;

            const newX = piece.x + x;
            const newY = piece.y + y;

            if (
                newX < 0 ||
                newX >= COLS ||
                newY >= ROWS ||
                (newY >= 0 && grid[newY][newX])
            ) {
                return true;
            }
        }
    }

    return false;
}

function mergePiece() {
    currentPiece.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = currentPiece.y + y;
                const boardX = currentPiece.x + x;

                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.type;
                }
            }
        });
    });
}

function rotateMatrix(matrix) {
    return matrix[0].map((_, index) =>
        matrix.map(row => row[index]).reverse()
    );
}

function rotatePiece() {
    if (!gameRunning || gamePaused || gameOver) return;

    const original = currentPiece.matrix;
    currentPiece.matrix = rotateMatrix(original);

    if (collides(board, currentPiece)) {
        currentPiece.matrix = original;
    }

    draw();
}

function movePiece(direction) {
    if (!gameRunning || gamePaused || gameOver) return;

    currentPiece.x += direction;

    if (collides(board, currentPiece)) {
        currentPiece.x -= direction;
    }

    draw();
}

function softDrop() {
    if (!gameRunning || gamePaused || gameOver) return;

    currentPiece.y++;

    if (collides(board, currentPiece)) {
        currentPiece.y--;
        lockPiece();
    } else {
        score += 1;
        updateStats();
    }

    draw();
}

function hardDrop() {
    if (!gameRunning || gamePaused || gameOver) return;

    let distance = 0;

    while (!collides(board, currentPiece)) {
        currentPiece.y++;
        distance++;
    }

    currentPiece.y--;
    distance--;

    score += Math.max(0, distance) * 2;

    lockPiece();
    draw();
}

function lockPiece() {
    mergePiece();
    clearLines();
    spawnPiece();
}

function clearLines() {
    let cleared = 0;

    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));

            cleared++;
            y++;
        }
    }

    if (cleared > 0) {
        const points = [0, 100, 300, 500, 800];

        score += points[cleared] * level;
        lines += cleared;

        level = Math.floor(lines / 10) + 1;

        updateStats();
    }
}

function updateStats() {
    document.getElementById("score").textContent = score;
    document.getElementById("level").textContent = level;
    document.getElementById("lines").textContent = lines;

    if (score > highScore) {
        highScore = score;

        localStorage.setItem("tetrisHighScore", highScore);

        document.getElementById("highScore").textContent = highScore;
    }
}

function drawCell(context, x, y, color, size = BLOCK) {
    context.fillStyle = color;

    context.fillRect(
        x * size,
        y * size,
        size,
        size
    );

    context.fillStyle = "rgba(255,255,255,0.13)";

    context.fillRect(
        x * size + 2,
        y * size + 2,
        size - 4,
        3
    );

    context.strokeStyle = "rgba(5,10,25,0.5)";
    context.lineWidth = 1;

    context.strokeRect(
        x * size,
        y * size,
        size,
        size
    );
}

function drawGrid() {
    ctx.strokeStyle = "rgba(255,255,255,0.055)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK, 0);
        ctx.lineTo(x * BLOCK, ROWS * BLOCK);
        ctx.stroke();
    }

    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK);
        ctx.lineTo(COLS * BLOCK, y * BLOCK);
        ctx.stroke();
    }
}

function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#10172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawGrid();

    board.forEach((row, y) => {
        row.forEach((cell, x) => {
            if (cell) {
                drawCell(ctx, x, y, COLORS[cell]);
            }
        });
    });
}

function drawPiece(piece, context, size = BLOCK) {
    piece.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const drawX = piece.x + x;
                const drawY = piece.y + y;

                if (drawY >= 0) {
                    drawCell(
                        context,
                        drawX,
                        drawY,
                        COLORS[piece.type],
                        size
                    );
                }
            }
        });
    });
}

function drawGhostPiece() {
    const ghost = {
        ...currentPiece,
        matrix: currentPiece.matrix
    };

    while (!collides(board, ghost)) {
        ghost.y++;
    }

    ghost.y--;

    ghost.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value && ghost.y + y >= 0) {
                ctx.strokeStyle = COLORS[ghost.type];
                ctx.globalAlpha = 0.4;

                ctx.strokeRect(
                    (ghost.x + x) * BLOCK + 3,
                    (ghost.y + y) * BLOCK + 3,
                    BLOCK - 6,
                    BLOCK - 6
                );

                ctx.globalAlpha = 1;
            }
        });
    });
}

function drawNextPiece() {
    nextCtx.clearRect(0, 0, 120, 120);

    nextCtx.fillStyle = "#151c30";
    nextCtx.fillRect(0, 0, 120, 120);

    const matrix = nextPiece.matrix;
    const size = 24;

    const width = matrix[0].length * size;
    const height = matrix.length * size;

    const offsetX = (120 - width) / 2;
    const offsetY = (120 - height) / 2;

    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (!value) return;

            nextCtx.fillStyle = COLORS[nextPiece.type];

            nextCtx.fillRect(
                offsetX + x * size,
                offsetY + y * size,
                size,
                size
            );

            nextCtx.strokeStyle = "rgba(0,0,0,0.3)";
            nextCtx.strokeRect(
                offsetX + x * size,
                offsetY + y * size,
                size,
                size
            );
        });
    });
}

function draw() {
    drawBoard();

    if (currentPiece && !gameOver) {
        drawGhostPiece();
        drawPiece(currentPiece, ctx);
    }
}

function getDropInterval() {
    return Math.max(100, 800 - (level - 1) * 65);
}

function update(time = 0) {
    if (!gameRunning || gamePaused || gameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;

    if (dropCounter >= getDropInterval()) {
        currentPiece.y++;

        if (collides(board, currentPiece)) {
            currentPiece.y--;
            lockPiece();
        }

        dropCounter = 0;
    }

    draw();

    if (gameRunning && !gamePaused && !gameOver) {
        animationId = requestAnimationFrame(update);
    }
}

function startGame() {
    cancelAnimationFrame(animationId);

    board = createBoard();

    score = 0;
    level = 1;
    lines = 0;

    gameOver = false;
    gamePaused = false;
    gameRunning = true;

    dropCounter = 0;
    lastTime = 0;

    nextPiece = randomPiece();

    updateStats();
    spawnPiece();

    document.getElementById("overlay").classList.add("hidden");
    document.getElementById("gameStatus").textContent = "PLAYING";

    document.getElementById("startButton").textContent = "STARTED";

    animationId = requestAnimationFrame(update);
}

function pauseGame() {
    if (!gameRunning || gameOver) return;

    gamePaused = !gamePaused;

    const overlay = document.getElementById("overlay");

    if (gamePaused) {
        cancelAnimationFrame(animationId);

        document.getElementById("overlayTitle").textContent = "PAUSED";
        document.getElementById("overlayMessage").textContent =
            "Take a break. Your blocks are waiting.";

        document.getElementById("overlayButton").textContent = "RESUME";

        overlay.classList.remove("hidden");

        document.getElementById("gameStatus").textContent = "PAUSED";
        document.getElementById("pauseButton").textContent = "RESUME";
    } else {
        overlay.classList.add("hidden");

        document.getElementById("gameStatus").textContent = "PLAYING";
        document.getElementById("pauseButton").textContent = "PAUSE";

        lastTime = performance.now();
        animationId = requestAnimationFrame(update);
    }
}

function endGame() {
    gameRunning = false;
    gameOver = true;

    cancelAnimationFrame(animationId);

    document.getElementById("gameStatus").textContent = "GAME OVER";

    document.getElementById("overlayTitle").textContent = "GAME OVER";

    document.getElementById("overlayMessage").textContent =
        `Final score: ${score}`;

    document.getElementById("overlayButton").textContent = "PLAY AGAIN";

    document.getElementById("overlay").classList.remove("hidden");

    document.getElementById("startButton").textContent = "START GAME";
    document.getElementById("pauseButton").textContent = "PAUSE";
}

function handleKeyPress(event) {
    const keys = [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Space"
    ];

    if (keys.includes(event.code)) {
        event.preventDefault();
    }

    if (event.code === "KeyP" || event.code === "Escape") {
        pauseGame();
        return;
    }

    if (!gameRunning || gamePaused || gameOver) return;

    switch (event.code) {
        case "ArrowLeft":
            movePiece(-1);
            break;

        case "ArrowRight":
            movePiece(1);
            break;

        case "ArrowDown":
            softDrop();
            break;

        case "ArrowUp":
            rotatePiece();
            break;

        case "Space":
            hardDrop();
            break;
    }
}

document.addEventListener("keydown", handleKeyPress);

document.getElementById("startButton").addEventListener("click", startGame);

document.getElementById("pauseButton").addEventListener("click", pauseGame);

document.getElementById("restartButton").addEventListener("click", startGame);

document.getElementById("overlayButton").addEventListener("click", () => {
    if (gamePaused) {
        pauseGame();
    } else {
        startGame();
    }
});

document.querySelectorAll("[data-action]").forEach(button => {
    const action = button.dataset.action;

    const execute = event => {
        event.preventDefault();

        if (action === "left") movePiece(-1);
        if (action === "right") movePiece(1);
        if (action === "rotate") rotatePiece();
        if (action === "down") softDrop();
        if (action === "drop") hardDrop();
    };

    button.addEventListener("click", execute);

    button.addEventListener("touchstart", execute, {
        passive: false
    });
});

// Initial board
board = createBoard();
drawBoard();
