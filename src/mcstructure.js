import { DEFAULT_SIZE, createModel, getVoxel, setVoxel } from './model.js';
import { contentBounds } from './views.js';
import { BLOCK_BY_ID, blockVersion, variant } from './blocks.js';
import { NbtWriter, isByte, parseNbt } from './nbt.js';

const AIR = 'minecraft:air';
const BLOCK_VERSION = 17959425;

export function flattenIndexZYX(size, x, y, z) {
  return x * size.y * size.z + y * size.z + z;
}

export function buildPalette(model) {
  const palette = [AIR];
  const seen = new Set(palette);
  for (let x = 0; x < model.size.x; x += 1) {
    for (let y = 0; y < model.size.y; y += 1) {
      for (let z = 0; z < model.size.z; z += 1) {
        const block = getVoxel(model, x, y, z) || AIR;
        if (!seen.has(block)) {
          seen.add(block);
          palette.push(block);
        }
      }
    }
  }
  return palette;
}

// O ficheiro para o jogo usa a mesma origem que o guia e o MakeCode.
// O menu da obra continua a permitir guardar a grelha inteira.
export function cropToBuild(model) {
  const bounds = contentBounds(model);
  if (!bounds) return null;
  const { min, max } = bounds;
  const result = createModel({ x: max.x - min.x + 1, y: max.y - min.y + 1, z: max.z - min.z + 1 });
  for (let x = min.x; x <= max.x; x++)
    for (let y = min.y; y <= max.y; y++)
      for (let z = min.z; z <= max.z; z++) {
        setVoxel(result, x - min.x, y - min.y, z - min.z, getVoxel(model, x, y, z));
      }
  return result;
}

export function exportMcStructure(model) {
  const palette = buildPalette(model);
  const entries = [];
  const indices = new Map();
  function add(entry) {
    const signature = JSON.stringify(entry);
    if (!indices.has(signature)) {
      indices.set(signature, entries.length);
      entries.push(entry);
    }
    return indices.get(signature);
  }
  const paletteIndex = new Map(
    palette.map((key) => {
      const block = BLOCK_BY_ID[key];
      return [
        key,
        [
          add({
            name: block?.id ?? key,
            states: block?.states ?? {},
            version: block ? blockVersion(block) : BLOCK_VERSION,
          }),
          block?.secondary ? add(block.secondary) : -1,
        ],
      ];
    }),
  );
  const volume = model.size.x * model.size.y * model.size.z;
  const primary = new Array(volume).fill(0);
  const secondary = new Array(volume).fill(-1);

  for (let x = 0; x < model.size.x; x += 1) {
    for (let y = 0; y < model.size.y; y += 1) {
      for (let z = 0; z < model.size.z; z += 1) {
        const flat = flattenIndexZYX(model.size, x, y, z);
        [primary[flat], secondary[flat]] = paletteIndex.get(getVoxel(model, x, y, z) || AIR);
      }
    }
  }

  const writer = new NbtWriter();
  return writer.rootCompound(() => {
    writer.int('format_version', 1);
    writer.intList('size', [model.size.x, model.size.y, model.size.z]);
    writer.compound('structure', () => {
      writer.listOfIntLists('block_indices', [primary, secondary]);
      writer.emptyCompoundList('entities');
      writer.compound('palette', () => {
        writer.compound('default', () => {
          writer.compoundList(
            'block_palette',
            entries.map(({ name, states, version }) => (itemWriter) => {
              itemWriter.string('name', name);
              itemWriter.compound('states', () => {
                for (const [key, value] of Object.entries(states)) {
                  if (typeof value === 'boolean') itemWriter.byte(key, Number(value));
                  else if (typeof value === 'string') itemWriter.string(key, value);
                  else itemWriter.int(key, value);
                }
              });
              itemWriter.int('version', version);
            }),
          );
          writer.emptyCompound('block_position_data');
        });
      });
    });
    writer.intList('structure_world_origin', [0, 0, 0]);
  });
}

export function importMcStructure(bytes) {
  const root = parseNbt(bytes);
  const warnings = [];
  const size = readSize(root.size);
  const volume = size.x * size.y * size.z;
  const structure = requiredCompound(root.structure, 'structure');
  const blockIndices = readBlockIndices(structure.block_indices, volume);
  const palette = readPalette(structure.palette);

  if (Array.isArray(structure.entities) && structure.entities.length > 0) {
    warnings.push('As entidades ficam de fora.');
  }

  const defaultPalette = structure.palette?.default;
  if (defaultPalette?.block_position_data && Object.keys(defaultPalette.block_position_data).length > 0) {
    warnings.push('Dados avançados como textos e inventários não são guardados.');
  }

  const variants = new Map();
  const model = createModel(size);
  const primary = blockIndices[0];
  let invalidPaletteIndexes = 0;
  for (let x = 0; x < size.x; x += 1) {
    for (let y = 0; y < size.y; y += 1) {
      for (let z = 0; z < size.z; z += 1) {
        const flat = flattenIndexZYX(size, x, y, z);
        const paletteIndex = primary[flat];
        let block = AIR;
        if (paletteIndex === -1) {
          block = AIR;
        } else if (Number.isInteger(paletteIndex) && paletteIndex >= 0 && paletteIndex < palette.length) {
          const second = blockIndices[1][flat];
          const pair = paletteIndex + ',' + second;
          if (!variants.has(pair)) {
            const extra = palette[second];
            variants.set(pair, variant(palette[paletteIndex], extra?.name === AIR ? null : extra));
          }
          block = variants.get(pair);
        } else {
          invalidPaletteIndexes += 1;
        }
        setVoxel(model, x, y, z, block);
      }
    }
  }

  if (invalidPaletteIndexes > 0) {
    warnings.push(
      `${invalidPaletteIndexes} blocos tinham índices de paleta inválidos e foram tratados como ar.`,
    );
  }

  return { model, warnings };
}

function readSize(value) {
  if (!Array.isArray(value) || value.length !== 3) {
    throw new Error('O ficheiro .mcstructure não tem um tamanho válido.');
  }
  const [x, y, z] = value.map(Number);
  const size = { x, y, z };
  for (const [axis, dimension] of Object.entries(size)) {
    if (!Number.isInteger(dimension) || dimension <= 0) {
      throw new Error(`O tamanho ${axis} da estrutura é inválido.`);
    }
    if (dimension > DEFAULT_SIZE[axis]) {
      throw new Error(
        `Esta estrutura tem ${dimension} blocos no eixo ${axis}; o Cubinhos 3D suporta até ${DEFAULT_SIZE[axis]}.`,
      );
    }
  }
  return size;
}

function readBlockIndices(value, volume) {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error('O ficheiro .mcstructure não tem as duas listas block_indices necessárias.');
  }
  return value.map((layer, index) => {
    if (!Array.isArray(layer) || layer.length !== volume) {
      throw new Error(`A lista block_indices ${index} não corresponde ao tamanho da estrutura.`);
    }
    return layer.map((item) => Number(item));
  });
}

function readPalette(value) {
  const paletteRoot = requiredCompound(value, 'palette');
  const defaultPalette = requiredCompound(paletteRoot.default, 'palette.default');
  if (!Array.isArray(defaultPalette.block_palette) || defaultPalette.block_palette.length === 0) {
    throw new Error('O ficheiro .mcstructure não tem uma paleta de blocos válida.');
  }
  return defaultPalette.block_palette.map((entry) => {
    const name = typeof entry?.name === 'string' ? entry.name : AIR;
    const states = Object.fromEntries(
      Object.entries(entry.states ?? {}).map(([k, v]) => [k, isByte(entry.states, k) ? Boolean(v) : v]),
    );
    return { name, states, version: entry.version ?? BLOCK_VERSION };
  });
}

function requiredCompound(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`O ficheiro .mcstructure não tem ${label} válido.`);
  }
  return value;
}

export function downloadMcStructure(model, filename = 'cubinhos-3d.mcstructure') {
  const bytes = exportMcStructure(model);
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.mcstructure') ? filename : `${filename}.mcstructure`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
