// Projeções ortográficas do modelo voxel para o "Plano de construção".
// As orientações seguem o ViewCube (controls.js): FRENTE tem a câmara em +z,
// DIR em −x, ESQ em +x, ATRÁS em −z. Na vista de cima, a frente fica em baixo.

const AIR = 'minecraft:air';

export const VIEWS = {
  top:   { label: 'Cima' },
  front: { label: 'Frente' },
  back:  { label: 'Trás' },
  left:  { label: 'Esquerda' },
  right: { label: 'Direita' },
};

export const VIEW_IDS = Object.keys(VIEWS);

function cellId(model, x, y, z) {
  return model.cells[x * model.size.y * model.size.z + y * model.size.z + z];
}

export function contentBounds(model) {
  let min = null;
  let max = null;
  for (let x = 0; x < model.size.x; x += 1) {
    for (let y = 0; y < model.size.y; y += 1) {
      for (let z = 0; z < model.size.z; z += 1) {
        const id = cellId(model, x, y, z);
        if (!id || id === AIR) continue;
        if (!min) {
          min = { x, y, z };
          max = { x, y, z };
        } else {
          min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
          max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
        }
      }
    }
  }
  return min ? { min, max } : null;
}

// Para cada vista: dimensões do écran (width×height), profundidade do varrimento
// e a função que converte (col, row, depth) na coordenada voxel correspondente,
// com depth=0 na posição mais próxima do observador.
function viewMapping(viewId, { min, max }) {
  const X = max.x - min.x + 1;
  const Y = max.y - min.y + 1;
  const Z = max.z - min.z + 1;
  switch (viewId) {
    case 'top':
      return { width: X, height: Z, depthLen: Y, voxel: (c, r, d) => ({ x: min.x + c, y: max.y - d, z: min.z + r }) };
    case 'front':
      return { width: X, height: Y, depthLen: Z, voxel: (c, r, d) => ({ x: min.x + c, y: max.y - r, z: max.z - d }) };
    case 'back':
      return { width: X, height: Y, depthLen: Z, voxel: (c, r, d) => ({ x: max.x - c, y: max.y - r, z: min.z + d }) };
    case 'right':
      return { width: Z, height: Y, depthLen: X, voxel: (c, r, d) => ({ x: min.x + d, y: max.y - r, z: min.z + c }) };
    case 'left':
      return { width: Z, height: Y, depthLen: X, voxel: (c, r, d) => ({ x: max.x - d, y: max.y - r, z: max.z - c }) };
    default:
      throw new RangeError(`unknown view: ${viewId}`);
  }
}

// Projeta uma vista. cells é row-major (row 0 no topo do écran); cada célula é
// { id, depth } com o primeiro bloco não-ar visto do observador, ou null.
export function projectView(model, viewId, bounds = contentBounds(model)) {
  if (!bounds) return { view: viewId, width: 0, height: 0, cells: [] };
  const { width, height, depthLen, voxel } = viewMapping(viewId, bounds);
  const cells = Array(width * height).fill(null);
  for (let r = 0; r < height; r += 1) {
    for (let c = 0; c < width; c += 1) {
      for (let d = 0; d < depthLen; d += 1) {
        const { x, y, z } = voxel(c, r, d);
        const id = cellId(model, x, y, z);
        if (id && id !== AIR) {
          cells[r * width + c] = { id, depth: d };
          break;
        }
      }
    }
  }
  return { view: viewId, width, height, cells };
}

export function projectAllViews(model) {
  const bounds = contentBounds(model);
  return VIEW_IDS.map((viewId) => projectView(model, viewId, bounds));
}

// Lista de materiais: contagem de blocos por id, por ordem decrescente.
export function materialCounts(model) {
  const counts = new Map();
  for (const id of model.cells) {
    if (!id || id === AIR) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}
