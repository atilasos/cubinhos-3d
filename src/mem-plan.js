// "O meu plano": instrumento de planeamento inspirado no trabalho de projeto
// do MEM — antecipar a obra, saber a quem se vai mostrar e, no fim, comparar
// o planeado com o construído sem esconder as diferenças.

const STORAGE_KEY = 'cubinhos3d:plano';

const STEPS = [
  { key: 'planned', label: 'Fiz o meu plano' },
  { key: 'built', label: 'Construí a maquete no Cubinhos 3D' },
  { key: 'checked', label: 'Vi as vistas e contei os blocos' },
  { key: 'minecraft', label: 'Construí no Minecraft' },
  { key: 'shared', label: 'Mostrei a minha obra' },
];

export function createMemPlan({ host, onStatus, onName }) {
  let state = load();

  host.classList.add('mc-dialog');
  host.innerHTML = `
    <header class="dialog-header">
      <h2>📋 O meu plano</h2>
      <button type="button" class="dialog-close" aria-label="Fechar">✕</button>
    </header>
    <div class="dialog-body plan-form">
      <label>Como se chama a tua obra?
        <input type="text" data-field="name" maxlength="60" placeholder="A casa da árvore, o castelo, a escola…">
      </label>
      <label>O que queres construir? Como vai ser?
        <textarea data-field="intent" rows="3" maxlength="400"
          placeholder="Ex.: uma casa com telhado vermelho, duas janelas e uma horta ao lado."></textarea>
      </label>
      <label>A quem vais mostrar quando estiver pronta?
        <input type="text" data-field="audience" maxlength="80" placeholder="À turma, à família, aos colegas do 2.º ano…">
      </label>
      <h3>As etapas do meu trabalho</h3>
      <ul class="plan-steps">
        ${STEPS.map((s) => `
          <li><label><input type="checkbox" data-step="${s.key}"> ${s.label}</label></li>
        `).join('')}
      </ul>
      <label>Não ficou como planeaste? Conta o que mudou e porquê.
        <textarea data-field="reflection" rows="3" maxlength="400"
          placeholder="Mudar de ideias faz parte: ex.: usei pedra em vez de madeira porque…"></textarea>
      </label>
    </div>
    <footer class="dialog-actions">
      <button type="button" class="plan-reset" data-reset>🧹 Começar um plano novo</button>
    </footer>
  `;

  host.querySelector('.dialog-close').addEventListener('click', close);
  host.querySelector('[data-reset]').addEventListener('click', () => {
    if (!confirm('Apagar este plano e começar um novo?')) return;
    reset();
    onStatus?.('Plano novo. O que queres construir desta vez?');
  });

  for (const input of host.querySelectorAll('[data-field]')) {
    input.value = state[input.dataset.field] ?? '';
    input.addEventListener('input', () => {
      state[input.dataset.field] = input.value;
      save(state);
      onName(state.name);
    });
  }
  for (const box of host.querySelectorAll('[data-step]')) {
    box.checked = Boolean(state.steps?.[box.dataset.step]);
    box.addEventListener('change', () => {
      state.steps = state.steps ?? {};
      state.steps[box.dataset.step] = box.checked;
      save(state);
      if (box.checked && box.dataset.step === 'shared') {
        onStatus?.('Boa! Mostrar a obra aos outros faz parte do trabalho.');
      }
    });
  }

  function open() {
    host.classList.remove('hidden');
    host.querySelector('[data-field="name"]').focus();
  }

  function close() {
    host.classList.add('hidden');
  }

  function toggle() {
    if (host.classList.contains('hidden')) open();
    else close();
  }

  function getMeta() {
    return {
      name: state.name?.trim() || '',
      intent: state.intent?.trim() || '',
      audience: state.audience?.trim() || '',
      reflection: state.reflection?.trim() || '',
    };
  }

  // Limpa o plano (usado ao começar uma construção nova).
  function reset(next = {}) {
    state = next;
    onName(state.name);
    save(state);
    for (const input of host.querySelectorAll('[data-field]')) input.value = state[input.dataset.field] ?? '';
    for (const box of host.querySelectorAll('[data-step]')) box.checked = !!state.steps?.[box.dataset.step];
  }

  return { open, close, toggle, getMeta, reset, snapshot: () => structuredClone(state) };
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function save(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}
