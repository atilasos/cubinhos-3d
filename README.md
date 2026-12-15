# Cubinhos 3D

Um estúdio para alunos do 1.º ciclo planearem, experimentarem e explicarem construções em blocos antes de as levar para o Minecraft Education. Os blocos, as texturas e os modelos são editáveis.

## Abrir na sala de aula

- **Sem Internet** — abre o ficheiro gerado `dist/Cubinhos-3D.html` num navegador com WebGL 2. Podes copiar só esse ficheiro para os computadores dos alunos. Para o gerar a partir do código, usa `npm ci` e `npm run offline`.
- **Como site** — executa `npm start` (precisa de Python 3) e abre `http://localhost:8000`. Também podes servir o repositório como site estático. O site não precisa de CDNs, contas ou servidor de dados. A versão com módulos em `index.html` precisa de HTTP.
- **Num computador partilhado** — a gravação automática substitui a obra atual. Antes de trocar de modelo, abre o menu com o nome da obra e escolhe **Guardar uma cópia**. As cópias e os planos ficam no navegador, acessíveis a quem usar o mesmo perfil. Para mudar de computador, descarrega o ficheiro de blocos. O plano escrito fica de fora.

## Primeira atividade a pares

Para testar com um exemplo, imprime [A raposa](atividades/Raposa-A4.pdf). Os pares podem tentar reproduzir o mosaico e comparar com [a maquete](atividades/Raposa.mcstructure), que abre no menu da obra. Para criar um desenho da turma, segue estes passos.

1. Em **Modelos → Desenhar em quadrículas**, cada par inventa uma mascote, um mosaico ou a inicial do seu grupo. Experimentem **Desenhar em espelho**, duas cores e uma espessura de um bloco.
2. Escolham **No chão** e **Criar em 3D**. Antes de abrir o guia, cada aluno estima quantos blocos de cada cor vai precisar.
3. Abram o **Guia Minecraft**. Um aluno lê as filas e marca as que já estão feitas, o outro coloca os blocos no Minecraft. A meio, troquem de papéis.
4. Comparem com **Vistas e materiais**. No menu da obra, em **Nome e plano da obra**, expliquem o que mudaram e porquê.

Para uma segunda ronda experimentem **Desafios → Bosque mágico** com os carimbos ou construam uma torre de 12 blocos com **Formas**. O progresso dos desafios acompanha os blocos da obra durante a sessão.

## Construção rápida

- **Construir, Apagar, Pintar, Encher** — teclas `1` a `4`. Clica ou arrasta numa face. Encher muda uma zona ligada do mesmo material na mesma camada. Se começares no chão vazio, podes preencher os 1024 quadrados.
- **Formas** (`5`) — arrasta para fazer uma linha, um retângulo, paredes ocas ou um círculo. Aumenta a altura para obter um volume. Esc cancela antes de largar.
- **Carimbos** (`6`) — coloca uma árvore, casa, arco ou outra peça com um clique. R roda o carimbo. Também podes desenhar o teu em 13 × 13 quadrados. Os carimbos personalizados ficam disponíveis durante a sessão. Os blocos já colocados ficam na obra.
- **Espelho** — repete o gesto do outro lado do eixo central do mundo. **Camadas** permite construir no ar, esconder pisos superiores e copiar blocos para espaços livres na camada seguinte.
- **Todos** ou `E` abre o inventário pesquisável de 64 materiais. Alt + clique copia um material da obra.
- **Câmara** — botão direito e arrastar para rodar, roda do rato para aproximar ou afastar, Shift + botão direito para deslocar. Em ecrãs táteis, usa o botão de órbita e os botões de zoom. Espaço ou o botão de enquadrar volta à obra.
- **Desfazer e refazer** — Ctrl+Z e Ctrl+Shift+Z. Cada gesto conta como uma ação, incluindo colocar carimbos e trocar de modelo. O histórico é temporário.
- **Jogar** — voo livre com rato e WASD, Espaço para subir, Shift para descer, esquerdo para partir e direito para colocar. E abre o inventário e Esc sai. Requer captura do rato.

## Passar para o Minecraft

No **Guia Minecraft**, marca o canto de trás à esquerda (A1). A frente fica em baixo. A origem mantém-se nas camadas seguintes, incluindo camadas vazias. Os números assinalam materiais, as letras identificam colunas e as filas avançam para ti. Cada camada mostra as quantidades e os intervalos de blocos iguais. Clica numa fila para a marcar. As marcas mantêm-se até editares a obra, reiniciares o guia ou recarregares a página.

- **Imprimir camadas** gera a capa com a maquete, a lista de materiais e grelhas numeradas. É possível imprimir apenas as páginas que cabem a cada equipa.
- **Vistas e materiais** dá cinco vistas exteriores e uma folha de apresentação com a reflexão do grupo.
- **Ficheiro e código** oferece a estrutura recortada às dimensões da construção e dois programas para o MakeCode. Os comandos de chat são `construir` e `agente`. As substituições por materiais aproximados aparecem assinaladas.
- O menu do nome da obra permite guardar a grelha inteira em `.mcstructure`. Nos dois casos escolhe uma área livre no jogo. O ar dentro da caixa também pode substituir blocos.

## Importar no Minecraft Education / Bedrock

A documentação Microsoft Learn para Structure Blocks indica que a importação de `.mcstructure` através do botão **Import** é limitada à versão Windows do jogo. Em Minecraft Education, o Structure Block exige permissões de World Builder/anfitrião.

Fluxo recomendado:

1. Abre um mundo criativo suportado no Minecraft Education/Bedrock para Windows.
2. Obtém um Structure Block com `/give @s structure_block`.
3. Coloca o bloco e muda para modo **Load**.
4. Usa **Import** para escolher o ficheiro `.mcstructure` exportado.
5. Confirma a caixa de limites e clica em **Load**.

## Limites

O Cubinhos 3D também tenta abrir estruturas `.mcstructure` simples criadas fora da aplicação — esta importação é **best-effort**: importa blocos da paleta, respeita o limite 32×32×32, ignora entidades, baús, inventários, redstone e dados avançados.

A grelha tem 32 × 32 × 32 blocos. As estruturas mais pequenas são centradas ao abrir. O editor não simula gravidade, colisões, redstone ou comportamento dos materiais no jogo. O modo de voo requer teclado e rato.

## Desenvolvimento

```bash
npm test
npm start
# Para gerar a edição autónoma, depois de instalar as dependências
npm ci
npm run offline
```

O motor Three.js 0.164, os tipos de letra Fredoka e Nunito e os ícones baseados em Lucide têm licenças em `assets/vendor`. As texturas são originais e geradas localmente.

## Adicionar blocos novos

A paleta tem 64 blocos correspondentes às células dos atlas em `assets/blocks/`:

| Atlas | Grelha | Conteúdo |
|---|---|---|
| `atlas-natural.png` | 4×6 | naturais (relva, terra, troncos, topos de tronco, …) |
| `atlas-cor.png` | 8×4 | concrete (16) + wool (16) |
| `atlas-especial.png` | 4×4 | especiais (gold, diamond, glowstone, …) |

Os PNGs são gerados por `node tools/generate-atlases.mjs` — não os edites à mão. Para acrescentar um bloco:

1. Acrescenta a célula (padrão pixel-art) em `tools/generate-atlases.mjs` e corre o gerador (a fila 5 do atlas natural tem 4 células de reserva).
2. Em `src/blocks.js`, acrescenta uma entrada com o ID `minecraft:*` real, `name`, `color` (hex aproximado), `category`, `atlas` e `(col, row)`; blocos com faces diferentes por lado (tipo relva) usam `faces: { top, bottom, side }`.
3. As coordenadas `col` e `row` são índices a partir de zero, com `(0, 0)` no canto superior-esquerdo do PNG.
4. Se o atlas ficar cheio, aumenta `cols` ou `rows` em `src/atlas.js` e no gerador.

## Fontes técnicas

- Bedrock Wiki `.mcstructure`: https://wiki.bedrock.dev/nbt/mcstructure
- Microsoft Learn Structure Blocks: https://learn.microsoft.com/en-us/minecraft/creator/documents/structures/introductiontostructureblocks?view=minecraft-bedrock-stable
- Minecraft Education Specialty Blocks: https://edusupport.minecraft.net/hc/en-us/articles/360047116852-Specialty-Blocks-Allow-Deny-Border-Structure
