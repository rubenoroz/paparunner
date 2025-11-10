document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const menuScreen = document.getElementById('menu-screen');
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    const levelCompleteScreen = document.getElementById('level-complete-screen');
    const levelCompleteTitle = document.getElementById('level-complete-title');
    const nextLevelButton = document.getElementById('next-level-button');

    const potato = document.getElementById('potato');
    const scoreDisplay = document.getElementById('score');
    const goalDisplay = document.getElementById('goal');
    const gameContainer = document.getElementById('game');

    // --- Game State & Config ---
    let score = 0, isJumping = false, isCrouching = false, isGameOver = false, isInvincible = false;
    let obstacleInterval, gameLoop;
    let currentLevel = 1;
    const levelGoals = { 1: 1000, 2: 2000, 3: 5000 }; // Metas de Nivel
    const levelSpeeds = { 1: 2.0, 2: 1.7, 3: 1.5 }; // Velocidades de Nivel

    // --- Speed Config ---
    const acceleration = 0.1, speedIncreaseMilestone = 200, minSpeed = 0.8;
    let currentSpeed = levelSpeeds[1];

    // --- Screen Management ---
    function showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    // --- Event Listeners ---
    document.querySelectorAll('.level-button').forEach(button => {
        button.addEventListener('click', () => {
            if (!button.classList.contains('disabled')) {
                const level = parseInt(button.dataset.level, 10);
                startLevel(level);
            }
        });
    });

    document.getElementById('restart-button').addEventListener('click', () => startLevel(currentLevel));
    document.querySelectorAll('.back-to-menu').forEach(button => {
        button.addEventListener('click', () => showScreen('menu-screen'));
    });
    nextLevelButton.addEventListener('click', () => {
        const nextLevel = currentLevel + 1;
        if (levelGoals[nextLevel]) { // Si existe un siguiente nivel
            startLevel(nextLevel);
        } else { // Si es el último nivel
            showScreen('menu-screen');
        }
    });

    function handleKeyDown(e) {
        if (isGameOver) return;
        if (e.code === 'Space' && !isJumping && !isCrouching) jump();
        else if (e.code === 'ArrowDown' && !isJumping) {
            isCrouching = true;
            potato.classList.add('crouching');
        }
    }

    function handleKeyUp(e) {
        if (e.code === 'ArrowDown' && isCrouching) {
            isCrouching = false;
            potato.classList.remove('crouching');
        }
    }

    // --- Game Logic Functions ---
    function jump() {
        isJumping = true;
        potato.classList.add('jump');
        setTimeout(() => {
            potato.classList.remove('jump');
            isJumping = false;
        }, 500);
    }

    function createItem() {
        if (isGameOver) return;
        const item = document.createElement('div');
        const type = Math.random();

        // Lógica de aparición de obstáculos y enemigos
        const obstacleProbability = 0.75;
        const eggProbability = 0.15; // 15% de probabilidad para el huevo

        if (type < 0.10) { 
            item.classList.add('spatula-boost'); 
        } else if (currentLevel > 1 && type < 0.10 + eggProbability) {
            item.classList.add('egg-obstacle');
        } else if (type < obstacleProbability) { 
            item.classList.add('obstacle'); 
        } else { 
            item.classList.add('flying-obstacle'); 
        }
        item.style.animationDuration = currentSpeed + 's';
        gameContainer.appendChild(item);
        setTimeout(() => { if (item.parentElement) item.parentElement.removeChild(item); }, currentSpeed * 1000 + 200);
    }

    function triggerBoost(boostElement) {
        if (isInvincible) return;
        isInvincible = true;
        isJumping = true;
        boostElement.remove();
        potato.classList.add('boost-active', 'boost-jump');
        const boostSpeed = 0.4, originalSpeed = currentSpeed;
        currentSpeed = boostSpeed;
        document.querySelectorAll('.obstacle, .flying-obstacle, .spatula-boost').forEach(obs => { obs.style.animationDuration = currentSpeed + 's'; });
        setTimeout(() => { isJumping = false; potato.classList.remove('boost-jump'); currentSpeed = originalSpeed; }, 1500);
        setTimeout(() => { isInvincible = false; potato.classList.remove('boost-active'); }, 1500 + 5000);
    }

    function checkCollision() {
        const potatoRect = potato.getBoundingClientRect();
        if (!isInvincible) {
            document.querySelectorAll('.spatula-boost').forEach(spatula => {
                const spatulaRect = spatula.getBoundingClientRect();
                if (potatoRect.right > spatulaRect.left && potatoRect.left < spatulaRect.right && potatoRect.bottom > spatulaRect.top) {
                    triggerBoost(spatula);
                    return;
                }
            });
        }
        if (isInvincible) return;
        const deadlyObstacles = document.querySelectorAll('.obstacle, .flying-obstacle, .egg-obstacle');
        for (let obstacle of deadlyObstacles) {
            const obstacleRect = obstacle.getBoundingClientRect();
            if (potatoRect.right > obstacleRect.left && potatoRect.left < obstacleRect.right && potatoRect.bottom > obstacleRect.top && potatoRect.top < obstacleRect.bottom) {
                endGame();
                return;
            }
        }
    }

    function updateScore() {
        if (isGameOver) return;
        if (isInvincible) { score += 5; } else { score++; }
        scoreDisplay.innerText = score;
        if (score >= levelGoals[currentLevel]) {
            completeLevel();
        }
        if (score > 0 && score % speedIncreaseMilestone === 0 && currentSpeed > minSpeed) {
            currentSpeed = Math.max(minSpeed, currentSpeed - acceleration);
        }
    }

    // --- Main State Changers ---
    function startLevel(level) {
        currentLevel = level;
        isGameOver = false;
        isInvincible = false;
        score = 0;
        scoreDisplay.innerText = score;
        goalDisplay.innerText = "/ " + levelGoals[currentLevel];
        currentSpeed = levelSpeeds[currentLevel];

        document.querySelectorAll('#game .obstacle, #game .flying-obstacle, #game .spatula-boost').forEach(item => item.remove());
        potato.classList.remove('surprised', 'crouching', 'boost-active', 'boost-jump');
        potato.classList.add('running');

        showScreen('game-screen');
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);

        scheduleNextItem();
        gameLoop = setInterval(() => { updateScore(); checkCollision(); }, 20);
    }

    function stopGame() {
        isGameOver = true;
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
        clearInterval(gameLoop);
        clearTimeout(obstacleInterval);
        potato.classList.remove('running', 'boost-active', 'boost-jump');
        document.querySelectorAll('#game .obstacle, #game .flying-obstacle, #game .spatula-boost').forEach(item => {
            item.style.animationPlayState = 'paused';
        });
    }

    function endGame() {
        stopGame();
        potato.classList.add('surprised');
        showScreen('game-over-screen');
    }

    function completeLevel() {
        stopGame();
        levelCompleteTitle.innerText = `¡Nivel ${currentLevel} Completado!`;
        // Ocultar el botón de siguiente nivel si no hay más niveles
        if (!levelGoals[currentLevel + 1]) {
            nextLevelButton.style.display = 'none';
        } else {
            nextLevelButton.style.display = 'inline-block';
        }
        showScreen('level-complete-screen');
    }
    
    function scheduleNextItem() {
        if (isGameOver) return;
        const randomTime = (Math.random() * 1500 + 1000) * (currentSpeed / levelSpeeds[1]); // Ajustar spawn rate con la velocidad base
        obstacleInterval = setTimeout(() => {
            createItem();
            scheduleNextItem();
        }, randomTime);
    }

    // Initializer
    showScreen('menu-screen');
});