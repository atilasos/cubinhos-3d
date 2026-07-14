import * as THREE from 'three';
import { createScene } from './scene.js';
import { createVoxelMeshes } from './voxel-mesh.js';
import { createControls, attachViewCube } from './controls.js';
import { createGhost } from './ghost.js';
import { castRay } from './raycaster.js';
import { createTools } from './tools.js';
import { createModel, createHistory, deserializeModel, serializeModel, clearModel } from './model.js';
import { exportMcStructure, importMcStructure, downloadMcStructure } from './mcstructure.js';
import { paletteBlocks, BLOCK_BY_ID } from './blocks.js';
import { ATLASES } from './atlas.js';
import { loadBlockAtlases } from './textures.js';
import { createViewsPanel } from './plan-panel.js';
import { createExportPanel } from './export-panel.js';
import { createMemPlan } from './mem-plan.js';
import { createLayerPlane } from './layer-plane.js';
import { createLayerControl } from './layer-control.js';
import { createFpControls } from './fp-controls.js';

const STORAGE_KEY = 'cubinhos3d:project';

const canvas = document.getElementById('canvas3d');
const model = createModel();
const history = createHistory(model);

let activeBlockId = 'minecraft:grass_block';
let layerCtl = null;          // controlo de camadas (criado em init)
let fpInventoryOpen = false;  // inventário aberto com E dentro do modo jogo
let closeFpInventory = null;  // definido em init
const swatchCache = new Map();
const atlasImages = {};   // {natural: HTMLImageElement, color: ..., special: ...}

// Reconstrói as instâncias respeitando o corte de camada ativo.
function refreshMeshes(meshes) {
  meshes.rebuild(model, layerCtl ? layerCtl.maxY() : Infinity);
}

init().catch((err) => {
  console.error(err);
  status('Erro ao carregar texturas: ' + err.message);
});

async function init() {
  status('A carregar texturas...');
  const atlases = await loadBlockAtlases();
  await loadAtlasImages();

  const sceneCtx = createScene(canvas);
  const meshes = createVoxelMeshes(sceneCtx.scene, atlases);
  const ghost = createGhost(sceneCtx.scene, atlases);
  const controls = createControls(sceneCtx.camera, canvas);
  attachViewCube(controls, document.getElementById('viewcubeHost'));

  const layerPlane = createLayerPlane(sceneCtx.scene, model.size);
  layerCtl = createLayerControl({
    host: document.getElementById('layerHost'),
    getSizeY: () => model.size.y,
    onChange: (st) => {
      layerPlane.update(st);
      refreshMeshes(meshes);
    },
  });

  const tools = createTools(model, (changes) => {
    for (const c of changes) meshes.setVoxel(c.prevId, c.nextId, c.x, c.y, c.z);
  });
  tools.setBlock(activeBlockId);

  const fp = createFpControls(sceneCtx.camera, canvas, {
    getSize: () => model.size,
    onEnter: () => setFpUi(true, controls),
    // Com o inventário aberto o lock solta-se mas continuamos "no mundo".
    onExit: () => { if (!fpInventoryOpen) setFpUi(false, controls); },
    // Lock recusado (inicial ou ao voltar do inventário): repõe o editor.
    onError: () => {
      fpInventoryOpen = false;
      document.getElementById('paletteFull').classList.add('hidden');
      setFpUi(false, controls);
      status('O browser não deixou entrar no mundo. Clica na página e tenta outra vez.');
    },
  });
  sceneCtx.addTick((dt) => fp.tick(dt));
  document.getElementById('modeBtn').addEventListener('click', () => {
    if (fp.isEnabled()) fp.exit();
    else fp.enter();
  });

  // Inventário do modo jogo: E abre a gaveta de blocos, E/Esc/escolher volta.
  closeFpInventory = (resume) => {
    if (!fpInventoryOpen) return;
    fpInventoryOpen = false;
    document.getElementById('paletteFull').classList.add('hidden');
    if (resume) fp.enter();
    else setFpUi(false, controls);
  };
  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.code === 'KeyE') {
      if (fp.isEnabled()) {
        fpInventoryOpen = true;
        fp.exit();
        document.getElementById('paletteFull').classList.remove('hidden');
        status('Escolhe um bloco. E ou Esc voltam ao mundo.');
        e.preventDefault();
      } else if (fpInventoryOpen) {
        closeFpInventory(true);
        e.preventDefault();
      }
    } else if (e.code === 'Escape' && fpInventoryOpen) {
      closeFpInventory(true);
    }
  });

  renderPalette(tools);
  refreshMeshes(meshes);
  wireCanvasInput(sceneCtx, meshes, ghost, tools, fp);
  wireToolButtons(tools, meshes);
  const memPlan = wireViewsPanel();
  wireFileButtons(meshes, memPlan);
  loadLocal(meshes);
  status('');
}

// ----- Atlas images for UI swatches ------------------------------------------
async function loadAtlasImages() {
  const entries = await Promise.all(
    Object.entries(ATLASES).map(([key, meta]) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve([key, img]);
      img.onerror = () => reject(new Error(`Falha a carregar ${meta.path}`));
      img.src = meta.path;
    }))
  );
  for (const [key, img] of entries) atlasImages[key] = img;
}

// ----- Canvas input → raycaster → tools/ghost --------------------------------
function wireCanvasInput(sceneCtx, meshes, ghost, tools, fp) {
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let painting = false;

  function pointerToTarget(e) {
    // No modo jogo o alvo vem sempre do centro do ecrã (mira).
    if (fp.isEnabled()) return castRay(model, fp.getRay(), layerCtl.rayOpts());
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, sceneCtx.camera);
    return castRay(
      model,
      { origin: ray.ray.origin.toArray(), dir: ray.ray.direction.toArray() },
      layerCtl.rayOpts(),
    );
  }

  function showTargetGhost(target) {
    if (!target) { ghost.hide(); return; }
    // No modo jogo o contorno marca o bloco apontado (esquerdo parte-o);
    // sobre o chão/plano mostra onde o direito vai construir.
    if (fp.isEnabled()) {
      if (target.kind === 'voxel') ghost.showErase(target.voxel);
      else if (target.ghostVoxel) ghost.showBuild(activeBlockId, target.ghostVoxel);
      else ghost.hide();
      return;
    }
    if (tools.getTool() === 'erase' && target.kind === 'voxel') ghost.showErase(target.voxel);
    else if (target.ghostVoxel) ghost.showBuild(activeBlockId, target.ghostVoxel);
    else ghost.hide();
  }

  // No modo jogo a mira mexe-se com o olhar: atualiza o fantasma a cada frame.
  sceneCtx.addTick(() => {
    if (fp.isEnabled()) showTargetGhost(castRay(model, fp.getRay(), layerCtl.rayOpts()));
  });

  // Aplica uma ferramenta uma só vez (cliques do modo jogo), com undo próprio.
  function applyOnce(toolName, target) {
    const prevTool = tools.getTool();
    tools.setTool(toolName);
    tools.startStroke();
    tools.applyAt(target);
    const changes = tools.endStroke();
    tools.setTool(prevTool);
    if (changes.length) { history.commit(model); saveLocal(); }
  }

  canvas.addEventListener('pointermove', (e) => {
    if (fpInventoryOpen) return;
    const target = pointerToTarget(e);
    showTargetGhost(target);
    if (painting && target) tools.applyAt(target);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (fpInventoryOpen) return;
    // Modo jogo, hábitos Minecraft: esquerdo parte, direito põe o bloco ativo.
    if (fp.isEnabled()) {
      const target = pointerToTarget(e);
      if (!target) return;
      if (e.button === 0) applyOnce('erase', target);
      else if (e.button === 2) applyOnce('build', target);
      return;
    }
    if (e.button !== 0) return;
    painting = true;
    tools.startStroke();
    const target = pointerToTarget(e);
    if (target) {
      tools.applyAt(target);
      saveLocal();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || !painting) return;
    painting = false;
    const changes = tools.endStroke();
    if (changes.length) { history.commit(model); saveLocal(); }
  });

  canvas.addEventListener('pointercancel', () => {
    if (!painting) return;
    painting = false;
    tools.endStroke();
  });
}

// ----- Tool buttons ----------------------------------------------------------
function wireToolButtons(tools, meshes) {
  document.querySelectorAll('.left-rail .tool[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => activateTool(btn.dataset.tool, tools));
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === '1') activateTool('build', tools);
    else if (e.key === '2') activateTool('erase', tools);
    else if (e.key === '3') activateTool('paint', tools);
    else if (e.key === '4') activateTool('fill', tools);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { undo(meshes); e.preventDefault(); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') { redo(meshes); e.preventDefault(); }
  });

  document.getElementById('undoBtn').addEventListener('click', () => undo(meshes));
  document.getElementById('redoBtn').addEventListener('click', () => redo(meshes));
}

// ----- Modo jogo: alternância de UI -------------------------------------------
function setFpUi(on, controls) {
  controls.setEnabled(!on);
  document.body.classList.toggle('fp-mode', on);
  document.getElementById('crosshair').classList.toggle('hidden', !on);
  document.getElementById('fpHint').classList.toggle('hidden', !on);
  const btn = document.getElementById('modeBtn');
  btn.textContent = on ? '🚪 Sair do mundo' : '🎮 Entrar no mundo';
  btn.setAttribute('aria-pressed', String(on));
  if (on) status('Estás dentro do mundo! Esquerdo parte, direito põe, E escolhe blocos.');
}

function activateTool(name, tools) {
  tools.setTool(name);
  document.querySelectorAll('.left-rail .tool[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === name);
  });
}

function undo(meshes) { if (history.undo(model)) { refreshMeshes(meshes); saveLocal(); } }
function redo(meshes) { if (history.redo(model)) { refreshMeshes(meshes); saveLocal(); } }

// ----- Palette ---------------------------------------------------------------
function renderPalette(tools) {
  const strip = document.getElementById('paletteStrip');
  const popular = ['minecraft:grass_block','minecraft:dirt','minecraft:stone','minecraft:oak_planks',
                   'minecraft:cobblestone','minecraft:sand','minecraft:white_concrete','minecraft:gold_block'];
  strip.innerHTML = '';
  for (const id of popular) strip.appendChild(makeSwatch(id, tools));

  const full = document.getElementById('paletteFull');
  full.innerHTML = '';
  const byCategory = new Map();
  for (const block of paletteBlocks()) {
    if (!byCategory.has(block.category)) byCategory.set(block.category, []);
    byCategory.get(block.category).push(block);
  }
  for (const [cat, list] of byCategory) {
    const h = document.createElement('h3'); h.textContent = cat; full.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'grid';
    for (const block of list) grid.appendChild(makeSwatch(block.id, tools));
    full.appendChild(grid);
  }

  document.getElementById('paletteToggle').addEventListener('click', () => {
    const drawer = document.getElementById('paletteDrawer');
    drawer.dataset.state = drawer.dataset.state === 'open' ? 'closed' : 'open';
  });
  document.getElementById('paletteMore').addEventListener('click', () => {
    document.getElementById('paletteFull').classList.toggle('hidden');
  });
}

function makeSwatch(blockId, tools) {
  const block = BLOCK_BY_ID[blockId];
  const btn = document.createElement('button');
  btn.className = 'swatch';
  btn.dataset.blockId = blockId;
  btn.title = block.name;
  btn.style.background = block.color;
  btn.style.backgroundImage = swatchDataUrl(block);
  if (blockId === activeBlockId) btn.classList.add('active');
  btn.addEventListener('click', () => {
    activeBlockId = blockId;
    tools.setBlock(blockId);
    document.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s.dataset.blockId === blockId));
    closeFpInventory?.(true);   // no modo jogo, escolher um bloco volta ao mundo
  });
  return btn;
}

function swatchDataUrl(block) {
  if (swatchCache.has(block.id)) return swatchCache.get(block.id);
  const img = atlasImages[block.atlas];
  if (!img) return '';
  const meta = ATLASES[block.atlas];
  const cellW = img.naturalWidth / meta.cols;
  const cellH = img.naturalHeight / meta.rows;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, block.col * cellW, block.row * cellH, cellW, cellH, 0, 0, 32, 32);
  const url = `url("${c.toDataURL()}")`;
  swatchCache.set(block.id, url);
  return url;
}

// ----- Plano de construção (vistas + materiais) -------------------------------
function wireViewsPanel() {
  const memPlan = createMemPlan({
    host: document.getElementById('planPanel'),
    onStatus: status,
  });
  const panel = createViewsPanel({
    host: document.getElementById('viewsPanel'),
    model,
    atlasImages,
    getProjectMeta: () => memPlan.getMeta(),
  });
  const exporter = createExportPanel({
    host: document.getElementById('exportPanel'),
    model,
    onDownload: () => downloadMcStructure(model, 'cubinhos-3d.mcstructure'),
    onStatus: status,
  });

  // Um diálogo de cada vez: abrir um fecha os outros.
  const dialogs = [memPlan, panel, exporter];
  function show(dialog) {
    for (const d of dialogs) if (d !== dialog) d.close();
    dialog.toggle();
  }
  document.getElementById('planBtn').addEventListener('click', () => show(memPlan));
  document.getElementById('viewsBtn').addEventListener('click', () => show(panel));
  document.getElementById('exportStructure').addEventListener('click', () => show(exporter));

  return memPlan;
}

// ----- File / storage --------------------------------------------------------
function saveLocal() {
  try { localStorage.setItem(STORAGE_KEY, serializeModel(model)); } catch {}
}

function loadLocal(meshes) {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  try {
    const next = deserializeModel(raw);
    model.cells = next.cells; model.size = next.size;
    history.reset(model);
    refreshMeshes(meshes);
    return true;
  } catch { return false; }
}

function wireFileButtons(meshes, memPlan) {
  document.getElementById('newProject').addEventListener('click', () => {
    const hasContent = model.cells.some((id) => id && id !== 'minecraft:air');
    if (hasContent && !confirm('Começar uma nova construção apaga a actual e o plano. Continuar?')) return;
    clearModel(model);
    history.commit(model);
    refreshMeshes(meshes);
    memPlan.reset();
    saveLocal();
    status('Nova construção começada. Faz primeiro o teu plano!');
  });

  document.getElementById('saveLocal').addEventListener('click', () => {
    saveLocal();
    status('Projecto guardado no browser.');
  });

  document.getElementById('loadLocal').addEventListener('click', () => {
    if (loadLocal(meshes)) status('Projecto carregado do browser.');
    else status('Não há projecto guardado no browser.');
  });

  document.getElementById('downloadProject').addEventListener('click', () => {
    downloadMcStructure(model, 'cubinhos-3d.mcstructure');
  });

  document.getElementById('openProject').addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const { model: imported, warnings } = importMcStructure(buf);
      const validIds = new Set(paletteBlocks().map((b) => b.id));
      let dropped = 0;
      for (let i = 0; i < imported.cells.length; i += 1) {
        const id = imported.cells[i];
        if (id && id !== 'minecraft:air' && !validIds.has(id)) {
          imported.cells[i] = 'minecraft:air';
          dropped += 1;
        }
      }
      model.cells = imported.cells; model.size = imported.size;
      history.reset(model);
      refreshMeshes(meshes);
      saveLocal();
      const msg = dropped > 0
        ? `Importado, mas ${dropped} blocos não suportados foram removidos.`
        : (warnings && warnings.length ? `Importado com avisos: ${warnings[0]}` : 'Importado.');
      status(msg);
    } catch (err) {
      status('Falha ao importar: ' + err.message);
    }
    e.target.value = '';
  });
}

function status(msg) {
  const el = document.getElementById('status');
  el.textContent = msg;
  if (msg) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 3500);
}
