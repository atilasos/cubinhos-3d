// Painel "Plano de construção": as 5 vistas ortográficas desenhadas com as
// texturas dos atlas, a lista de blocos necessários e uma folha imprimível
// para apoiar a construção no Minecraft e a comunicação à turma.

import { VIEWS, VIEW_IDS, projectView, contentBounds, materialCounts } from './views.js';
import { BLOCK_BY_ID, blockName } from './blocks.js';
import { ATLASES } from './atlas.js';

const MAX_CANVAS = 280;   // largura/altura máxima de cada vista, em px CSS
const MIN_CELL = 8;
const MAX_CELL = 26;
const GUTTER = 16;        // margem para a numeração das filas/colunas

export function createViewsPanel({ host, model, atlasImages, getProjectMeta }) {
  host.classList.add('mc-dialog');
  host.innerHTML = `
    <header class="dialog-header">
      <h2>🗺️ Plano de construção</h2>
      <button type="button" class="dialog-close" aria-label="Fechar">✕</button>
    </header>
    <div class="dialog-body">
      <p class="sheet-meta" data-meta hidden></p>
      <p class="dialog-hint">Estas vistas mostram a tua construção de cada lado,
        tal como nos botões CIMA · FRENTE · ESQ · DIR · ATRÁS.
        Conta os quadrados para saberes onde pôr cada bloco no Minecraft.</p>
      <div class="views-grid" data-views></div>
      <h3>Blocos necessários</h3>
      <ul class="materials" data-materials></ul>
      <p class="plan-total" data-total></p>
    </div>
    <footer class="dialog-actions">
      <button type="button" data-print>🖨️ Imprimir o plano</button>
    </footer>
  `;

  host.querySelector('.dialog-close').addEventListener('click', close);
  host.querySelector('[data-print]').addEventListener('click', () => window.print());

  function open() {
    refresh();
    host.classList.remove('hidden');
    document.body.classList.add('plan-open');
  }

  function close() {
    host.classList.add('hidden');
    document.body.classList.remove('plan-open');
  }

  function toggle() {
    if (host.classList.contains('hidden')) open();
    else close();
  }

  function refresh() {
    renderMeta();
    renderViews();
    renderMaterials();
  }

  function renderMeta() {
    const el = host.querySelector('[data-meta]');
    const meta = getProjectMeta?.();
    const lines = [];
    if (meta?.name) lines.push(`<strong>${escapeHtml(meta.name)}</strong>`);
    if (meta?.intent) lines.push(`O que queremos construir: ${escapeHtml(meta.intent)}`);
    if (meta?.audience) lines.push(`Vamos mostrar a: ${escapeHtml(meta.audience)}`);
    if (meta?.reflection) lines.push(`O que mudou pelo caminho: ${escapeHtml(meta.reflection)}`);
    el.hidden = lines.length === 0;
    el.innerHTML = lines.join('<br>');
  }

  function renderViews() {
    const grid = host.querySelector('[data-views]');
    grid.innerHTML = '';
    const bounds = contentBounds(model);
    if (!bounds) {
      grid.innerHTML = '<p class="views-empty">Ainda não há blocos na tua construção. Constrói primeiro a tua ideia e volta cá para veres o plano.</p>';
      return;
    }
    for (const viewId of VIEW_IDS) {
      const proj = projectView(model, viewId, bounds);
      const fig = document.createElement('figure');
      fig.className = 'view-figure';
      const caption = document.createElement('figcaption');
      caption.textContent = `${VIEWS[viewId].label} · ${proj.width}×${proj.height}`;
      const canvas = document.createElement('canvas');
      drawProjection(canvas, proj, viewId === 'top' ? 'top' : 'side');
      fig.append(caption, canvas);
      grid.appendChild(fig);
    }
  }

  function drawProjection(canvas, proj, faceKey = 'side') {
    const cell = Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor(MAX_CANVAS / Math.max(proj.width, proj.height))));
    const w = GUTTER + proj.width * cell;
    const h = GUTTER + proj.height * cell;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#eceae4';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < proj.height; r += 1) {
      for (let c = 0; c < proj.width; c += 1) {
        const cellData = proj.cells[r * proj.width + c];
        const dx = GUTTER + c * cell;
        const dy = GUTTER + r * cell;
        if (cellData) {
          drawBlockCell(ctx, cellData.id, dx, dy, cell, faceKey);
          // Sombra por profundidade: quanto mais recuado, mais escuro.
          const shade = Math.min(0.45, cellData.depth * 0.07);
          if (shade > 0) {
            ctx.fillStyle = `rgba(20, 24, 34, ${shade})`;
            ctx.fillRect(dx, dy, cell, cell);
          }
        }
      }
    }

    // Grelha e numeração (1-based) para as crianças contarem quadrados.
    ctx.strokeStyle = 'rgba(30, 30, 40, .25)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= proj.width; c += 1) {
      ctx.beginPath();
      ctx.moveTo(GUTTER + c * cell + 0.5, GUTTER);
      ctx.lineTo(GUTTER + c * cell + 0.5, h);
      ctx.stroke();
    }
    for (let r = 0; r <= proj.height; r += 1) {
      ctx.beginPath();
      ctx.moveTo(GUTTER, GUTTER + r * cell + 0.5);
      ctx.lineTo(w, GUTTER + r * cell + 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#55565a';
    ctx.font = '9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const numberStep = cell >= 14 ? 1 : 5;
    for (let c = 0; c < proj.width; c += numberStep) {
      ctx.fillText(String(c + 1), GUTTER + c * cell + cell / 2, GUTTER / 2);
    }
    for (let r = 0; r < proj.height; r += numberStep) {
      ctx.fillText(String(r + 1), GUTTER / 2, GUTTER + r * cell + cell / 2);
    }
  }

  // faceKey escolhe a célula certa em blocos com faces (vista de cima usa o topo).
  function drawBlockCell(ctx, blockId, dx, dy, size, faceKey = 'side') {
    const block = BLOCK_BY_ID[blockId];
    const img = block?.atlas ? atlasImages[block.atlas] : null;
    if (block && img) {
      const meta = ATLASES[block.atlas];
      const cellRef = block.faces?.[faceKey] ?? block;
      const cw = img.naturalWidth / meta.cols;
      const ch = img.naturalHeight / meta.rows;
      ctx.drawImage(img, cellRef.col * cw, cellRef.row * ch, cw, ch, dx, dy, size, size);
    } else {
      ctx.fillStyle = block?.color ?? '#94a3b8';
      ctx.fillRect(dx, dy, size, size);
    }
  }

  function renderMaterials() {
    const list = host.querySelector('[data-materials]');
    const totalEl = host.querySelector('[data-total]');
    list.innerHTML = '';
    const counts = materialCounts(model);
    let total = 0;
    for (const { id, count } of counts) {
      total += count;
      const li = document.createElement('li');
      const sw = document.createElement('canvas');
      sw.className = 'material-swatch';
      sw.width = 22; sw.height = 22;
      const ctx = sw.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      drawBlockCell(ctx, id, 0, 0, 22);
      const label = document.createElement('span');
      label.textContent = blockName(id);
      const qty = document.createElement('strong');
      qty.textContent = `×${count}`;
      li.append(sw, label, qty);
      list.appendChild(li);
    }
    totalEl.textContent = counts.length
      ? `Total: ${total} ${total === 1 ? 'bloco' : 'blocos'}.`
      : '';
  }

  return { open, close, toggle, refresh };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}
