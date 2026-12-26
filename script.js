/* Game UI: input, rendering, saving. Rules live in logic.js. */
(function () {
    'use strict';

    const Logic = window.Logic2048;
    const Board = window.Leaderboard;
    const $ = (id) => document.getElementById(id);

    const KEYS = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right'
    };
    const SLIDE_MS = 110;
    const MAX_UNDO = 100;

    const store = {
        get(key) { try { return localStorage.getItem(key); } catch { return null; } },
        set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
    };

    const boardEl = $('board');
    const tilesEl = $('tiles');
    const modal = $('modal');
    const elements = new Map(); // tile id -> element

    let tiles = [];
    let state;
    let history = [];
    let best = Number(store.get('2048-highscore')) || 0;

    function savedGame() {
        try {
            const data = JSON.parse(store.get('2048-state'));
            const ok = data && Array.isArray(data.values) &&
                data.values.length === Logic.SIZE * Logic.SIZE &&
                data.values.every((v) => Number.isInteger(v) && v >= 0) &&
                data.values.some(Boolean) && Array.isArray(data.history);
            return ok ? data : null;
        } catch {
            return null;
        }
    }

    function save() {
        store.set('2048-state', JSON.stringify({ values: Logic.toValues(tiles), history, ...state }));
    }

    function record() {
        if (state.score > 0) Board.record(state.gameId, state.score);
    }

    function newGame() {
        if (state) record();
        state = { score: 0, moves: 0, won: false, over: false, gameId: Date.now() };
        history = [];
        tiles = [];
        Logic.spawn(tiles);
        Logic.spawn(tiles);
        closeModal();
        renderFresh();
        updateStats();
        save();
    }

    function resume(data) {
        tiles = Logic.fromValues(data.values);
        history = data.history;
        state = {
            score: Number(data.score) || 0,
            moves: Number(data.moves) || 0,
            won: Boolean(data.won),
            over: !Logic.canMove(tiles),
            gameId: data.gameId || Date.now()
        };
        renderFresh();
        updateStats();
        if (state.over) showModal(false);
    }

    function move(direction) {
        if (modal.open || state.over) return;
        const result = Logic.move(tiles, direction);
        if (!result.moved) return;

        history.push({ values: Logic.toValues(tiles), score: state.score, moves: state.moves, won: state.won });
        if (history.length > MAX_UNDO) history.shift();

        tiles = result.tiles;
        state.score += result.gained;
        state.moves++;
        const added = Logic.spawn(tiles);
        renderMove(result, added);

        const justWon = !state.won && result.merged.some((m) => m.tile.value === 2048);
        if (justWon) state.won = true;
        state.over = !Logic.canMove(tiles);

        updateStats(result.gained);
        save();

        if (justWon || state.over) {
            record();
            const gameId = state.gameId;
            const moves = state.moves;
            setTimeout(() => {
                // The player may have undone or restarted during the delay.
                if (state.gameId === gameId && state.moves === moves) showModal(justWon && !state.over);
            }, 350);
        }
    }

    function undo() {
        const previous = history.pop();
        if (!previous) return;
        tiles = Logic.fromValues(previous.values);
        state.score = previous.score;
        state.moves = previous.moves;
        state.won = previous.won;
        state.over = false;
        closeModal();
        renderFresh();
        updateStats();
        save();
    }

    function createTile(tile, extraClass) {
        const el = document.createElement('div');
        el.className = 'tile';
        const inner = document.createElement('div');
        inner.className = 'tile-inner tile-' + (tile.value > 2048 ? 'super' : tile.value);
        if (extraClass) inner.classList.add(extraClass);
        if (tile.value >= 1000) inner.classList.add('digits-' + String(tile.value).length);
        inner.textContent = tile.value;
        el.appendChild(inner);
        place(el, tile);
        tilesEl.appendChild(el);
        elements.set(tile.id, el);
    }

    function place(el, tile) {
        el.style.setProperty('--row', tile.row);
        el.style.setProperty('--col', tile.col);
    }

    function renderFresh() {
        tilesEl.textContent = '';
        elements.clear();
        tiles.forEach((t) => createTile(t, 'appear'));
        announce();
    }

    function renderMove(result, added) {
        const targets = new Map();
        result.merged.forEach((m) => m.from.forEach((id) => targets.set(id, m.tile)));

        // The two halves of a merge slide into place, then get removed.
        targets.forEach((target, id) => {
            const el = elements.get(id);
            if (!el) return;
            elements.delete(id);
            place(el, target);
            setTimeout(() => el.remove(), SLIDE_MS);
        });

        const mergedIds = new Set(result.merged.map((m) => m.tile.id));
        result.tiles.forEach((tile) => {
            if (mergedIds.has(tile.id)) createTile(tile, 'merge');
            else if (tile === added) createTile(tile, 'appear');
            else if (elements.has(tile.id)) place(elements.get(tile.id), tile);
        });
        announce();
    }

    function announce() {
        const values = Logic.toValues(tiles);
        const rows = [];
        for (let r = 0; r < Logic.SIZE; r++) {
            rows.push(values.slice(r * Logic.SIZE, (r + 1) * Logic.SIZE).map((v) => v || 'empty').join(', '));
        }
        $('announcer').textContent = rows.map((row, i) => `Row ${i + 1}: ${row}.`).join(' ');
    }

    function updateStats(gained) {
        if (state.score > best) {
            best = state.score;
            store.set('2048-highscore', String(best));
        }
        $('score').textContent = state.score;
        $('highScore').textContent = best;
        $('moves').textContent = state.moves;
        $('undoBtn').disabled = history.length === 0;

        const gain = $('scoreGain');
        gain.classList.remove('show');
        if (gained) {
            gain.textContent = '+' + gained;
            void gain.offsetWidth; // restart the animation
            gain.classList.add('show');
        }
    }

    function showModal(won) {
        if (modal.open) return;
        $('modalTitle').textContent = won ? '🎉 You made 2048!' : 'Game over';
        $('finalScore').textContent = state.score;
        $('finalMoves').textContent = state.moves;
        $('modalHighScore').textContent = best;
        $('keepGoingBtn').hidden = !won;
        $('modalUndoBtn').hidden = won || history.length === 0;
        modal.showModal();
    }

    function closeModal() {
        if (modal.open) modal.close();
    }

    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea') || modal.open) return;
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (KEYS[key]) {
            e.preventDefault();
            move(KEYS[key]);
        } else if (key === 'z') {
            undo();
        }
    });

    // Swipe (touch, pen or mouse drag) on the board only, so the page still scrolls.
    let start = null;
    boardEl.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary) return;
        start = { x: e.clientX, y: e.clientY };
        boardEl.setPointerCapture(e.pointerId);
    });
    boardEl.addEventListener('pointerup', (e) => {
        if (!start || !e.isPrimary) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        start = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
    });
    boardEl.addEventListener('pointercancel', () => { start = null; });

    $('newGameBtn').addEventListener('click', newGame);
    $('undoBtn').addEventListener('click', undo);
    $('playAgainBtn').addEventListener('click', newGame);
    $('modalUndoBtn').addEventListener('click', undo);
    $('keepGoingBtn').addEventListener('click', closeModal);

    // Theme
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = store.get('2048-theme') || (prefersDark ? 'dark' : 'light');
    $('themeBtn').addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        store.set('2048-theme', root.dataset.theme);
    });

    for (let i = 0; i < Logic.SIZE * Logic.SIZE; i++) {
        $('cells').appendChild(document.createElement('div'));
    }

    const data = savedGame();
    if (data) resume(data);
    else newGame();
})();
