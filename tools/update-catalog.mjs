// Só os identificadores e os tipos/valores para construir uma paleta NBT.
// A aplicação e o gerador das texturas funcionam sem acesso à rede.
import { writeFileSync } from 'node:fs';

const revision = '8f675ac1018d3c170a8cc1027421275c7867ad2b';
const url =
  'https://raw.githubusercontent.com/Mojang/bedrock-samples/' +
  revision +
  '/metadata/vanilladata_modules/mojang-blocks.json';
const response = await fetch(url);
if (!response.ok) throw new Error(response.statusText);
const { data_items, block_properties } = await response.json();
const properties = new Map(block_properties.map((p) => [p.name, p.values[0].value]));
const groups = new Map();
for (const { name, properties: keys } of data_items) {
  if (!/^minecraft:[a-z0-9_]+$/.test(name)) throw new Error(name);
  const states = {};
  for (const { name: key } of keys) {
    if (!properties.has(key)) throw new Error(key);
    states[key] = properties.get(key);
  }
  const signature = JSON.stringify(states);
  if (!groups.has(signature)) groups.set(signature, []);
  groups.get(signature).push(name.slice(10));
}
const lines = [...groups].map(([states, ids]) => '  [' + states + ', "' + ids.join(' ') + '"],');
writeFileSync(
  new URL('../src/bedrock-data.js', import.meta.url),
  '// Gerado por tools/update-catalog.mjs a partir de ' +
    url +
    '\n' +
    'export const bedrockGroups = [\n' +
    lines.join('\n') +
    '\n];\n',
);
