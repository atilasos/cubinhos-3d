export function line(from, to) {
  const count = Math.max(...to.map((v, i) => Math.abs(v - from[i])));
  return Array.from({ length: count + 1 }, (_, n) =>
    from.map((v, i) => Math.round(v + ((to[i] - v) * n) / (count || 1))),
  );
}

export function shape(kind, from, to, height) {
  const [x0, y, z0] = from,
    [x1, , z1] = to;
  const cells = [];
  if (kind === 'line') return line(from, to);
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
    for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
      if (kind === 'walls' && x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
      if (
        kind === 'circle' &&
        ((2 * x - x0 - x1) / (Math.abs(x1 - x0) + 1)) ** 2 +
          ((2 * z - z0 - z1) / (Math.abs(z1 - z0) + 1)) ** 2 >
          1
      )
        continue;
      for (let i = 0; i < height; i++) cells.push([x, y + i, z]);
    }
  return cells;
}

export function placeStamp(piece, [x, y, z], turns) {
  return piece.map(([i, j, k, id]) => {
    for (let n = 0; n < turns; n++) [i, k] = [-k, i];
    return [x + i, y + j, z + k, id];
  });
}

export function mirrorCells(cells, width) {
  const unique = new Map();
  for (const [x, y, z, id] of cells) {
    for (const column of [x, width - 1 - x]) {
      const key = `${column},${y},${z}`;
      if (!unique.has(key)) unique.set(key, [column, y, z, id]);
    }
  }
  return [...unique.values()];
}

export function inside(size, [x, y, z], maxY = Infinity) {
  return x >= 0 && y >= 0 && z >= 0 && x < size.x && y < size.y && z < size.z && y <= maxY;
}
