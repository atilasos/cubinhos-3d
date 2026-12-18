import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createModel, setVoxel } from '../src/model.js';
import { castRay } from '../src/raycaster.js';

test('castRay hits empty model on floor plane', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [16, 20, 16], dir: [0, -1, 0] });
  assert.equal(hit.kind, 'floor');
  assert.deepEqual(hit.ghostVoxel, [16, 0, 16]);
});

test('castRay hits placed voxel and reports face', () => {
  const model = createModel();
  setVoxel(model, 16, 0, 16, 'minecraft:stone');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [16, 0, 16]);
  assert.deepEqual(hit.normal, [0, 1, 0]);
  assert.deepEqual(hit.ghostVoxel, [16, 1, 16]);
});

test('castRay returns null when ray misses the world', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [-100, 50, -100], dir: [-1, 0, 0] });
  assert.equal(hit, null);
});

test('castRay hits side face from horizontal ray', () => {
  const model = createModel();
  setVoxel(model, 10, 5, 10, 'minecraft:stone');
  const hit = castRay(model, { origin: [0, 5.5, 10.5], dir: [1, 0, 0] });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [10, 5, 10]);
  assert.deepEqual(hit.normal, [-1, 0, 0]);
  assert.deepEqual(hit.ghostVoxel, [9, 5, 10]);
});

test('castRay reports correct distance to voxel', () => {
  const model = createModel();
  setVoxel(model, 10, 0, 0, 'minecraft:stone');
  const hit = castRay(model, { origin: [0.5, 0.5, 0.5], dir: [1, 0, 0] });
  // ray enters voxel at x=10 from -X face after 9.5 units (10 - 0.5)
  assert.ok(Math.abs(hit.distance - 9.5) < 0.01, `expected ~9.5, got ${hit.distance}`);
});

test('castRay reports correct distance to floor', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [16, 20, 16], dir: [0, -1, 0] });
  // floor at y=0, origin at y=20 → distance 20
  assert.equal(hit.kind, 'floor');
  assert.ok(Math.abs(hit.distance - 20) < 0.01, `expected ~20, got ${hit.distance}`);
});

test('castRay sets normal correctly when origin is outside and first cell is solid', () => {
  const model = createModel();
  setVoxel(model, 0, 15, 15, 'minecraft:stone');
  const hit = castRay(model, { origin: [-5, 15.5, 15.5], dir: [1, 0, 0] });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [0, 15, 15]);
  assert.deepEqual(hit.normal, [-1, 0, 0]);
  assert.deepEqual(hit.ghostVoxel, [-1, 15, 15]);
});

// ── opts.maxY e opts.plane (modo camadas) ────────────────────────────────────

test('maxY: voxels acima da camada contam como ar', () => {
  const model = createModel();
  setVoxel(model, 16, 5, 16, 'minecraft:stone');
  setVoxel(model, 16, 1, 16, 'minecraft:dirt');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { maxY: 2 });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [16, 1, 16]);
});

test('maxY: ghostVoxel acima do corte vem a null', () => {
  const model = createModel();
  setVoxel(model, 16, 2, 16, 'minecraft:stone');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { maxY: 2 });
  assert.equal(hit.kind, 'voxel');
  assert.equal(hit.ghostVoxel, null);
});

test('plane: raio sobre modelo vazio devolve alvo layer na camada', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { plane: 3 });
  assert.equal(hit.kind, 'layer');
  assert.deepEqual(hit.ghostVoxel, [16, 3, 16]);
});

test('plane: voxel mais próximo do que o plano ganha', () => {
  const model = createModel();
  setVoxel(model, 16, 8, 16, 'minecraft:stone');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { plane: 3 });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [16, 8, 16]);
});

test('plane: plano mais próximo do que o voxel ganha', () => {
  const model = createModel();
  setVoxel(model, 16, 1, 16, 'minecraft:stone');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { plane: 5 });
  assert.equal(hit.kind, 'layer');
  assert.deepEqual(hit.ghostVoxel, [16, 5, 16]);
});

test('plane: visto de baixo também acerta na camada', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [16.5, 1, 16.5], dir: [0, 1, 0] }, { plane: 6 });
  assert.equal(hit.kind, 'layer');
  assert.deepEqual(hit.ghostVoxel, [16, 6, 16]);
});

test('plane: raio que sai do mundo sem cruzar o plano devolve null', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [1, 0, 0] }, { plane: 3 });
  assert.equal(hit, null);
});

test('maxY e plane juntos: corte esconde o bloco e o plano recebe o alvo', () => {
  const model = createModel();
  setVoxel(model, 16, 8, 16, 'minecraft:stone');
  const hit = castRay(model, { origin: [16.5, 20, 16.5], dir: [0, -1, 0] }, { maxY: 3, plane: 3 });
  assert.equal(hit.kind, 'layer');
  assert.deepEqual(hit.ghostVoxel, [16, 3, 16]);
});

test('plane: em empate exato o voxel ganha (visto de baixo)', () => {
  const model = createModel();
  setVoxel(model, 5, 2, 5, 'minecraft:stone');
  const hit = castRay(model, { origin: [5.5, 0.2, 5.5], dir: [0, 1, 0] }, { plane: 2 });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [5, 2, 5]);
});

test('face lateral de um bloco no chão ganha ao plano do chão (partir em modo jogo)', () => {
  const model = createModel();
  setVoxel(model, 5, 0, 5, 'minecraft:stone');
  // Olhar quase horizontal, ligeiramente para baixo, apontado à face -x do bloco.
  const hit = castRay(model, { origin: [3.5, 0.5, 5.5], dir: [1, -0.1, 0] });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [5, 0, 5]);
  assert.deepEqual(hit.normal, [-1, 0, 0]);
});

test('chão continua a funcionar quando não há blocos no caminho', () => {
  const model = createModel();
  const hit = castRay(model, { origin: [3.5, 0.5, 5.5], dir: [1, -0.1, 0] });
  assert.equal(hit.kind, 'floor');
});

test('raio que entra exatamente na fronteira do mundo não devolve null', () => {
  const model = createModel();
  // Entrada exata em y=32.0 (topo do mundo), a descer: tem de chegar ao chão.
  const hit = castRay(model, { origin: [16.5, 40, 16.5], dir: [0, -1, 0] });
  assert.equal(hit.kind, 'floor');
  assert.deepEqual(hit.ghostVoxel, [16, 0, 16]);
});

test('vista de frente: raio quase horizontal entra por z=64 e parte a fila do chão', () => {
  const model = createModel();
  setVoxel(model, 12, 0, 15, 'minecraft:grass_block');
  // Câmara FRENTE (fora do mundo, +z), apontada ao centro da face frontal.
  const hit = castRay(model, { origin: [16, 12.056, 72], dir: [-3.5, -11.556, -56] });
  assert.equal(hit.kind, 'voxel');
  assert.deepEqual(hit.voxel, [12, 0, 15]);
  assert.deepEqual(hit.normal, [0, 0, 1]);
});

test('vista oblíqua alcança o centro de todos os 4096 quadrados do chão', () => {
  const model = createModel();
  const origin = [84, 125, 108];
  for (let x=0; x<64; x++) for (let z=0; z<64; z++) {
    const dir = [x+.5-origin[0], -origin[1], z+.5-origin[2]];
    const hit = castRay(model, {origin, dir});
    assert.deepEqual(hit?.ghostVoxel, [x, 0, z]);
  }
});
