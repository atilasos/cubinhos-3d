import { BLOCK_BY_ID } from './blocks.js';
import { icon, $, celebrate, status } from './ui.js';

const missions = [
  [
    'Arco-íris',
    'Desenha um arco com 5 cores diferentes de betão.',
    'cores',
    5,
    (cells) => new Set(cells.map((key) => BLOCK_BY_ID[key].id).filter((id) => id.endsWith('_concrete'))).size,
  ],
  [
    'Até às nuvens',
    'Inventa uma torre com 12 blocos seguidos na vertical.',
    'de altura',
    12,
    (cells, { y, z }) => {
      let best = 0;
      for (let i = 0; i < cells.length; i += y * z)
        for (let k = 0; k < z; k++) {
          let height = 0;
          for (let j = 0; j < y; j++) {
            height = cells[i + j * z + k] === 'minecraft:air' ? 0 : height + 1;
            best = Math.max(height, best);
          }
        }
      return best;
    },
  ],
  [
    'Bosque mágico',
    'Planta 3 árvores com troncos de pelo menos 3 blocos e folhas no topo.',
    'árvores',
    3,
    (cells, { y, z }) => {
      let trees = 0;
      for (let i = 0; i < cells.length; i++)
        if (
          BLOCK_BY_ID[cells[i]].id.endsWith('_leaves') &&
          Math.floor(i / z) % y >= 3 &&
          [1, 2, 3].every((n) => BLOCK_BY_ID[cells[i - n * z]].id.endsWith('_log'))
        )
          trees++;
      return trees;
    },
  ],
];

export function createQuests({ dialog, start, play }) {
  let active = null,
    won = false;
  function open() {
    const body = dialog('Desafios');
    body.innerHTML =
      '<p>Começas num mundo vazio. Podes voltar à tua obra com Desfazer.</p><div class="cards"></div>';
    for (const mission of missions) {
      const button = document.createElement('button');
      button.innerHTML =
        icon('trophy') + '<h3>' + mission[0] + '</h3><small>' + mission[1] + '</small>Começar →';
      button.onclick = () => {
        start(mission[0]);
        active = mission;
        update();
        status(mission[1]);
      };
      body.querySelector('.cards').append(button);
    }
    if (active) {
      const leave = document.createElement('button');
      leave.textContent = 'Continuar sem desafio';
      leave.onclick = () => {
        reset();
        $('dialog').querySelector('.dialog-close').click();
      };
      body.append(leave);
    }
  }
  function update(model) {
    if (!active) return;
    const [name, tip, unit, target, count] = active;
    const n = model ? count(model.cells, model.size) : 0;
    $('quest').hidden = false;
    $('quest').title = tip;
    $('quest').innerHTML =
      icon('trophy') +
      name +
      ' · ' +
      Math.min(target, n) +
      '/' +
      target +
      ' ' +
      unit +
      (n >= target ? ' ✓' : '');
    if (!won && n >= target) {
      won = true;
      play(true);
      celebrate();
      status('Conseguiste! Desafio completo.');
    }
  }
  function reset() {
    active = null;
    won = false;
    $('quest').hidden = true;
  }
  $('quests').onclick = open;
  $('quest').onclick = () => status(active[1]);
  return { update, reset };
}
