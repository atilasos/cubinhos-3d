// Diálogo "Usar no Minecraft": três caminhos para levar a obra para o jogo —
// ficheiro .mcstructure, código para o Code Builder e código para o Agente.

import { generateBuilderCode, generateAgentCode } from './makecode.js';
import { blockName } from './blocks.js';

export function createExportPanel({ host, model, onDownload, onStatus }) {
  host.classList.add('mc-dialog');
  host.innerHTML = `
    <header class="dialog-header">
      <h2>⛏️ Usar no Minecraft</h2>
      <button type="button" class="dialog-close" aria-label="Fechar">✕</button>
    </header>
    <div class="dialog-body">
      <section class="export-route">
        <h3>1 · Com um ficheiro (Structure Block)</h3>
        <p>O ficheiro inclui a área da obra e conserva as orientações. Não inclui criaturas, textos de placas nem inventários. Escolhe uma zona livre, pois o interior pode substituir blocos existentes. Pede ajuda para importar no Windows, se o botão Import estiver disponível.
          No Minecraft escreve <code>/give @s structure_block</code>, muda o bloco
          para <strong>Load</strong>, escolhe o ficheiro em <strong>Import</strong> e carrega em <strong>Load</strong>.</p>
        <button type="button" class="route-action" data-download>💾 Descarregar .mcstructure</button>
      </section>
      <section class="export-route">
        <h3>2 · Com código (Code Builder)</h3>
        <p>No Minecraft Education carrega na tecla <strong>C</strong>, escolhe
          <strong>MakeCode</strong> → <strong>JavaScript</strong>, cola o código
          e escreve <code>construir</code> no chat do jogo.</p>
        <div class="code-tools">
          <button type="button" class="route-action" data-copy="builder">📋 Copiar código</button>
          <span class="code-note" data-note="builder"></span>
        </div>
        <textarea class="code-box" data-code="builder" readonly rows="10" spellcheck="false"
          aria-label="Código MakeCode para o Code Builder"></textarea>
      </section>
      <section class="export-route">
        <h3>3 · Com o Agente 🤖</h3>
        <p>O agente é o robot do Minecraft: constrói a tua obra camada a camada,
          para onde estiver virado. Cola o código no Code Builder e escreve
          <code>agente</code> no chat. É mais lento, mas dá para ver a obra a crescer!</p>
        <div class="code-tools">
          <button type="button" class="route-action" data-copy="agent">📋 Copiar código</button>
          <span class="code-note" data-note="agent"></span>
        </div>
        <textarea class="code-box" data-code="agent" readonly rows="10" spellcheck="false"
          aria-label="Código MakeCode para o Agente"></textarea>
      </section>
    </div>
  `;

  host.querySelector('.dialog-close').addEventListener('click', close);
  host.querySelector('[data-download]').addEventListener('click', () => {
    onDownload();
    onStatus?.('Ficheiro pronto. Abre o Structure Block no Minecraft Education.');
  });
  for (const btn of host.querySelectorAll('[data-copy]')) {
    btn.addEventListener('click', () => copyCode(btn.dataset.copy));
  }

  function open() {
    refresh();
    host.classList.remove('hidden');
  }

  function close() {
    host.classList.add('hidden');
  }

  function toggle() {
    if (host.classList.contains('hidden')) open();
    else close();
  }

  function refresh() {
    host.querySelector('[data-download]').disabled = !model.cells.some(id=>id!=='minecraft:air');
    fill('builder', generateBuilderCode(model));
    fill('agent', generateAgentCode(model));
  }

  function fill(kind, { code, stats }) {
    const box = host.querySelector(`[data-code="${kind}"]`);
    const note = host.querySelector(`[data-note="${kind}"]`);
    const copyBtn = host.querySelector(`[data-copy="${kind}"]`);
    if (!code) {
      box.value = '';
      copyBtn.disabled = true;
      if (stats.error === 'too-many-blocks') {
        box.placeholder = 'A tua obra tem demasiados tipos de blocos para o Agente.';
        note.textContent = 'Usa o código do Construtor (em cima) ou o ficheiro.';
      } else {
        box.placeholder = 'Ainda não há blocos na tua construção.';
        note.textContent = '';
      }
      return;
    }
    box.value = code;
    copyBtn.disabled = false;
    const bits = [`${stats.placed} blocos`];
    if (stats.approx.length) {
      bits.push('Confirma estes materiais na tua versão do jogo ('+stats.approx.slice(0,4).map(a=>blockName(a.id)).join(', ')+(stats.approx.length>4?'…':'')+'). Para manter as orientações e evitar substituições, usa o ficheiro.');
    }
    note.textContent = bits.join(' · ');
  }

  async function copyCode(kind) {
    const box = host.querySelector(`[data-code="${kind}"]`);
    if (!box.value) return;
    try {
      await navigator.clipboard.writeText(box.value);
      onStatus?.('Código copiado! Cola-o no Code Builder do Minecraft.');
    } catch {
      box.focus();
      box.select();
      onStatus?.('Seleciona o código e copia com Ctrl+C.');
    }
  }

  return { open, close, toggle, refresh };
}
