import { test } from 'node:test';
import assert from 'node:assert/strict';
import { templates, newDesign, stamps } from '../src/designs.js';
import { instructions, rowRuns, column } from '../src/guide.js';
import { createHistory, createModel, setVoxel } from '../src/model.js';
import { contentBounds, materialCounts } from '../src/views.js';
import { exportMcStructure, importMcStructure } from '../src/mcstructure.js';
import { generateBuilderCode } from '../src/makecode.js';
import { inside, line, shape, mirrorCells, placeStamp } from '../src/brush.js';
import { mural } from '../src/pixels.js';
import { pack, unpack } from '../src/copies.js';

const stone = 'minecraft:stone',
  dirt = 'minecraft:dirt';

test('o mundo vazio não gera passos fictícios', () => {
  assert.equal(instructions(newDesign(0)), null);
});
for (const [i, [name, piece]] of templates.entries()) {
  if (!i) continue;
  test(name + ' pode ser reconstruído a partir das filas do guia', () => {
    const model = newDesign(i),
      rebuilt = createModel();
    const { min } = contentBounds(model);
    const { layers, materials } = instructions(model);
    assert.deepEqual(
      materials.map(({ id, count }) => ({ id, count })),
      materialCounts(model),
    );
    const total = layers.reduce((n, layer) => n + layer.total, 0);
    assert.equal(total, piece.length);
    layers.forEach(({ rows, total, parts }, y) => {
      let n = 0;
      rows.forEach((row, z) => {
        for (const { start, end, material } of rowRuns(row)) {
          const id = parts.find((m) => m.key === material.key).id;
          for (let x = start; x <= end; x++) {
            setVoxel(rebuilt, min.x + x, min.y + y, min.z + z, id);
            n++;
          }
        }
      });
      assert.equal(n, total);
      assert.equal(
        n,
        parts.reduce((sum, m) => sum + m.count, 0),
      );
    });
    assert.deepEqual(rebuilt, model);
    assert.deepEqual(importMcStructure(exportMcStructure(model)).model, model);
    assert.equal(generateBuilderCode(model).stats.placed, total);
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack(model, {})))), model);
  });
}

test('A1 fixo, colunas até AF, buracos, camadas vazias e blocos sem apoio', () => {
  const model = createModel();
  setVoxel(model, 0, 3, 5, stone);
  setVoxel(model, 31, 5, 6, dirt);
  const { layers } = instructions(model);
  assert.equal(layers.length, 3);
  assert.deepEqual(layers[1].parts, []);
  assert.equal(layers[2].rows[1][31].id, dirt);
  assert.equal(layers[2].unsupported, true);
  assert.equal(column(25), 'Z');
  assert.equal(column(26), 'AA');
  assert.equal(column(31), 'AF');
  assert.deepEqual(
    rowRuns([stone, stone, null, stone, dirt]).map(({ start, end }) => [start, end]),
    [
      [0, 1],
      [3, 3],
      [4, 4],
    ],
  );
});

test('pinceladas rápidas atravessam todos os quadrados e as paredes ficam ocas', () => {
  assert.equal(line([0, 2, 1], [31, 2, 1]).length, 32);
  assert.deepEqual(line([1, 1, 1], [1, 1, 1]), [[1, 1, 1]]);
  const walls = shape('walls', [5, 1, 7], [1, 1, 3], 4);
  assert.equal(walls.length, 64);
  assert(!walls.some(([x, , z]) => x === 3 && z === 4));
  assert.equal(shape('floor', [0, 0, 0], [1, 0, 1], 2).length, 8);
  assert.equal(shape('circle', [0, 0, 0], [4, 0, 4], 1).length, 21);
});

test('rotação e espelho mantêm materiais e respeitam o corte de camada', () => {
  const size = createModel().size;
  for (const [, piece] of stamps) {
    const cells = placeStamp(piece, [16, 0, 16], 4);
    assert.deepEqual(cells, placeStamp(piece, [16, 0, 16], 0));
    assert(mirrorCells(cells, 32).every((p) => inside(size, p)));
  }
  assert.deepEqual(mirrorCells([[5, 1, 6, dirt]], 32), [
    [5, 1, 6, dirt],
    [26, 1, 6, dirt],
  ]);
  assert.equal(inside(size, [1, 5, 3], 4), false);
});
test('o desenho recorta margens e mantém a orientação na parede e no chão', () => {
  const pixels = Array(169).fill(null);
  pixels[14] = stone;
  pixels[42] = dirt;
  assert.deepEqual(mural(pixels, false, 1), [
    [-1, 2, 0, stone],
    [1, 0, 0, dirt],
  ]);
  assert.deepEqual(mural(pixels, true, 2), [
    [-1, 0, -1, stone],
    [-1, 1, -1, stone],
    [1, 0, 1, dirt],
    [1, 1, 1, dirt],
  ]);
});
test('trocar de obra, desfazer e refazer recupera o plano correspondente', () => {
  const model = newDesign(1),
    history = createHistory(model);
  model.cells = newDesign(3).cells;
  history.commit(model, { before: { name: 'A' }, after: { name: 'B' } });
  history.undo(model, (state) => assert.equal(state.name, 'A'));
  assert.deepEqual(model, newDesign(1));
  history.redo(model, (state) => assert.equal(state.name, 'B'));
  assert.deepEqual(model, newDesign(3));
});
