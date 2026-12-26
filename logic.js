/* Pure 2048 rules. No DOM, so it can be tested with Node. */
(function (root) {
    'use strict';

    const SIZE = 4;
    let nextId = 1;

    const makeTile = (value, row, col) => ({ id: nextId++, value, row, col });

    function fromValues(values) {
        const tiles = [];
        values.forEach((v, i) => {
            if (v) tiles.push(makeTile(v, Math.floor(i / SIZE), i % SIZE));
        });
        return tiles;
    }

    function toValues(tiles) {
        const values = Array(SIZE * SIZE).fill(0);
        tiles.forEach((t) => { values[t.row * SIZE + t.col] = t.value; });
        return values;
    }

    // Cell `pos` of line `line`, counted from the wall the tiles move towards.
    function cell(direction, line, pos) {
        switch (direction) {
            case 'left': return { row: line, col: pos };
            case 'right': return { row: line, col: SIZE - 1 - pos };
            case 'up': return { row: pos, col: line };
            case 'down': return { row: SIZE - 1 - pos, col: line };
            default: throw new Error('Unknown direction: ' + direction);
        }
    }

    function move(tiles, direction) {
        const at = new Map(tiles.map((t) => [t.row + ',' + t.col, t]));
        const result = [];
        const merged = [];
        let gained = 0;
        let moved = false;

        for (let line = 0; line < SIZE; line++) {
            const queue = [];
            for (let pos = 0; pos < SIZE; pos++) {
                const { row, col } = cell(direction, line, pos);
                const tile = at.get(row + ',' + col);
                if (tile) queue.push(tile);
            }
            for (let i = 0, pos = 0; i < queue.length; i++, pos++) {
                const a = queue[i];
                const b = queue[i + 1];
                const to = cell(direction, line, pos);
                if (b && a.value === b.value) {
                    const tile = makeTile(a.value * 2, to.row, to.col);
                    result.push(tile);
                    merged.push({ tile, from: [a.id, b.id] });
                    gained += tile.value;
                    moved = true;
                    i++;
                } else {
                    if (a.row !== to.row || a.col !== to.col) moved = true;
                    result.push({ ...a, ...to });
                }
            }
        }
        return { tiles: result, merged, gained, moved };
    }

    // Adds a 2 (90%) or 4 (10%) to a random empty cell. Mutates `tiles`.
    function spawn(tiles, random = Math.random) {
        const empty = toValues(tiles)
            .map((v, i) => (v ? -1 : i))
            .filter((i) => i >= 0);
        if (!empty.length) return null;
        const i = empty[Math.floor(random() * empty.length)];
        const tile = makeTile(random() < 0.9 ? 2 : 4, Math.floor(i / SIZE), i % SIZE);
        tiles.push(tile);
        return tile;
    }

    function canMove(tiles) {
        if (tiles.length < SIZE * SIZE) return true;
        return ['left', 'up'].some((d) => move(tiles, d).merged.length > 0);
    }

    const api = { SIZE, fromValues, toValues, move, spawn, canMove };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.Logic2048 = api;
})(this);
