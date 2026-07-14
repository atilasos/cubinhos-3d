import { getVoxel } from './model.js';

const AIR = 'minecraft:air';
const MAX_STEPS = 200;

// Faz DDA na grelha do model. Devolve:
//   { kind: 'voxel', voxel:[x,y,z], normal:[nx,ny,nz], ghostVoxel:[x',y',z']|null, distance }
//   { kind: 'floor', ghostVoxel:[x,0,z], distance }
//   { kind: 'layer', ghostVoxel:[x,plane,z], distance }   (com opts.plane)
//   null
// opts.maxY: voxels acima desta altura contam como ar (modo "só até esta camada");
//            um ghostVoxel que ficasse acima de maxY vem a null.
// opts.plane: altura do plano de trabalho — se o raio lhe chegar antes de um
//             voxel sólido, devolve um alvo 'layer' nessa camada.
export function castRay(model, ray, opts = {}) {
  const { maxY = Infinity, plane = null } = opts;
  const { origin, dir } = ray;
  const sx = model.size.x, sy = model.size.y, sz = model.size.z;

  let [ox, oy, oz] = origin;
  let [dx, dy, dz] = dir;
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len; dy /= len; dz /= len;

  const entry = enterBox(ox, oy, oz, dx, dy, dz, sx, sy, sz);
  if (entry === null) return null;
  const tEntry = entry.t;
  ox += dx * tEntry; oy += dy * tEntry; oz += dz * tEntry;
  let lastNormal = entry.normal;
  let t = 0;

  const planeHit = plane == null
    ? null
    : planeIntersection(ox, oy, oz, dx, dy, dz, plane, tEntry, sx, sz);

  function nearest(solidHit) {
    // Em empate ganha o sólido: visto de baixo, a face do voxel e o plano da
    // camada coincidem, e apagar/pintar têm de conseguir atingir o voxel.
    if (planeHit && (!solidHit || planeHit.distance < solidHit.distance)) return planeHit;
    return solidHit;
  }

  // Célula inicial presa aos limites: um raio que entra exatamente num plano
  // de fronteira (ex.: z=32.0) faria floor() cair na célula 32, fora do mundo,
  // e devolvia null — era isto que tornava os cliques "pequenos" de certas vistas.
  const x0 = Math.max(0, Math.min(sx - 1, Math.floor(ox)));
  const y0 = Math.max(0, Math.min(sy - 1, Math.floor(oy)));
  const z0 = Math.max(0, Math.min(sz - 1, Math.floor(oz)));
  let x = x0, y = y0, z = z0;
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const stepZ = dz > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tMaxX = dx !== 0 ? ((dx > 0 ? x0 + 1 - ox : ox - x0) * tDeltaX) : Infinity;
  let tMaxY = dy !== 0 ? ((dy > 0 ? y0 + 1 - oy : oy - y0) * tDeltaY) : Infinity;
  let tMaxZ = dz !== 0 ? ((dz > 0 ? z0 + 1 - oz : oz - z0) * tDeltaZ) : Infinity;

  for (let step = 0; step < MAX_STEPS; step += 1) {
    if (x < 0 || y < 0 || z < 0 || x >= sx || y >= sy || z >= sz) {
      return nearest(null);
    }
    const id = getVoxel(model, x, y, z);
    if (id !== AIR && y <= maxY) {
      const ghost = [x + lastNormal[0], y + lastNormal[1], z + lastNormal[2]];
      return nearest({
        kind: 'voxel',
        voxel: [x, y, z],
        normal: lastNormal,
        ghostVoxel: ghost[1] > maxY ? null : ghost,
        distance: tEntry + t,
      });
    }
    if (dy < 0 && y === 0 && stepY === -1) {
      const tToFloor = ((0 - oy) / dy);
      // Só é chão se o raio atingir y=0 ainda DENTRO desta célula — se sair
      // primeiro por uma face lateral (tMaxX/tMaxZ), pode haver um bloco ao
      // lado; sem este guarda, partir blocos assentes no chão falhava ao
      // apontar para a face lateral.
      if (tToFloor > 0 && tToFloor <= tMaxY && tToFloor <= tMaxX && tToFloor <= tMaxZ) {
        const fx = ox + dx * tToFloor;
        const fz = oz + dz * tToFloor;
        const gx = Math.max(0, Math.min(sx - 1, Math.floor(fx)));
        const gz = Math.max(0, Math.min(sz - 1, Math.floor(fz)));
        return nearest({ kind: 'floor', ghostVoxel: [gx, 0, gz], distance: tEntry + tToFloor });
      }
    }
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      t = tMaxX; x += stepX; tMaxX += tDeltaX; lastNormal = [-stepX, 0, 0];
    } else if (tMaxY < tMaxZ) {
      t = tMaxY; y += stepY; tMaxY += tDeltaY; lastNormal = [0, -stepY, 0];
    } else {
      t = tMaxZ; z += stepZ; tMaxZ += tDeltaZ; lastNormal = [0, 0, -stepZ];
    }
  }
  return nearest(null);
}

// Interseção do raio com o plano horizontal y=plane, restrita à área do mundo.
function planeIntersection(ox, oy, oz, dx, dy, dz, plane, tEntry, sx, sz) {
  if (Math.abs(dy) < 1e-9) return null;
  const t = (plane - oy) / dy;
  if (t <= 0) return null;
  const px = ox + dx * t;
  const pz = oz + dz * t;
  if (px < 0 || px > sx || pz < 0 || pz > sz) return null;
  const gx = Math.max(0, Math.min(sx - 1, Math.floor(px)));
  const gz = Math.max(0, Math.min(sz - 1, Math.floor(pz)));
  return { kind: 'layer', ghostVoxel: [gx, plane, gz], distance: tEntry + t };
}

function enterBox(ox, oy, oz, dx, dy, dz, sx, sy, sz) {
  if (ox >= 0 && ox <= sx && oy >= 0 && oy <= sy && oz >= 0 && oz <= sz) {
    return { t: 0, normal: [0, 0, 0] };
  }
  let tMin = 0, tMax = Infinity;
  let entryAxis = -1;
  const axes = [[ox, dx, sx], [oy, dy, sy], [oz, dz, sz]];
  for (let i = 0; i < 3; i += 1) {
    const [o, d, s] = axes[i];
    if (Math.abs(d) < 1e-9) {
      if (o < 0 || o > s) return null;
    } else {
      let t1 = (0 - o) / d;
      let t2 = (s - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > tMin) { tMin = t1; entryAxis = i; }
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  const normal = [0, 0, 0];
  if (entryAxis >= 0) {
    // Entry face's outward normal = opposite of direction along the entry axis.
    const dOnAxis = axes[entryAxis][1];
    normal[entryAxis] = dOnAxis > 0 ? -1 : 1;
  }
  return { t: tMin, normal };
}
