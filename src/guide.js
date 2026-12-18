import { contentBounds, materialCounts } from './views.js';
import { getVoxel } from './model.js';
import { blockName, BLOCK_BY_ID } from './blocks.js';
import { $, icon, celebrate, preview } from './ui.js';

const PRINT_SIDE = 32;
const air = 'minecraft:air';
export function column(n) {
  return (n >= 26 ? column(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + (n % 26));
}

// A1 é sempre o mesmo canto, mesmo quando um piso está vazio ou recuado.
export function instructions(model) {
  const bounds = contentBounds(model);
  if (!bounds) return null;
  const { min, max } = bounds;
  const width = max.x - min.x + 1,
    depth = max.z - min.z + 1;
  const materials = materialCounts(model).map(({ id, count }, i) => ({
    id,
    count,
    key: i + 1,
    name: (BLOCK_BY_ID[id].id.endsWith('_concrete') ? 'Betão · ' : '') + blockName(id),
    color: BLOCK_BY_ID[id].color,
  }));
  const lookup = new Map(materials.map((m) => [m.id, m]));
  const layers = [];
  for (let y = min.y; y <= max.y; y++) {
    const rows = [],
      counts = new Map();
    let total = 0,
      unsupported = false;
    for (let z = min.z; z <= max.z; z++) {
      const row = [];
      for (let x = min.x; x <= max.x; x++) {
        const id = getVoxel(model, x, y, z);
        row.push(id === air ? null : lookup.get(id));
        if (id === air) continue;
        counts.set(id, (counts.get(id) ?? 0) + 1);
        if (y > min.y && getVoxel(model, x, y - 1, z) === air) unsupported = true;
        total++;
      }
      rows.push(row);
    }
    const parts = materials.filter((m) => counts.has(m.id)).map((m) => ({ ...m, count: counts.get(m.id) }));
    layers.push({ rows, parts, total, unsupported });
  }
  return { width, depth, materials, layers };
}

export function rowRuns(row) {
  const runs = [];
  for (let x = 0; x < row.length; x++) {
    if (!row[x]) continue;
    const start = x;
    while (row[x + 1] === row[start]) x++;
    runs.push({ start, end: x, material: row[x] });
  }
  return runs;
}

function badge({ color, key }) {
  const [r, g, b] = color.match(/\w\w/g).map((c) => parseInt(c, 16));
  return `<b style="${key >= 100 ? 'font-size:.77em;' : ''}background:${color};color:${r * 0.299 + g * 0.587 + b * 0.114 > 155 ? '#112238' : 'white'}">${key}</b>`;
}

// Dividir a impressão sem reiniciar as coordenadas facilita trabalhar por equipas.
export function printTiles(layer) {
  const tiles = [];
  const width = layer.rows[0].length,
    depth = layer.rows.length;
  const w = width > PRINT_SIDE ? Math.ceil(width / 2) : width;
  const h = depth > PRINT_SIDE ? Math.ceil(depth / 2) : depth;
  for (let z = 0; z < depth; z += h)
    for (let x = 0; x < width; x += w) {
      const rows = layer.rows.slice(z, z + h).map((row) => row.slice(x, x + w));
      const counts = new Map();
      for (const row of rows) for (const m of row) if (m) counts.set(m.key, (counts.get(m.key) ?? 0) + 1);
      if (!counts.size && (layer.total || tiles.length)) continue;
      const parts = layer.parts
        .filter((m) => counts.has(m.key))
        .map((m) => ({ ...m, count: counts.get(m.key) }));
      tiles.push({
        rows,
        parts,
        x,
        z,
        width: rows[0].length,
        total: parts.reduce((sum, m) => sum + m.count, 0),
      });
    }
  return tiles;
}

function mapHTML(layer, width) {
  const { x = 0, z = 0 } = layer;
  const head = Array.from(
    { length: width },
    (_, i) => '<span class="column-name">' + column(x + i) + '</span>',
  ).join('');
  return `<div class="blueprint" style="--n:${width};--rows:${layer.rows.length};--size:${Math.min(16, 310 / Math.max(width, layer.rows.length))}px">
    <span class="column-name"></span>${head}
    ${layer.rows.map((row, i) => `<span>${z + i + 1}</span>${row.map((m) => (m ? badge(m) : '<b></b>')).join('')}`).join('')}
    </div><div class="front">↑ Frente da obra ↑</div>`;
}

function list(parts) {
  if (!parts.length) return '<p>Deixa esta camada vazia e sobe um bloco.</p>';
  return (
    '<ul class="parts">' +
    parts
      .map(
        (m) =>
          `<li>${badge(m)}<span>${m.name}<small>${BLOCK_BY_ID[m.id].id.replace(/^minecraft:/, '')}</small></span><strong>× ${m.count}</strong></li>`,
      )
      .join('') +
    '</ul>'
  );
}

export function createGuide({ model, images, name, openViews, openExport, close, play }) {
  const host = $('guide');
  let step = 0;
  let plan = null;
  const completed = new Set();
  function reset() {
    step = 0;
    completed.clear();
  }
  function open() {
    plan = instructions(model);
    host.innerHTML = `
      <header class="dialog-header"><h2>Guia Minecraft</h2><button class="dialog-close" aria-label="Fechar">${icon('x')}</button></header>
      <div class="dialog-body"></div>
      <footer class="dialog-actions">
        <button data-views>${icon('eye')} Vistas e materiais</button>
        <button data-print>${icon('printer')} Imprimir camadas</button>
        <button data-export>${icon('download')} Ficheiro e código</button>
      </footer>`;
    host.querySelector('.dialog-close').onclick = close;
    host.querySelector('[data-views]').onclick = openViews;
    host.querySelector('[data-export]').onclick = openExport;
    host.querySelector('[data-print]').onclick = print;
    host.querySelector('[data-print]').disabled = !plan;
    host.querySelector('[data-export]').disabled = !plan;
    host.classList.remove('hidden');
    render();
  }

  function render() {
    const body = host.querySelector('.dialog-body');
    if (!plan) {
      body.textContent =
        'Coloca o primeiro bloco e volta aqui para veres como construir a tua obra no Minecraft.';
      return;
    }
    const { layers, width, depth, materials } = plan;
    const layer = layers[step];
    const total = materials.reduce((sum, m) => sum + m.count, 0);
    body.innerHTML = `
      <div class="between"><strong data-name></strong>${width} × ${depth} no chão · ${layers.length} de altura · ${total} blocos</div>
      <p>Marca o canto de trás à esquerda (A1). Avança para a direita pelas letras e para ti pelas filas. Cada número indica o material de um bloco. Deixa os quadrados sem número vazios. No mapa, o norte fica em cima e o este à direita.</p>
      <div class="guide-nav"><button data-prev ${!step ? 'disabled' : ''}>${icon('arrow-left')} Voltar</button>
      <select aria-label="Camada">${layers.map((l, i) => `<option value="${i}" ${step === i ? 'selected' : ''}>Camada ${i + 1} de ${layers.length}</option>`).join('')}</select>
      <button data-next class="primary">${step + 1 === layers.length ? 'Terminar' : 'Seguinte'}${icon('arrow-right')}</button></div>
      <div class="guide-layout">
        <div class="map-scroll">${mapHTML(layer, width)}</div>
        <div><h3>${layer.total} blocos nesta camada</h3>
          ${layer.unsupported ? '<p class="support">Há blocos sem apoio por baixo. Começa pelos que já têm base. Podes usar terra como apoio e retirá-la no fim.</p>' : ''}
          ${list(layer.parts)}
          <h3>Fila a fila</h3><small>Clica nas filas que já construíste.</small><div class="runs"></div>
        </div>
      </div>`;
    body.querySelector('[data-name]').textContent = name();
    const runs = body.querySelector('.runs');
    layer.rows.forEach((row, i) => {
      const group = rowRuns(row);
      if (!group.length) return;
      const btn = document.createElement('button');
      btn.innerHTML =
        `<strong>${i + 1}</strong> ` +
        group
          .map(
            ({ start, end, material }) =>
              column(start) +
              (end === start ? '' : '–' + column(end)) +
              ' · ' +
              (end - start + 1) +
              ' × ' +
              material.name,
          )
          .join('<br>');
      const key = step + ',' + i;
      function mark() {
        const done = completed.has(key);
        btn.classList.toggle('active', done);
        btn.ariaPressed = String(done);
        const nodes = body.querySelector('.blueprint').children;
        for (let j = 0; j <= width; j++) nodes[(i + 1) * (width + 1) + j].classList.toggle('done', done);
      }
      btn.onclick = () => {
        if (completed.has(key)) completed.delete(key);
        else completed.add(key);
        mark();
      };
      mark();
      runs.append(btn);
    });
    body.querySelector('select').onchange = (e) => {
      step = Number(e.target.value);
      render();
    };
    body.querySelector('[data-prev]').onclick = () => {
      step--;
      render();
    };
    body.querySelector('[data-next]').onclick = () => {
      if (step + 1 === layers.length) {
        play(true);
        celebrate();
        body.innerHTML =
          '<h2>Obra concluída!</h2><p>Compara a tua construção com as cinco vistas. O que mudaste no Minecraft?</p><button>Rever as camadas</button>';
        body.querySelector('button').onclick = () => {
          reset();
          render();
        };
      } else {
        step++;
        render();
      }
    };
    body.scrollTop = 0;
  }

  function print() {
    const { width, depth, layers, materials } = plan;
    $('printGuide')?.remove();
    const sheet = document.createElement('div');
    sheet.id = 'printGuide';
    const divided = width > PRINT_SIDE || depth > PRINT_SIDE;
    sheet.innerHTML = `<h2></h2><p>Reserva ${width} × ${depth} blocos no chão e ${layers.length} em altura. A1 fica atrás à esquerda. As letras seguem para a direita e as filas avançam para ti. Os números indicam o material. Deixa os quadrados sem número vazios. No mapa, o norte fica em cima e o este à direita.</p>
      ${divided ? '<p>Cada folha mostra uma parte da camada. Usa as letras e os números para juntar as folhas. As zonas omitidas ficam vazias.</p>' : ''}
      ${list(materials)}`;
    if (layers.length === 1 && !divided) {
      sheet.classList.add('single');
      sheet.querySelector('p').insertAdjacentHTML('afterend', mapHTML(layers[0], width));
      sheet.insertAdjacentHTML(
        'beforeend',
        '<p>Trabalhem a pares. Um lê as filas e o outro coloca os blocos. Troquem de papéis a meio. Quantos blocos usaram ao todo?</p>',
      );
    } else {
      layers.forEach((layer, i) => {
        for (const tile of printTiles(layer)) {
          const label =
            divided && tile.total
              ? ` · ${column(tile.x)}${tile.z + 1} a ${column(tile.x + tile.width - 1)}${tile.z + tile.rows.length}`
              : '';
          sheet.insertAdjacentHTML(
            'beforeend',
            `<section><h2>Camada ${i + 1} de ${layers.length}${label} · ${tile.total} blocos</h2>
            ${tile.total ? mapHTML(tile, tile.width) : ''}${list(tile.parts)}</section>`,
          );
        }
      });
    }
    sheet.querySelector('h2').textContent = name() + ' · Guia Minecraft';
    const piece = [];
    layers.forEach(({ rows }, y) =>
      rows.forEach((row, z) =>
        row.forEach((material, x) => {
          if (material && !(row[x + 1] && rows[z + 1]?.[x] && layers[y + 1]?.rows[z][x]))
            piece.push([x, y, z, material.id]);
        }),
      ),
    );
    sheet.querySelector('h2').after(preview(piece, images, 750));
    document.body.append(sheet);
    window.addEventListener('afterprint', () => sheet.remove(), { once: true });
    window.print();
  }
  return { open, reset };
}
