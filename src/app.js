import * as THREE from 'three';
import { createScene } from './scene.js';
import { createVoxelMeshes } from './voxel-mesh.js';
import { createControls, attachViewCube } from './controls.js';
import { createGhost } from './ghost.js';
import { castRay } from './raycaster.js';
import { createTools } from './tools.js';
import { createModel, createHistory, deserializeModel, serializeModel, getVoxel } from './model.js';
import { cropToBuild, importMcStructure, downloadMcStructure } from './mcstructure.js';
import { paletteBlocks, BLOCK_BY_ID } from './blocks.js';
import { ATLASES } from './atlas.js';
import { loadBlockAtlases } from './textures.js';
import { createViewsPanel } from './plan-panel.js';
import { createExportPanel } from './export-panel.js';
import { createMemPlan } from './mem-plan.js';
import { createLayerPlane } from './layer-plane.js';
import { createLayerControl } from './layer-control.js';
import { createFpControls } from './fp-controls.js';
import { setupCopies } from './copies.js';
import { createGuide } from './guide.js';
import { templates, newDesign, stamps } from './designs.js';
import { inside, line, shape, mirrorCells, placeStamp } from './brush.js';
import { pixelEditor } from './pixels.js';
import { createQuests } from './quests.js';
import { $, icon, icons, preview, status, createSounds } from './ui.js';

const storageKey = 'cubinhos3d:project',
  air = 'minecraft:air';
const canvas = $('canvas3d');
const model = createModel();
const history = createHistory(model);
const tools = createTools(model);
tools.setBlock('minecraft:grass_block');
const play = createSounds();
let ctx,
  meshes,
  controls,
  ghost,
  layer,
  fp,
  inventory = false;
let plan, views, exporter, guide, quests, images;
let tool = 'build',
  mirror = false,
  stamp = 0,
  turns = 0,
  kind = 'walls',
  height = 3;
let count = 0,
  stroke = null,
  pending = false;
const hint = {
  build: 'Clica ou arrasta para construir',
  erase: 'Clica ou arrasta para apagar',
  paint: 'Pinta os blocos com o material escolhido',
  fill: 'Muda uma zona ligada na mesma camada',
  shapes: 'Arrasta de um canto ao outro',
  stamp: 'Clica para colocar · R para rodar',
};

init().catch((error) => {
  console.error(error);
  $('status').textContent =
    'Não consegui abrir o editor 3D. Verifica se o WebGL está ativo e recarrega a página.';
});

async function init() {
  const atlases = await loadBlockAtlases();
  images = Object.fromEntries(Object.keys(ATLASES).map((key) => [key, atlases[key].image]));
  ctx = createScene(canvas);
  meshes = createVoxelMeshes(ctx.scene, atlases);
  ghost = createGhost(ctx.scene);
  controls = createControls(ctx.camera, canvas, model, ctx.invalidate);
  attachViewCube(controls, $('viewcubeHost'));
  const layerPlane = createLayerPlane(ctx.scene, model.size);
  layer = createLayerControl({
    host: $('layerHost'),
    getSizeY: () => model.size.y,
    onChange: (state) => {
      layerPlane.update(state);
      refresh();
    },
  });
  document.querySelector('[data-copy-layer]').onclick = copyLayer;
  setupDialogs();
  quests = createQuests({ dialog, start: (name) => replace(newDesign(0), { name }), play });
  setupFiles();
  setupPalette();
  setupTools();
  setupFlight();
  setupInput();
  icons();
  let original;
  try {
    original = localStorage.getItem(storageKey);
  } catch {}
  if (original) {
    try {
      loadModel(deserializeModel(original));
    } catch {
      status('Não foi possível ler a obra guardada.');
    }
  } else {
    loadModel(newDesign(1));
    if (!plan.getMeta().name) plan.reset({ ...plan.snapshot(), name: templates[1][0] });
  }
  $('projectName').textContent = plan.getMeta().name || 'A minha obra';
  history.reset(model);
  refresh();
  controls.home();
  ctx.addTick(() => {
    if (pending) {
      meshes.rebuild(model, layer.maxY());
      pending = false;
      ctx.invalidate();
    }
  });
  window.addEventListener('resize', () => {
    if (!fp.isEnabled()) controls.home();
  });
}

function refresh() {
  ghost.hide();
  pending = true;
  count = model.cells.reduce((n, id) => n + (id !== air), 0);
  $('count').querySelector('span').textContent = count + (count === 1 ? ' bloco' : ' blocos');
  $('undoBtn').disabled = !history.canUndo();
  $('redoBtn').disabled = !history.canRedo();
  ctx.floor.visible = count < 25;
  ctx.invalidate();
}
function save() {
  try {
    localStorage.setItem(storageKey, serializeModel(model));
  } catch {
    status('Sem espaço para guardar. Descarrega uma cópia no menu da obra.');
  }
}
function changed() {
  refresh();
  save();
  guide.reset();
  quests.update(model);
}
function commit() {
  if (!tools.endStroke().length) return;
  history.commit(model);
  changed();
  play();
}

function copyLayer() {
  const { y } = layer.getState();
  if (y >= model.size.y - 1) return status('Já estás no topo.');
  const cells = [];
  for (let x = 0; x < model.size.x; x++)
    for (let z = 0; z < model.size.z; z++) {
      const id = getVoxel(model, x, y, z);
      if (id !== air && getVoxel(model, x, y + 1, z) === air) cells.push([x, y + 1, z, id]);
    }
  if (!cells.length) return status('Não há blocos para copiar para espaços livres.');
  tools.startStroke();
  tools.applyCells(cells);
  commit();
  layer.set(y + 1);
  status('Copiaste ' + cells.length + ' blocos para cima.');
}

// As importações pequenas ficam no centro do mesmo espaço de trabalho 32³.
function loadModel(source) {
  if (Object.values(source.size).some((d) => d > 32)) throw new Error('O limite é 32 blocos por eixo.');
  const offsetX = Math.floor((32 - source.size.x) / 2),
    offsetZ = Math.floor((32 - source.size.z) / 2);
  const next = Array(model.cells.length).fill(air);
  let dropped = 0;
  source.cells.forEach((id, i) => {
    if (id === air) return;
    if (!BLOCK_BY_ID[id]?.atlas) {
      dropped++;
      return;
    }
    const x = Math.floor(i / (source.size.y * source.size.z)),
      y = Math.floor(i / source.size.z) % source.size.y;
    next[(x + offsetX) * 1024 + y * 32 + (i % source.size.z) + offsetZ] = id;
  });
  model.cells = next;
  return dropped;
}

function replace(source, meta) {
  const dropped = loadModel(source);
  history.commit(model, { before: plan.snapshot(), after: meta });
  plan.reset(structuredClone(meta));
  quests.reset();
  close();
  activate('build');
  setMirror(false);
  layer.set(0, false, false);
  controls.home();
  changed();
  return dropped;
}

function travel(direction) {
  if (stroke) return;
  if (
    history[direction](model, (meta) => {
      plan.reset(meta);
      layer.set(0, false, false);
      controls.home();
      quests.reset();
    })
  )
    changed();
}

function setupFiles() {
  $('newProject').onclick = () => replace(newDesign(0), {});
  $('openFile').onclick = () => $('openProject').click();
  setupCopies(model, plan, replace, dialog);
  $('downloadProject').onclick = () => download(model);
  $('openProject').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const { model: source, warnings } = importMcStructure(new Uint8Array(await file.arrayBuffer()));
      const removed = replace(source, { name: file.name.replace(/\.mcstructure$/i, '').slice(0, 60) });
      status(removed ? 'Ignorei ' + removed + ' blocos desconhecidos.' : warnings[0] || 'Obra aberta!');
    } catch (error) {
      status('Não consegui abrir o ficheiro. ' + error.message);
    }
    e.target.value = '';
  };
}

function download(source) {
  downloadMcStructure(source, ($('projectName').textContent || 'cubinhos-3d') + '.mcstructure');
}

function closePopups() {
  document.querySelectorAll('.popup').forEach((el) => el.classList.add('hidden'));
}
function close() {
  status('');
  closePopups();
  views.close();
  exporter.close();
  plan.close();
  for (const id of ['dialog', 'guide', 'paletteFull']) $(id).classList.add('hidden');
  if (inventory) {
    inventory = false;
    fp.enter();
  }
}
function dialog(title) {
  close();
  $('dialog').innerHTML =
    `<header class="dialog-header"><h2 id="dialogTitle">${title}</h2><button class="dialog-close" aria-label="Fechar">${icon('x')}</button></header><div class="dialog-body"></div>`;
  $('dialog').classList.remove('hidden');
  $('dialog').querySelector('button').onclick = close;
  return $('dialog').querySelector('.dialog-body');
}

function setupDialogs() {
  // Enquanto há uma janela aberta, o teclado também fica dentro dela.
  const background = document.querySelectorAll('.topbar,.workspace');
  let previousFocus;
  const syncDialogs = new MutationObserver(() => {
    const active = document.querySelector('.mc-dialog:not(.hidden)');
    for (const element of background) element.inert = Boolean(active);
    if (active) {
      const current = document.activeElement;
      if (!active.contains(current)) {
        if (current !== document.body) previousFocus = current;
        active.querySelector('button')?.focus({ preventScroll: true });
      }
    } else if (previousFocus) {
      previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    }
  });
  plan = createMemPlan({
    host: $('planPanel'),
    onStatus: status,
    onName: (name) => ($('projectName').textContent = name?.trim() || 'A minha obra'),
  });
  views = createViewsPanel({
    host: $('viewsPanel'),
    model,
    atlasImages: images,
    getProjectMeta: plan.getMeta,
  });
  exporter = createExportPanel({
    host: $('exportPanel'),
    model,
    onDownload: () => download(cropToBuild(model)),
    onStatus: status,
  });
  document.querySelectorAll('[role=dialog]').forEach((element) => {
    element.setAttribute('aria-modal', 'true');
    syncDialogs.observe(element, { attributes: true, attributeFilter: ['class'] });
  });
  const show = (panel) => () => {
    close();
    panel.open();
  };
  guide = createGuide({
    model,
    images,
    name: () => $('projectName').textContent,
    openViews: show(views),
    openExport: show(exporter),
    close,
    play,
  });
  $('planBtn').onclick = show(plan);
  $('count').onclick = $('viewsBtn').onclick = show(views);
  $('exportStructure').onclick = show(guide);
  $('shade').onclick = close;
  document.querySelectorAll('[data-popup]').forEach((button) => {
    button.onclick = () => {
      const el = $(button.dataset.popup),
        hidden = el.classList.contains('hidden');
      closePopups();
      el.classList.toggle('hidden', !hidden);
    };
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.popup,[data-popup]')) closePopups();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#angles,#files')) closePopups();
  });
  $('models').onclick = () => {
    const body = dialog('Escolhe um modelo');
    body.innerHTML =
      '<p>Podes mudar todos os blocos. Usa Desfazer para voltar à tua construção.</p><div class="cards"></div>';
    const art = document.createElement('button');
    art.innerHTML = icon('paint') + ' Desenhar em quadrículas';
    art.onclick = () =>
      pixelEditor(
        dialog,
        (cells) => {
          const source = createModel();
          for (const [x, y, z, id] of cells) source.cells[(16 + x) * 1024 + y * 32 + 16 + z] = id;
          replace(source, { name: 'Desenho em blocos' });
          play(true);
        },
        false,
      );
    body.append(art);
    templates.forEach(([name, piece], index) => {
      const button = document.createElement('button');
      if (piece.length) button.append(preview(piece, images));
      else button.innerHTML = icon('plus');
      button.append(name);
      button.onclick = () => replace(newDesign(index), { name });
      body.querySelector('.cards').append(button);
    });
  };
  $('help').onclick = () => {
    dialog('Vamos construir?').innerHTML = `
      <h3>1. Escolhe um ponto de partida</h3>
      <p>Em Modelos, escolhe um mundo vazio ou muda uma das nossas ideias. No menu do nome da obra podes dar-lhe um nome, fazer o plano e guardar uma cópia.</p>
      <h3>2. Experimenta um atalho</h3>
      <p>Escolhe um bloco e arrasta. Alt + clique copia um material da obra. Com Formas fazes paredes inteiras. Com Carimbos plantas uma árvore de uma só vez. Liga Espelho para construir dos dois lados.</p>
      <p>Usa Camadas para trabalhar por dentro ou copiar um piso. Encher muda uma zona da mesma cor numa camada inteira.</p>
      <h3>3. Explora</h3>
      <p>Arrasta com o botão direito para rodar ou liga o botão de órbita. Usa Shift + botão direito para deslocar. Espaço enquadra a obra. Ctrl+Z desfaz. E abre os blocos.</p>
      <h3>4. Constrói no Minecraft</h3>
      <p>Abre o Guia Minecraft para seguir as camadas, imprimir, descarregar o ficheiro ou copiar o código. Podes dividir as filas entre colegas.</p>`;
  };
}

let chooseBlock;
function setupPalette() {
  const popular = [
    'grass_block',
    'oak_planks',
    'stone',
    'oak_log',
    'oak_leaves',
    'light_blue_stained_glass',
    'red_concrete',
    'yellow_concrete',
    'diamond_block',
  ];
  const full = $('paletteFull');
  full.innerHTML = `<header class="dialog-header"><h2>Todos os blocos</h2><button class="dialog-close" aria-label="Fechar">${icon('x')}</button></header>
    <div class="dialog-body"><input type="search" aria-label="Procurar blocos" placeholder="Procurar por nome, cor ou material…"><div id="results"></div></div>`;
  full.querySelector('button').onclick = close;
  const search = full.querySelector('input');
  const clean = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  function swatch(id) {
    const btn = document.createElement('button');
    btn.className = 'swatch';
    btn.dataset.id = id;
    btn.classList.toggle('active', id === tools.getBlock());
    btn.title = BLOCK_BY_ID[id].name;
    btn.setAttribute('aria-label', btn.title);
    btn.append(preview([[0, 0, 0, id]], images, 96));
    btn.onclick = () => chooseBlock(id);
    return btn;
  }
  chooseBlock = (id) => {
    const name = id.slice(10);
    if (!popular.includes(name)) {
      popular.pop();
      popular.push(name);
      strip();
    }
    tools.setBlock(id);
    document.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
    if (tool === 'erase' || tool === 'stamp' || controls.isMoving()) activate('build');
    close();
    status(BLOCK_BY_ID[id].name);
  };
  function strip() {
    $('paletteStrip').replaceChildren(...popular.map((name) => swatch('minecraft:' + name)));
  }
  strip();
  function filter() {
    const groups = new Map();
    $('results').replaceChildren();
    for (const { id, name, category } of paletteBlocks()) {
      if (
        !clean(name + ' ' + category + ' ' + id + (id.endsWith('_concrete') ? ' betão' : '')).includes(
          clean(search.value.trim()),
        )
      )
        continue;
      if (!groups.has(category)) {
        const h = document.createElement('h3'),
          grid = document.createElement('div');
        h.textContent = category;
        grid.className = 'grid';
        groups.set(category, grid);
        $('results').append(h, grid);
      }
      groups.get(category).append(swatch(id));
    }
    if (!groups.size) $('results').textContent = 'Não encontrei esse bloco. Experimenta outra cor.';
  }
  search.oninput = filter;
  $('paletteToggle').onclick = () => $('paletteDrawer').classList.toggle('closed');
  $('paletteMore').onclick = () => {
    search.value = '';
    filter();
    full.classList.remove('hidden');
  };
}

function activate(next) {
  tool = next;
  closePopups();
  controls.setMoving(false);
  $('orbit').ariaPressed = 'false';
  $('hint').textContent = hint[tool];
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
    btn.ariaPressed = String(btn.dataset.tool === tool);
  });
  if (['stamp', 'shapes'].includes(tool)) options();
  else tools.setTool(tool);
  ghost.hide();
  ctx.invalidate();
}

function options() {
  const panel = $('options');
  panel.classList.remove('hidden');
  panel.innerHTML = `<h3>${tool === 'stamp' ? 'Carimbos' : 'Formas'}<button aria-label="Fechar">${icon('x')}</button></h3>`;
  panel.querySelector('button').onclick = closePopups;
  if (tool === 'stamp') {
    const draw = document.createElement('button');
    draw.id = 'customArt';
    draw.innerHTML = icon('paint') + ' Criar o meu carimbo';
    draw.onclick = () =>
      pixelEditor(
        dialog,
        (cells) => {
          close();
          stamp = stamps.length;
          stamps.push(['Desenho ' + (stamp - 7), cells]);
          turns = 0;
          status('Clica no mundo para colocar o teu desenho.');
        },
        true,
      );
    panel.append(draw);
    const grid = document.createElement('div');
    grid.className = 'mini';
    stamps.forEach(([name, cells], i) => {
      const button = document.createElement('button');
      button.classList.toggle('active', stamp === i);
      button.append(preview(cells, images, 144), name);
      button.onclick = () => {
        stamp = i;
        closePopups();
      };
      grid.append(button);
    });
    const spin = document.createElement('button');
    spin.innerHTML = icon('rotate-cw') + ' Rodar ' + turns * 90 + '°';
    spin.onclick = () => {
      turns = (turns + 1) % 4;
      options();
    };
    panel.append(grid, spin);
    return;
  }
  for (const [id, label, image] of [
    ['line', 'Linha', 'ruler'],
    ['floor', 'Retângulo', 'square'],
    ['walls', 'Paredes', 'square-dashed'],
    ['circle', 'Círculo', 'circle'],
  ]) {
    const button = document.createElement('button');
    button.innerHTML = icon(image) + label;
    button.classList.toggle('active', kind === id);
    button.onclick = () => {
      kind = id;
      height = id === 'walls' ? 3 : 1;
      options();
    };
    panel.append(button);
  }
  if (kind !== 'line') {
    panel.insertAdjacentHTML(
      'beforeend',
      `<label>Altura · <output>${height}</output><input type="range" min="1" max="12" value="${height}"></label>`,
    );
    panel.querySelector('input').oninput = (e) => {
      height = +e.target.value;
      panel.querySelector('output').value = height;
    };
  }
}

function setMirror(on) {
  mirror = on;
  $('mirror').ariaPressed = String(on);
}
function setupTools() {
  $('mirror').onclick = () => {
    setMirror(!mirror);
    status(mirror ? 'Espelho ligado · esquerda e direita' : 'Espelho desligado');
  };
  $('orbit').onclick = () => {
    const moving = $('orbit').ariaPressed !== 'true';
    $('orbit').ariaPressed = String(moving);
    controls.setMoving(moving);
    $('hint').textContent = moving
      ? 'Arrasta para rodar · escolhe uma ferramenta para construir'
      : hint[tool];
  };
  $('undoBtn').onclick = () => travel('undo');
  $('redoBtn').onclick = () => travel('redo');
  document.querySelectorAll('[data-tool]').forEach((b) => (b.onclick = () => activate(b.dataset.tool)));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (stroke && tool === 'shapes') {
        stroke = null;
        tools.endStroke();
        ghost.hide();
        ctx.invalidate();
        $('hint').textContent = hint[tool];
      }
      return close();
    }
    if (e.target.closest('input,textarea,select') || stroke || e.altKey) return;
    if (inventory && e.code === 'KeyE') return close();
    if (document.querySelector('.mc-dialog:not(.hidden)')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      e.preventDefault();
      travel(e.shiftKey ? 'redo' : 'undo');
    } else if (e.code === 'KeyE' && !e.repeat) {
      if (fp.isEnabled()) {
        inventory = true;
        fp.exit();
      }
      $('paletteMore').click();
    } else if (!fp.isEnabled()) {
      const names = { '1': 'build', '2': 'erase', '3': 'paint', '4': 'fill', '5': 'shapes', '6': 'stamp' };
      if (names[e.key] && !e.ctrlKey && !e.metaKey) activate(names[e.key]);
      if (tool === 'stamp' && e.code === 'KeyR') {
        turns = (turns + 1) % 4;
        status('Carimbo rodado · ' + turns * 90 + '°');
      }
    }
  });
}

function setupFlight() {
  function mode(on) {
    document.body.classList.toggle('fp-mode', on);
    controls.setEnabled(!on);
    $('crosshair').classList.toggle('hidden', !on);
    $('fpHint').classList.toggle('hidden', !on);
    ghost.hide();
    ctx.invalidate();
  }
  fp = createFpControls(ctx.camera, canvas, {
    getSize: () => model.size,
    onEnter: () => mode(true),
    onExit: () => {
      if (!inventory) mode(false);
    },
    onError: () => {
      inventory = false;
      mode(false);
      status('O navegador não permitiu controlar o rato.');
    },
  });
  $('modeBtn').onclick = () => {
    layer.set(0, false, false);
    fp.enter();
  };
  ctx.addTick((dt) => {
    if (!fp.isEnabled()) return;
    fp.tick(dt);
    const target = castRay(model, fp.getRay());
    const pos = target?.voxel ?? target?.ghostVoxel;
    ghost.show(pos ? [pos] : [], tools.getBlock(), !!target?.voxel);
    ctx.invalidate();
  });
}

function setupInput() {
  const pointer = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  function target(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((e.clientY - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(pointer, ctx.camera);
    const { origin, direction } = ray.ray;
    return castRay(model, { origin: origin.toArray(), dir: direction.toArray() }, layer.rayOpts());
  }
  function pos(hit) {
    return tool === 'erase' || tool === 'paint'
      ? hit?.voxel
      : tool === 'fill'
        ? (hit?.voxel ?? hit?.ghostVoxel)
        : hit?.ghostVoxel;
  }
  function paired(cells) {
    return mirror ? mirrorCells(cells, model.size.x) : cells;
  }
  function valid(p) {
    return inside(model.size, p, layer.maxY());
  }
  function pattern(from, to) {
    const result = paired(
      tool === 'stamp'
        ? placeStamp(stamps[stamp][1], from, turns)
        : tool === 'shapes'
          ? shape(kind, from, to, height)
          : [to],
    );
    return result.every(valid) ? result : [];
  }
  function clear() {
    ctx.floor.visible = count < 25;
    ghost.hide();
    ctx.invalidate();
  }
  function draw(cells) {
    // Ao construir, não substituir blocos que já existiam no início do gesto.
    const empty = ([x, y, z]) => getVoxel(model, x, y, z) === air;
    tools.applyCells(
      cells
        .filter((cell) => (tool === 'build' ? empty(cell) : !empty(cell)))
        .map(([x, y, z]) => [x, y, z, tool === 'erase' ? air : tools.getBlock()]),
    );
    pending = true;
  }
  function drag() {
    const { axis, plane, from, last } = stroke;
    const { origin, direction } = ray.ray;
    const t = (plane - origin.getComponent(axis)) / direction.getComponent(axis);
    if (!Number.isFinite(t) || t < 0) return;
    const to = ray.ray.at(t, new THREE.Vector3()).floor().toArray();
    to[axis] = from[axis];
    if (!valid(to) || to.every((v, i) => v === last[i])) return;
    stroke.last = to;
    if (tool === 'shapes') {
      const cells = pattern(from, to);
      ghost.show(cells, tools.getBlock());
      $('hint').textContent = cells.length
        ? Math.abs(from[0] - to[0]) +
          1 +
          ' × ' +
          (Math.abs(from[2] - to[2]) + 1) +
          ' · ' +
          cells.length +
          ' blocos'
        : 'Não cabe aqui';
    } else draw(paired(line(last, to)));
    ctx.invalidate();
  }

  canvas.addEventListener('pointermove', (e) => {
    if (fp.isEnabled() || inventory || !e.isPrimary || controls.isMoving()) return;
    const hit = target(e);
    if (stroke) {
      if (e.pointerId === stroke.id && !stroke.once) drag();
      return;
    }
    const p = pos(hit);
    if (!p || !valid(p)) return clear();
    ctx.floor.visible = count < 25 || hit.kind === 'floor';
    ghost.show(pattern(p, p), tools.getBlock(), tool === 'erase');
    ctx.invalidate();
  });
  canvas.addEventListener('pointerleave', () => {
    if (!stroke && !fp.isEnabled()) clear();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (inventory || !e.isPrimary || stroke) return;
    if (fp.isEnabled()) {
      const hit = castRay(model, fp.getRay());
      if (!hit || ![0, 2].includes(e.button)) return;
      const prev = tools.getTool();
      tools.setTool(e.button === 0 ? 'erase' : 'build');
      tools.startStroke();
      tools.applyAt(hit);
      tools.setTool(prev);
      commit();
      return;
    }
    if (e.button !== 0 || controls.isMoving()) return clear();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const hit = target(e);
    if (e.altKey && hit?.voxel) {
      chooseBlock(getVoxel(model, ...hit.voxel));
      return;
    }
    const from = pos(hit);
    if (!from) return;
    const cells = pattern(from, from);
    if (!cells.length) return status('Não cabe aqui. Tenta mais ao centro ou sobe o limite das camadas.');
    canvas.setPointerCapture(e.pointerId);
    tools.startStroke();
    // Fixar o plano da primeira face impede que a pincelada suba em escada.
    const normal = hit.normal ?? [0, 1, 0];
    const axis = tool === 'shapes' ? 1 : Math.max(0, normal.findIndex(Boolean));
    const upperFace = tool === 'build' ? normal[axis] < 0 : normal[axis] > 0;
    const plane = from[axis] + (tool !== 'shapes' && upperFace ? 1 : 0);
    stroke = { id: e.pointerId, from, last: from, axis, plane, once: tool === 'stamp' || tool === 'fill' };
    clear();
    if (tool === 'fill') {
      const match = getVoxel(model, ...from);
      for (const p of cells) {
        const [x, y, z] = p;
        if (getVoxel(model, x, y, z) === match) tools.applyAt({ kind: 'voxel', voxel: p });
      }
    } else if (tool === 'stamp') tools.applyCells(cells);
    else if (tool === 'shapes') ghost.show(cells, tools.getBlock());
    else draw(cells);
  });

  function finish(e, cancel = false) {
    if (!stroke || e.pointerId !== stroke.id) return;
    if (tool === 'shapes' && !cancel) {
      const cells = pattern(stroke.from, stroke.last);
      if (!cells.length) status('A forma não cabe nesta altura.');
      tools.applyCells(cells);
    }
    stroke = null;
    $('hint').textContent = hint[tool];
    clear();
    commit();
  }
  canvas.addEventListener('pointerup', (e) => finish(e));
  canvas.addEventListener('pointercancel', (e) => finish(e, true));
  canvas.addEventListener('lostpointercapture', (e) => finish(e, true));
}
