// --- SISTEMA DE SONIDO INTEGRADO ---
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = new AudioContext();

function playTone(frequency, type, duration) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}
function playSoundFlip() { playTone(300, 'sine', 0.1); }
function playSoundMatch() { playTone(600, 'triangle', 0.1); setTimeout(() => playTone(800, 'triangle', 0.2), 100); }
function playSoundWin() { playTone(400, 'square', 0.1); setTimeout(() => playTone(500, 'square', 0.1), 150); setTimeout(() => playTone(600, 'square', 0.4), 300); }

// --- CONTROL DE PANTALLAS (Evita que se superpongan) ---
const screens = document.querySelectorAll('.screen');
function switchScreen(targetScreen) {
    // 1. Oculta todas las pantallas
    screens.forEach(screen => screen.classList.remove('active'));
    // 2. Muestra solo la que queremos
    targetScreen.classList.add('active');
}

// Pantallas
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const leaderboardScreen = document.getElementById('leaderboard-screen');
const moreGamesScreen = document.getElementById('more-games-screen');
const snakeScreen = document.getElementById('snake-screen');
const tttScreen = document.getElementById('ttt-screen');

// --- NAVEGACIÓN ---
document.getElementById('btn-back').addEventListener('click', () => { clearInterval(timer); switchScreen(menuScreen); loadRecords(); });
document.getElementById('btn-leaderboard').addEventListener('click', showLeaderboard);
document.getElementById('btn-back-leaderboard').addEventListener('click', () => switchScreen(menuScreen));
document.getElementById('btn-more-games').addEventListener('click', () => switchScreen(moreGamesScreen));
document.getElementById('btn-back-more-games').addEventListener('click', () => switchScreen(menuScreen));
document.getElementById('btn-open-snake').addEventListener('click', () => { switchScreen(snakeScreen); startSnake(); });
document.getElementById('btn-back-snake').addEventListener('click', () => { clearInterval(snakeInterval); switchScreen(moreGamesScreen); });
document.getElementById('btn-open-ttt').addEventListener('click', () => { switchScreen(tttScreen); startTicTacToe(); });
document.getElementById('btn-back-ttt').addEventListener('click', () => switchScreen(moreGamesScreen));


// ==========================================
// ========== JUEGO DE MEMORIA ============
// ==========================================
let currentLevel = 'facil';
let score = 0, seconds = 0, matchedPairs = 0, timer, flippedCards = [], isLocked = false;
const levelsConfig = { facil: { pairs: 6, cols: 4, startScore: 1000 }, normal: { pairs: 8, cols: 4, startScore: 1500 }, dificil: { pairs: 10, cols: 5, startScore: 2000 } };
const allEmojis = ['🧠','💎','🎈','🚀','🌟','🔮','🧩','🔥','🎲','🎉'];

document.getElementById('btn-jugar').addEventListener('click', () => startMemoryGame(currentLevel));
document.querySelectorAll('.btn-level').forEach(btn => btn.addEventListener('click', (e) => { currentLevel = e.target.dataset.level; startMemoryGame(currentLevel); }));

function startMemoryGame(level) {
    switchScreen(gameScreen);
    const config = levelsConfig[level];
    score = config.startScore;
    matchedPairs = 0; seconds = 0; flippedCards = []; isLocked = false;
    document.getElementById('current-score').innerText = score;
    document.getElementById('current-time').innerText = "00:00";
    clearInterval(timer);
    timer = setInterval(updateTime, 1000);
    createBoard(level, config);
}

function createBoard(level, config) {
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    board.style.gridTemplateColumns = `repeat(${config.cols}, 1fr)`;
    let gameEmojis = allEmojis.slice(0, config.pairs);
    let cards = [...gameEmojis, ...gameEmojis].sort(() => Math.random() - 0.5);
    
    cards.forEach(emoji => {
        const card = document.createElement('div');
        card.classList.add('card');
        card.dataset.emoji = emoji;
        card.innerHTML = `<div class="card-face card-front">⭐</div><div class="card-face card-back">${emoji}</div>`;
        card.addEventListener('click', flipCard);
        board.appendChild(card);
    });
}

function flipCard() {
    if (isLocked || this === flippedCards[0]) return;
    playSoundFlip();
    this.classList.add('flipped');
    flippedCards.push(this);
    if (flippedCards.length === 2) checkMatch();
}

function checkMatch() {
    isLocked = true;
    const [card1, card2] = flippedCards;
    if (card1.dataset.emoji === card2.dataset.emoji) {
        playSoundMatch(); score += 100; matchedPairs++; flippedCards = []; isLocked = false;
        document.getElementById('current-score').innerText = score;
        if (matchedPairs === levelsConfig[currentLevel].pairs) {
            clearInterval(timer); playSoundWin();
            setTimeout(() => { alert(`¡Ganaste! Puntaje: ${score}`); saveRecords(); switchScreen(menuScreen); loadRecords(); }, 500);
        }
    } else {
        score = Math.max(0, score - 20);
        document.getElementById('current-score').innerText = score;
        setTimeout(() => { playSoundFlip(); card1.classList.remove('flipped'); card2.classList.remove('flipped'); flippedCards = []; isLocked = false; }, 1000);
    }
}

function updateTime() {
    seconds++;
    document.getElementById('current-time').innerText = formatTime(seconds);
    if (score > 0) { score = Math.max(0, score - 5); document.getElementById('current-score').innerText = score; }
}

function formatTime(sec) { return `${Math.floor(sec/60).toString().padStart(2,'0')}:${(sec%60).toString().padStart(2,'0')}`; }

// --- RECORDS Y TABLA ---
function saveRecords() {
    let bestScore = localStorage.getItem('memoria_score') || 0;
    if (score > bestScore) localStorage.setItem('memoria_score', score);
    let bestTime = localStorage.getItem('memoria_time') || 9999;
    if (seconds < bestTime) localStorage.setItem('memoria_time', seconds);

    let history = JSON.parse(localStorage.getItem('memoria_history')) || [];
    history.push({ score: score, time: seconds });
    history.sort((a, b) => b.score - a.score || a.time - b.time);
    localStorage.setItem('memoria_history', JSON.stringify(history.slice(0, 5)));
}

function loadRecords() {
    document.getElementById('high-score').innerText = `${localStorage.getItem('memoria_score') || 0} Puntos`;
    let bt = localStorage.getItem('memoria_time');
    document.getElementById('best-time').innerText = bt ? formatTime(parseInt(bt)) : "00:00";
}
loadRecords();

function showLeaderboard() {
    switchScreen(leaderboardScreen);
    let history = JSON.parse(localStorage.getItem('memoria_history')) || [];
    const tbody = document.getElementById('leaderboard-body');
    tbody.innerHTML = history.length === 0 ? '<tr><td colspan="3">¡Aún no hay partidas!</td></tr>' : '';
    history.forEach((game, i) => {
        let icon = i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`;
        tbody.innerHTML += `<tr><td>${icon}</td><td>${game.score}</td><td>${formatTime(game.time)}</td></tr>`;
    });
}

// ==========================================
// ============= TRES EN RAYA ===============
// ==========================================
let tttBoard = ["", "", "", "", "", "", "", "", ""];
let currentPlayerTTT = "❌";
let isGameActiveTTT = true;
const tttCells = document.querySelectorAll('.ttt-cell');

function startTicTacToe() {
    tttBoard = ["", "", "", "", "", "", "", "", ""];
    currentPlayerTTT = "❌"; isGameActiveTTT = true;
    document.getElementById('ttt-status').innerText = `Turno de: ${currentPlayerTTT}`;
    tttCells.forEach(cell => { cell.innerText = ""; cell.style.color = "#333"; });
}

tttCells.forEach(cell => cell.addEventListener('click', (e) => {
    let idx = e.target.dataset.index;
    if (tttBoard[idx] !== "" || !isGameActiveTTT) return;
    tttBoard[idx] = currentPlayerTTT;
    e.target.innerText = currentPlayerTTT;
    e.target.style.color = currentPlayerTTT === "❌" ? "#ff4d4d" : "#0056b3";
    playSoundFlip();
    checkTTTWin();
}));

function checkTTTWin() {
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (let [a,b,c] of wins) {
        if (tttBoard[a] && tttBoard[a] === tttBoard[b] && tttBoard[a] === tttBoard[c]) {
            document.getElementById('ttt-status').innerText = `¡Gana ${currentPlayerTTT}! 🏆`;
            isGameActiveTTT = false; playSoundWin(); return;
        }
    }
    if (!tttBoard.includes("")) { document.getElementById('ttt-status').innerText = "¡Empate! 🤝"; isGameActiveTTT = false; return; }
    currentPlayerTTT = currentPlayerTTT === "❌" ? "⭕" : "❌";
    document.getElementById('ttt-status').innerText = `Turno de: ${currentPlayerTTT}`;
}
document.getElementById('btn-reset-ttt').addEventListener('click', startTicTacToe);

// ==========================================
// ================= SNAKE ==================
// ==========================================
const canvas = document.getElementById("snake-canvas");
const ctx = canvas.getContext("2d");
let snake, dx, dy, foodX, foodY, snakeScore, snakeInterval, changingDirection;

function startSnake() {
    snake = [{x: 200, y: 200}, {x: 180, y: 200}, {x: 160, y: 200}];
    dx = 20; dy = 0; snakeScore = 0; changingDirection = false;
    document.getElementById('snake-score').innerText = snakeScore;
    generateFood();
    if (snakeInterval) clearInterval(snakeInterval);
    snakeInterval = setInterval(mainSnake, 100);
}

function mainSnake() {
    if (hasGameEnded()) { clearInterval(snakeInterval); playSoundFlip(); alert(`Fin del juego. Puntos: ${snakeScore}`); return; }
    changingDirection = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawFood(); advanceSnake(); drawSnake();
}

function drawSnake() { snake.forEach((p, i) => { ctx.fillStyle = i===0?"#ffeb3b":"#72d919"; ctx.fillRect(p.x, p.y, 20, 20); ctx.strokeRect(p.x, p.y, 20, 20); }); }
function drawFood() { ctx.fillStyle = "#ff4d4d"; ctx.fillRect(foodX, foodY, 20, 20); }

function advanceSnake() {
    let head = {x: snake[0].x + dx, y: snake[0].y + dy};
    snake.unshift(head);
    if (snake[0].x === foodX && snake[0].y === foodY) { snakeScore+=10; document.getElementById('snake-score').innerText = snakeScore; playSoundMatch(); generateFood(); }
    else { snake.pop(); }
}

function generateFood() {
    foodX = Math.round((Math.random()*(canvas.width-20))/20)*20;
    foodY = Math.round((Math.random()*(canvas.height-20))/20)*20;
    snake.forEach(p => { if (p.x === foodX && p.y === foodY) generateFood(); });
}

function hasGameEnded() {
    for (let i=4; i<snake.length; i++) if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) return true;
    return snake[0].x < 0 || snake[0].x >= canvas.width || snake[0].y < 0 || snake[0].y >= canvas.height;
}

document.addEventListener("keydown", (e) => {
    if (changingDirection) return;
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key) && snakeScreen.classList.contains('active')) e.preventDefault();
    if (e.key === "ArrowLeft" && dx !== 20) { dx = -20; dy = 0; changingDirection = true; }
    if (e.key === "ArrowUp" && dy !== 20) { dx = 0; dy = -20; changingDirection = true; }
    if (e.key === "ArrowRight" && dx !== -20) { dx = 20; dy = 0; changingDirection = true; }
    if (e.key === "ArrowDown" && dy !== -20) { dx = 0; dy = 20; changingDirection = true; }
});