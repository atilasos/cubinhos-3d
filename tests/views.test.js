import test from 'node:test';
import assert from 'node:assert/strict';
import { createModel, setVoxel } from '../src/model.js';
import { contentBounds, projectView, projectAllViews, materialCounts, VIEW_IDS } from '../src/views.js';

const GRASS = 'minecraft:grass_block';
const STONE = 'minecraft:stone';
const GOLD = 'minecraft:gold_block';

function cellAt(proj, col, row) {
  return proj.cells[row * proj.width + col];
}

// ── contentBounds ─────────────────────────────────────────────────────────────

test('contentBounds devolve null para modelo vazio', () => {
  assert.equal(contentBounds(createModel({ x: 4, y: 4, z: 4 })), null);
});

test('contentBounds envolve exatamente os blocos existentes', () => {
  const m = createModel({ x: 8, y: 8, z: 8 });
  setVoxel(m, 2, 1, 3, GRASS);
  setVoxel(m, 5, 4, 6, STONE);
  assert.deepEqual(contentBounds(m), { min: { x: 2, y: 1, z: 3 }, max: { x: 5, y: 4, z: 6 } });
});

// ── projectView: orientações ─────────────────────────────────────────────────

test('vista vazia tem dimensões 0', () => {
  const proj = projectView(createModel({ x: 4, y: 4, z: 4 }), 'front');
  assert.deepEqual(proj, { view: 'front', width: 0, height: 0, cells: [] });
});

test('frente: x cresce para a direita, y cresce para cima', () => {
  const m = createModel({ x: 4, y: 4, z: 4 });
  setVoxel(m, 0, 0, 0, GRASS);  // canto inferior esquerdo visto de frente
  setVoxel(m, 2, 1, 0, GOLD);
  const proj = projectView(m, 'front');
  assert.equal(proj.width, 3);   // x: 0..2
  assert.equal(proj.height, 2);  // y: 0..1
  assert.equal(cellAt(proj, 0, 1).id, GRASS);  // row 1 = y mínimo (baixo)
  assert.equal(cellAt(proj, 2, 0).id, GOLD);   // row 0 = y máximo (topo)
});

test('frente: o bloco mais próximo do observador (+z) tapa os de trás', () => {
  const m = createModel({ x: 2, y: 2, z: 4 });
  setVoxel(m, 0, 0, 0, STONE);  // fundo
  setVoxel(m, 0, 0, 3, GRASS);  // frente (z maior = mais perto da câmara FRENTE)
  const proj = projectView(m, 'front');
  assert.equal(cellAt(proj, 0, 0).id, GRASS);
  assert.equal(cellAt(proj, 0, 0).depth, 0);
});

test('trás: espelha horizontalmente a frente e vê o lado −z primeiro', () => {
  const m = createModel({ x: 3, y: 1, z: 2 });
  setVoxel(m, 0, 0, 0, GRASS);
  setVoxel(m, 2, 0, 1, GOLD);
  const proj = projectView(m, 'back');
  // Vista de trás: x máximo aparece à esquerda.
  assert.equal(cellAt(proj, 0, 0).id, GOLD);
  assert.equal(cellAt(proj, 2, 0).id, GRASS);
  assert.equal(cellAt(proj, 2, 0).depth, 0);  // z=0 é o lado próximo visto de trás
});

test('direita (câmara em −x): z cresce para a direita e vê x mínimo primeiro', () => {
  const m = createModel({ x: 3, y: 1, z: 3 });
  setVoxel(m, 0, 0, 0, GRASS);
  setVoxel(m, 2, 0, 2, GOLD);
  const proj = projectView(m, 'right');
  assert.equal(proj.width, 3);  // eixo z
  assert.equal(cellAt(proj, 0, 0).id, GRASS);
  assert.equal(cellAt(proj, 0, 0).depth, 0);
  assert.equal(cellAt(proj, 2, 0).id, GOLD);
});

test('esquerda (câmara em +x): espelho da direita e vê x máximo primeiro', () => {
  const m = createModel({ x: 3, y: 1, z: 3 });
  setVoxel(m, 0, 0, 0, GRASS);
  setVoxel(m, 2, 0, 2, GOLD);
  const proj = projectView(m, 'left');
  assert.equal(cellAt(proj, 0, 0).id, GOLD);
  assert.equal(cellAt(proj, 0, 0).depth, 0);
  assert.equal(cellAt(proj, 2, 0).id, GRASS);
});

test('cima: mapa com a frente (+z) em baixo e o bloco mais alto visível', () => {
  const m = createModel({ x: 2, y: 3, z: 2 });
  setVoxel(m, 0, 0, 1, GRASS);  // z máximo → última linha
  setVoxel(m, 0, 2, 1, GOLD);   // mais alto na mesma coluna → tapa
  setVoxel(m, 1, 0, 0, STONE);  // z mínimo → primeira linha
  const proj = projectView(m, 'top');
  assert.equal(proj.width, 2);
  assert.equal(proj.height, 2);
  assert.equal(cellAt(proj, 0, 1).id, GOLD);
  assert.equal(cellAt(proj, 0, 1).depth, 0);
  assert.equal(cellAt(proj, 1, 0).id, STONE);
});

test('projectAllViews devolve as 5 vistas', () => {
  const m = createModel({ x: 2, y: 2, z: 2 });
  setVoxel(m, 0, 0, 0, GRASS);
  const all = projectAllViews(m);
  assert.deepEqual(all.map((p) => p.view), VIEW_IDS);
  for (const proj of all) assert.equal(proj.cells.filter(Boolean).length, 1);
});

// ── materialCounts ────────────────────────────────────────────────────────────

test('materialCounts conta e ordena por quantidade decrescente', () => {
  const m = createModel({ x: 4, y: 1, z: 1 });
  setVoxel(m, 0, 0, 0, STONE);
  setVoxel(m, 1, 0, 0, GRASS);
  setVoxel(m, 2, 0, 0, STONE);
  setVoxel(m, 3, 0, 0, STONE);
  assert.deepEqual(materialCounts(m), [
    { id: STONE, count: 3 },
    { id: GRASS, count: 1 },
  ]);
});

test('materialCounts ignora ar e modelo vazio devolve lista vazia', () => {
  assert.deepEqual(materialCounts(createModel({ x: 2, y: 2, z: 2 })), []);
});
