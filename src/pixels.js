import { $, icon } from './ui.js';
import { paletteBlocks, blockColor } from './blocks.js';
import { line } from './brush.js';

const side = 13;
const colors = paletteBlocks().filter((block) => block.id.endsWith('_concrete'));

export function mural(pixels, flat, depth) {
  const cells = [];
  pixels.forEach((id, index) => {
    if (id) cells.push([index % side, Math.floor(index / side), id]);
  });
  const xs = cells.map(([x]) => x),
    rows = cells.map(([, row]) => row);
  const mid = (list) => Math.floor((Math.min(...list) + Math.max(...list)) / 2);
  const cx = mid(xs),
    cz = mid(rows),
    bottom = Math.max(...rows);
  const piece = [];
  for (const [x, row, id] of cells) {
    for (let d = 0; d < depth; d++)
      piece.push(flat ? [x - cx, d, row - cz, id] : [x - cx, bottom - row, 0 - d, id]);
  }
  return piece;
}

export function pixelEditor(dialog, onDone, asStamp) {
  const body = dialog('Desenha em blocos');
  body.innerHTML = `
    <div class="pixel-editor">
      <div id="pixels" aria-label="Desenho de 13 por 13"></div>
      <div>
        <h3>Escolhe uma cor</h3>
        <div id="inks"></div>
        <div class="between"><button id="rubber">${icon('erase')}Apagar</button><button id="back">${icon('undo-2')}Desfazer</button></div>
        <label><input id="symmetry" type="checkbox"> Desenhar em espelho</label>
        <label>Posição <select id="pose"><option value="wall">Em pé</option><option value="flat">No chão</option></select></label>
        <label>Espessura <select id="depth">${[1, 2, 3, 4, 5].map((n) => '<option>' + n + '</option>').join('')}</select></label>
        <button id="useArt" class="primary">${asStamp ? 'Usar como carimbo' : 'Criar em 3D'} ${icon('arrow-right')}</button>
      </div>
    </div>`;
  let pixels = Array(side * side).fill(null),
    ink = colors[5].id,
    last = null;
  const undo = [];
  const grid = $('pixels');
  const swatches = [];
  function render() {
    pixels.forEach((id, i) => (grid.children[i].style.backgroundColor = id ? blockColor(id) : ''));
    $('back').disabled = !undo.length;
    $('useArt').disabled = !pixels.some(Boolean);
    for (const [id, btn] of swatches) btn.classList.toggle('active', ink === id);
  }
  for (const { id, color, name } of colors) {
    const btn = document.createElement('button');
    btn.title = name;
    btn.setAttribute('aria-label', name);
    btn.style.background = color;
    btn.onclick = () => {
      ink = id;
      render();
    };
    swatches.push([id, btn]);
    $('inks').append(btn);
  }
  swatches.push([null, $('rubber')]);
  $('rubber').onclick = () => {
    ink = null;
    render();
  };
  $('back').onclick = () => {
    pixels = undo.pop();
    render();
  };
  function draw(point) {
    for (const [x, y] of line(last ?? point, point)) {
      pixels[y * side + x] = ink;
      if ($('symmetry').checked) pixels[y * side + side - 1 - x] = ink;
    }
    last = point;
    render();
  }
  function begin(point) {
    undo.push(pixels.slice());
    last = null;
    draw(point);
  }
  pixels.forEach((_, i) => {
    const cell = document.createElement('button');
    const point = [i % side, Math.floor(i / side)];
    cell.setAttribute('aria-label', 'Coluna ' + (point[0] + 1) + ', fila ' + (point[1] + 1));
    cell.onclick = (e) => {
      if (!e.detail) begin(point);
    };
    cell.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      grid.setPointerCapture(e.pointerId);
      begin(point);
    };
    grid.append(cell);
  });
  grid.onpointermove = (e) => {
    if (!grid.hasPointerCapture(e.pointerId)) return;
    const rect = grid.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) * side) / rect.width),
      y = Math.floor(((e.clientY - rect.top) * side) / rect.height);
    if (x >= 0 && y >= 0 && x < side && y < side) draw([x, y]);
  };
  $('useArt').onclick = () => onDone(mural(pixels, $('pose').value === 'flat', +$('depth').value));
  render();
}
