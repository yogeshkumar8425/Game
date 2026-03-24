const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const livesEl = document.getElementById("lives");
const statusMessageEl = document.getElementById("statusMessage");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

const storageKey = "neon-orbit-best-score";
const width = canvas.width;
const height = canvas.height;

const state = {
    running: false,
    paused: false,
    animationId: 0,
    score: 0,
    bestScore: Number(localStorage.getItem(storageKey) || 0),
    lives: 3,
    keys: {
        left: false,
        right: false
    },
    player: {
        x: width / 2,
        y: height - 64,
        radius: 14,
        speed: 6
    },
    stars: [],
    meteors: [],
    sparks: [],
    meteorTimer: 0,
    sparkTimer: 0,
    frameCount: 0
};

bestScoreEl.textContent = state.bestScore;
livesEl.textContent = state.lives;

function createStars() {
    state.stars = Array.from({ length: 50 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 0.9 + 0.4
    }));
}

function resetGame() {
    state.score = 0;
    state.lives = 3;
    state.player.x = width / 2;
    state.meteors = [];
    state.sparks = [];
    state.meteorTimer = 0;
    state.sparkTimer = 0;
    state.frameCount = 0;
    scoreEl.textContent = "0";
    livesEl.textContent = "3";
    statusMessageEl.textContent = "Collect sparks, dodge meteors, and keep moving.";
}

function startGame() {
    resetGame();
    state.running = true;
    state.paused = false;
    startBtn.textContent = "Restart Game";
    pauseBtn.textContent = "Pause";
    cancelAnimationFrame(state.animationId);
    gameLoop();
}

function togglePause() {
    if (!state.running) {
        return;
    }

    state.paused = !state.paused;
    pauseBtn.textContent = state.paused ? "Resume" : "Pause";
    statusMessageEl.textContent = state.paused
        ? "Game paused. Press P or Resume to continue."
        : "Back in the storm. Watch the meteor patterns.";

    if (!state.paused) {
        gameLoop();
    }
}

function spawnMeteor() {
    const radius = Math.random() * 18 + 16;
    state.meteors.push({
        x: Math.random() * (width - radius * 2) + radius,
        y: -radius,
        radius,
        speed: Math.random() * 2.4 + 2.4,
        drift: (Math.random() - 0.5) * 1.6
    });
}

function spawnSpark() {
    state.sparks.push({
        x: Math.random() * (width - 40) + 20,
        y: -20,
        radius: 8,
        speed: 3.2
    });
}

function updatePlayer() {
    if (state.keys.left) {
        state.player.x -= state.player.speed;
    }
    if (state.keys.right) {
        state.player.x += state.player.speed;
    }

    state.player.x = Math.max(state.player.radius, Math.min(width - state.player.radius, state.player.x));
}

function updateObjects() {
    state.frameCount += 1;
    state.meteorTimer += 1;
    state.sparkTimer += 1;

    if (state.meteorTimer > Math.max(18, 48 - Math.floor(state.score / 40))) {
        spawnMeteor();
        state.meteorTimer = 0;
    }

    if (state.sparkTimer > 95) {
        spawnSpark();
        state.sparkTimer = 0;
    }

    state.stars.forEach((star) => {
        star.y += star.speed;
        if (star.y > height) {
            star.y = 0;
            star.x = Math.random() * width;
        }
    });

    state.meteors = state.meteors.filter((meteor) => {
        meteor.y += meteor.speed;
        meteor.x += meteor.drift;
        return meteor.y - meteor.radius <= height + 40;
    });

    state.sparks = state.sparks.filter((spark) => {
        spark.y += spark.speed;
        return spark.y - spark.radius <= height + 30;
    });

    state.score += 1;
    scoreEl.textContent = state.score;
}

function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
}

function handleCollisions() {
    for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
        const spark = state.sparks[i];
        if (distance(state.player, spark) < state.player.radius + spark.radius) {
            state.sparks.splice(i, 1);
            state.score += 25;
            scoreEl.textContent = state.score;
            statusMessageEl.textContent = "Energy spark collected. Nice!";
        }
    }

    for (let i = state.meteors.length - 1; i >= 0; i -= 1) {
        const meteor = state.meteors[i];
        if (distance(state.player, meteor) < state.player.radius + meteor.radius) {
            state.meteors.splice(i, 1);
            state.lives -= 1;
            livesEl.textContent = state.lives;
            statusMessageEl.textContent = "Direct hit. Shields weakened.";

            if (state.lives <= 0) {
                endGame();
                return;
            }
        }
    }
}

function endGame() {
    state.running = false;
    state.paused = false;
    pauseBtn.textContent = "Pause";
    cancelAnimationFrame(state.animationId);

    if (state.score > state.bestScore) {
        state.bestScore = state.score;
        localStorage.setItem(storageKey, String(state.bestScore));
        bestScoreEl.textContent = state.bestScore;
        statusMessageEl.textContent = "New high score. Tap Start to chase an even bigger run.";
        return;
    }

    statusMessageEl.textContent = "Game over. Press Start to try again.";
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#08111f");
    gradient.addColorStop(1, "#111827");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    state.stars.forEach((star) => {
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawPlayer() {
    ctx.save();
    ctx.translate(state.player.x, state.player.y);

    ctx.fillStyle = "#75ecff";
    ctx.beginPath();
    ctx.arc(0, 0, state.player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#dffcff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, state.player.radius + 6, 0.35, Math.PI - 0.35);
    ctx.stroke();

    ctx.fillStyle = "#ff6b6b";
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-8, 34);
    ctx.lineTo(8, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawMeteors() {
    state.meteors.forEach((meteor) => {
        ctx.fillStyle = "#ff8f5a";
        ctx.beginPath();
        ctx.arc(meteor.x, meteor.y, meteor.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#5f2a1d";
        ctx.beginPath();
        ctx.arc(meteor.x - 5, meteor.y - 4, meteor.radius / 3, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawSparks() {
    state.sparks.forEach((spark) => {
        ctx.fillStyle = "#fbed96";
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y - spark.radius);
        ctx.lineTo(spark.x + spark.radius, spark.y);
        ctx.lineTo(spark.x, spark.y + spark.radius);
        ctx.lineTo(spark.x - spark.radius, spark.y);
        ctx.closePath();
        ctx.fill();
    });
}

function drawOverlay() {
    if (!state.running || !state.paused) {
        return;
    }

    ctx.fillStyle = "rgba(6, 8, 16, 0.48)";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#f4fbff";
    ctx.font = "bold 30px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText("Paused", width / 2, height / 2);
}

function render() {
    drawBackground();
    drawSparks();
    drawMeteors();
    drawPlayer();
    drawOverlay();
}

function gameLoop() {
    render();

    if (!state.running || state.paused) {
        return;
    }

    updatePlayer();
    updateObjects();
    handleCollisions();
    state.animationId = requestAnimationFrame(gameLoop);
}

function setKeyState(key, pressed) {
    if (key === "ArrowLeft" || key.toLowerCase() === "a") {
        state.keys.left = pressed;
    }

    if (key === "ArrowRight" || key.toLowerCase() === "d") {
        state.keys.right = pressed;
    }
}

document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "p") {
        togglePause();
        return;
    }
    setKeyState(event.key, true);
});

document.addEventListener("keyup", (event) => {
    setKeyState(event.key, false);
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);

createStars();
render();
