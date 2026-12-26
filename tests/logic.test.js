const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

const play = (values, dir) => {
    const r = L.move(L.fromValues(values), dir);
    return { values: L.toValues(r.tiles), gained: r.gained, moved: r.moved, merged: r.merged };
};
const row = (a) => [...a, ...Array(12).fill(0)];
const col = (a) => Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? a[i / 4] : 0));

test('slides and merges in all four directions', () => {
    assert.deepStrictEqual(play(row([2, 0, 2, 4]), 'left').values, row([4, 4, 0, 0]));
    assert.deepStrictEqual(play(row([2, 0, 2, 4]), 'right').values, row([0, 0, 4, 4]));
    assert.deepStrictEqual(play(col([2, 0, 2, 4]), 'up').values, col([4, 4, 0, 0]));
    assert.deepStrictEqual(play(col([2, 0, 2, 4]), 'down').values, col([0, 0, 4, 4]));
});

test('a tile merges only once per move, nearest the wall first', () => {
    assert.deepStrictEqual(play(row([2, 2, 2, 2]), 'left').values, row([4, 4, 0, 0]));
    assert.deepStrictEqual(play(row([4, 4, 8, 0]), 'left').values, row([8, 8, 0, 0]));
    assert.deepStrictEqual(play(row([2, 2, 2, 0]), 'right').values, row([0, 0, 2, 4]));
});

test('score gain and merge sources are reported', () => {
    const r = play(row([2, 2, 4, 4]), 'left');
    assert.strictEqual(r.gained, 12);
    assert.strictEqual(r.merged.length, 2);
    assert.strictEqual(r.merged[0].from.length, 2);
});

test('a move that changes nothing is not a move', () => {
    assert.strictEqual(play(row([2, 4, 8, 16]), 'left').moved, false);
});

test('canMove is false only for a full board with no pairs', () => {
    const stuck = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
    assert.strictEqual(L.canMove(L.fromValues(stuck)), false);
    assert.strictEqual(L.canMove(L.fromValues([...stuck.slice(0, 15), 4])), true);
    assert.strictEqual(L.canMove(L.fromValues([...stuck.slice(0, 15), 0])), true);
});

test('spawn fills an empty cell and does nothing on a full board', () => {
    const tiles = L.fromValues(row([2, 0, 0, 0]));
    const t = L.spawn(tiles, () => 0);
    assert.strictEqual(tiles.length, 2);
    assert.strictEqual(t.value, 2);
    assert.strictEqual(L.spawn(L.fromValues(Array(16).fill(2))), null);
});
