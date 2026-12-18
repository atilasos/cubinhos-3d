import { packCells, deserializeModel } from './model.js';
import { $, status } from './ui.js';

const key = 'cubinhos3d:copies';

export function pack(model, meta) {
  return { ...packCells(model), meta, date: Date.now() };
}
export const unpack = deserializeModel;

export function setupCopies(model, plan, replace, dialog) {
  const read = () => JSON.parse(localStorage.getItem(key) ?? '[]');
  const write = (copies) => localStorage.setItem(key, JSON.stringify(copies));
  $('saveLocal').onclick = () => {
    try {
      const copies = read();
      copies.unshift(pack(model, plan.snapshot()));
      write(copies);
      status('Cópia guardada neste navegador.');
    } catch {
      status('Não consegui guardar. Descarrega o ficheiro.');
    }
  };
  $('loadLocal').onclick = () => {
    try {
      const copies = read();
      if (!copies.length) return status('Ainda não guardaste uma cópia.');
      const body = dialog('Cópias neste navegador');
      for (const copy of copies) {
        const row = document.createElement('div'),
          open = document.createElement('button'),
          remove = document.createElement('button');
        row.className = 'between';
        open.textContent =
          (copy.meta.name || 'A minha obra') + ' · ' + new Date(copy.date).toLocaleString('pt-PT');
        open.onclick = () => replace(unpack(copy), copy.meta);
        remove.textContent = 'Apagar';
        remove.onclick = () => {
          if (!confirm('Apagar esta cópia guardada?')) return;
          try {
            write(read().filter((item) => item.date !== copy.date));
            row.remove();
            if (!body.children.length) body.textContent = 'Já não tens cópias guardadas.';
          } catch {
            status('Não consegui apagar a cópia.');
          }
        };
        row.append(open, remove);
        body.append(row);
      }
    } catch {
      status('Não consegui ler as cópias.');
    }
  };
}
