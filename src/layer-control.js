// Controlo de camadas: liga/desliga o plano de trabalho, sobe/desce a camada
// e corta a vista acima dela ("só até aqui") para trabalhar dentro da obra.

// getSizeY é uma função: o tamanho do modelo pode mudar ao abrir/importar.
export function createLayerControl({ host, getSizeY, onChange }) {
  const state = { active: false, y: 0, cut: false };

  host.innerHTML = `
    <button type="button" class="layer-main panel" data-toggle aria-pressed="false"
      title="Trabalhar por camadas"><i data-icon="layers"></i>Camadas</button>
    <div class="layer-tools panel" hidden>
      <button type="button" data-up aria-label="Subir camada">▲</button>
      <span class="layer-num" data-num aria-live="polite">1</span>
      <button type="button" data-down aria-label="Descer camada">▼</button>
      <button type="button" class="layer-cut" data-cut aria-pressed="false"
        title="Esconder os blocos acima desta camada">Só até aqui</button>
      <button data-copy-layer>Copiar para cima</button>
    </div>
  `;

  const toggleBtn = host.querySelector('[data-toggle]');
  const tools = host.querySelector('.layer-tools');
  const numEl = host.querySelector('[data-num]');
  const cutBtn = host.querySelector('[data-cut]');

  toggleBtn.addEventListener('click', () => {
    state.active = !state.active;
    if (!state.active) state.cut = false;
    sync();
  });
  host.querySelector('[data-up]').addEventListener('click', () => {
    state.y = Math.min(getSizeY() - 1, state.y + 1);
    sync();
  });
  host.querySelector('[data-down]').addEventListener('click', () => {
    state.y = Math.max(0, state.y - 1);
    sync();
  });
  cutBtn.addEventListener('click', () => {
    state.cut = !state.cut;
    sync();
  });

  function sync() {
    toggleBtn.setAttribute('aria-pressed', String(state.active));
    toggleBtn.classList.toggle('on', state.active);
    tools.hidden = !state.active;
    numEl.textContent = String(state.y + 1);
    cutBtn.setAttribute('aria-pressed', String(state.cut));
    cutBtn.classList.toggle('on', state.cut);
    onChange({ ...state });
  }

  // Opções para castRay conforme o estado atual (camada presa ao modelo atual).
  function rayOpts() {
    if (!state.active) return {};
    const y = Math.min(state.y, getSizeY() - 1);
    const opts = { plane: y };
    if (state.cut) opts.maxY = y;
    return opts;
  }

  function maxY() {
    return state.active && state.cut ? Math.min(state.y, getSizeY() - 1) : Infinity;
  }

  function getState() { return { ...state }; }

  function set(y, active=true, cut=true) {
    Object.assign(state,{y, active, cut});
    sync();
  }
  return { rayOpts, maxY, getState, set };
}
