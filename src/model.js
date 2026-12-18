import { restoreBlock } from './blocks.js';
export const DEFAULT_SIZE = Object.freeze({ x: 64, y: 32, z: 64 });
const AIR = 'minecraft:air';

export function createModel(size = DEFAULT_SIZE) {
  const normalized = normalizeSize(size);
  return {
    size: normalized,
    cells: Array(normalized.x * normalized.y * normalized.z).fill(AIR),
  };
}

function normalizeSize(size) {
  const normalized = {
    x: Number(size.x),
    y: Number(size.y),
    z: Number(size.z),
  };
  for (const [axis, value] of Object.entries(normalized)) {
    if (!Number.isInteger(value) || value <= 0 || value > 64) {
      throw new RangeError(`invalid ${axis} size: ${value}`);
    }
  }
  return normalized;
}

export function indexOf(model, x, y, z) {
  assertInBounds(model, x, y, z);
  return x * model.size.y * model.size.z + y * model.size.z + z;
}

export function assertInBounds(model, x, y, z) {
  if (
    ![x, y, z].every(Number.isInteger) ||
    x < 0 ||
    y < 0 ||
    z < 0 ||
    x >= model.size.x ||
    y >= model.size.y ||
    z >= model.size.z
  ) {
    throw new RangeError(`voxel coordinate out of bounds: ${x},${y},${z}`);
  }
}

export function getVoxel(model, x, y, z) {
  return model.cells[indexOf(model, x, y, z)];
}

export function setVoxel(model, x, y, z, blockId) {
  model.cells[indexOf(model, x, y, z)] = blockId || AIR;
  return model;
}

export function fillLayer(model, y, blockId) {
  if (!Number.isInteger(y) || y < 0 || y >= model.size.y) {
    throw new RangeError(`layer out of bounds: ${y}`);
  }
  for (let x = 0; x < model.size.x; x += 1) {
    for (let z = 0; z < model.size.z; z += 1) {
      model.cells[indexOf(model, x, y, z)] = blockId || AIR;
    }
  }
  return model;
}

export function clearModel(model) {
  model.cells.fill(AIR);
  return model;
}

// As obras antigas e as estruturas recortadas mantêm a altura e ficam ao centro.
export function loadCentered(target, source, supported = () => true) {
  const { size } = target;
  if (Object.keys(size).some((axis) => source.size[axis] > size[axis])) {
    throw new RangeError(`O limite é ${size.x} × ${size.z} no chão e ${size.y} em altura.`);
  }
  const dx = Math.floor((size.x - source.size.x) / 2);
  const dz = Math.floor((size.z - source.size.z) / 2);
  let dropped = 0;
  clearModel(target);
  source.cells.forEach((id, i) => {
    if (id === AIR) return;
    if (!supported(id)) {
      dropped++;
      return;
    }
    const x = Math.floor(i / (source.size.y * source.size.z));
    const y = Math.floor(i / source.size.z) % source.size.y;
    setVoxel(target, x + dx, y, (i % source.size.z) + dz, id);
  });
  return dropped;
}

// Codifica sequências iguais (incluindo o ar) uma só vez. Em padrões
// alternados, usa a codificação de um carácter por célula das cópias antigas.
export function packCells({ size, cells }) {
  const palette = [];
  const codes = new Map();
  const runs = [];
  for (let start = 0; start < cells.length;) {
    const id = cells[start];
    if (!codes.has(id)) {
      codes.set(id, palette.length);
      palette.push(id);
    }
    let end = start + 1;
    while (end < cells.length && cells[end] === id) end++;
    runs.push(codes.get(id), end - start);
    start = end;
  }
  if (runs.length * 3 < cells.length) return { size, palette, runs };
  const data = cells.map((id) => String.fromCharCode(codes.get(id) + 65)).join('');
  return { size, palette, data };
}

export function serializeModel(model) {
  return JSON.stringify({ version: 2, ...packCells(model) });
}

export function deserializeModel(json) {
  const { size, palette, runs, data, cells } = typeof json === 'string' ? JSON.parse(json) : json;
  const model = createModel(size);
  const length = model.cells.length;
  const invalid = () => {
    throw new Error('project file does not match model dimensions');
  };
  if (Array.isArray(cells)) {
    if (cells.length !== length) invalid();
    model.cells = cells.map((cell) => (typeof cell === 'string' ? cell : AIR));
  } else {
    if (!Array.isArray(palette) || !palette.every((id) => typeof id === 'string')) invalid();
    if (typeof data === 'string') {
      if (data.length !== length) invalid();
      for (let i = 0; i < length; i++) {
        const id = palette[data.charCodeAt(i) - 65];
        if (id === undefined) invalid();
        model.cells[i] = id;
      }
    } else {
      if (!Array.isArray(runs)) invalid();
      let offset = 0;
      for (let i = 0; i < runs.length; i += 2) {
        const code = runs[i],
          count = runs[i + 1];
        if (
          !Number.isInteger(code) ||
          palette[code] === undefined ||
          !Number.isInteger(count) ||
          count <= 0 ||
          offset + count > length
        )
          invalid();
        model.cells.fill(palette[code], offset, offset + count);
        offset += count;
      }
      if (offset !== length) invalid();
    }
  }
  for (const id of new Set(model.cells)) restoreBlock(id);
  return model;
}

export function createHistory(model, limit = 50) {
  const undoStack = [{ snapshot: serializeModel(model) }];
  const redoStack = [];
  return {
    canUndo: () => undoStack.length > 1,
    canRedo: () => redoStack.length > 0,
    snapshot: () => undoStack.at(-1).snapshot,
    commit(current, transition) {
      undoStack.push({ snapshot: serializeModel(current), transition });
      if (undoStack.length > limit) undoStack.shift();
      redoStack.length = 0;
    },
    undo(current, restore) {
      if (undoStack.length <= 1) return false;
      redoStack.push(undoStack.pop());
      current.cells = deserializeModel(undoStack.at(-1).snapshot).cells;
      const change = redoStack.at(-1).transition;
      if (change) restore?.(structuredClone(change.before));
      return true;
    },
    redo(current, restore) {
      if (redoStack.length === 0) return false;
      const next = redoStack.pop();
      undoStack.push(next);
      current.cells = deserializeModel(next.snapshot).cells;
      if (next.transition) restore?.(structuredClone(next.transition.after));
      return true;
    },
    reset(current) {
      undoStack.length = 0;
      redoStack.length = 0;
      undoStack.push({ snapshot: serializeModel(current) });
    },
  };
}
