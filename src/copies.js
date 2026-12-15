import { createModel } from './model.js';
import { $, status } from './ui.js';

const key = 'cubinhos3d:copies';

// Um carácter por célula, com a paleta incluída para que alterar a ordem dos
// materiais numa nova versão não mude as obras já guardadas.
export function pack(model, meta) {
  const palette = [...new Set(model.cells)];
  const chars = new Map(palette.map((id, i) => [id, String.fromCharCode(i + 65)]));
  const data = model.cells.map((id) => chars.get(id)).join('');
  return { size: model.size, palette, data, meta, date: Date.now() };
}
export function unpack({ size, palette, data }) {
  const model = createModel(size);
  if (model.cells.length !== data.length) throw new RangeError('Dimensões inválidas');
  model.cells = Array.from(data, (c) => palette[c.charCodeAt(0) - 65]);
  return model;
}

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
