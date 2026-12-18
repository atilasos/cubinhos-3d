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

- **Construir, Apagar, Pintar, Encher** — teclas `1` a `4`. Clica ou arrasta numa face. Encher muda uma zona ligada do mesmo material na mesma camada. Se começares no chão vazio, podes preencher os 4096 quadrados.
- **Formas** (`5`) — arrasta para fazer uma linha, um retângulo, paredes ocas ou um círculo. Aumenta a altura para obter um volume. Esc cancela antes de largar.
- **Carimbos** (`6`) — coloca uma árvore, casa, arco ou outra peça com um clique. R roda o carimbo. Também podes desenhar o teu em 13 × 13 quadrados. Os carimbos personalizados ficam disponíveis durante a sessão. Os blocos já colocados ficam na obra.
- **Espelho** — repete o gesto do outro lado do eixo central do mundo. **Camadas** permite construir no ar, esconder pisos superiores e copiar blocos para espaços livres na camada seguinte.
- **Todos** ou `E` abre 1 495 materiais, em páginas de 48. Pesquisa por nome, categoria, cor ou identificador do Minecraft. **Na obra** mostra só as variantes em uso. Alt + clique copia uma peça com a sua orientação. Usa **Rodar** (`R`) e **Inverter** (`F`) para ajustar escadas e lajes quando a opção estiver disponível.
- **Câmara** — botão direito e arrastar para rodar, aponta para um quadrado e usa a roda para aproximar ou afastar, Shift + botão direito para deslocar. Em ecrãs táteis, usa o botão de órbita e os botões de zoom. Em **Vistas → Terreno 64 × 64** vês o terreno completo. Espaço ou o botão de enquadrar volta à obra.
- **Desfazer e refazer** — Ctrl+Z e Ctrl+Shift+Z. Cada gesto conta como uma ação, incluindo colocar carimbos e trocar de modelo. O histórico é temporário.
- **Jogar** — voo livre com rato e WASD, Espaço para subir, Shift para descer, esquerdo para partir e direito para colocar. E abre o inventário e Esc sai. Requer captura do rato.

## Passar para o Minecraft

No **Guia Minecraft**, marca o canto de trás à esquerda (A1). A frente fica em baixo. A origem mantém-se nas camadas seguintes, incluindo camadas vazias. Os números assinalam materiais, as letras identificam colunas e as filas avançam para ti. Cada camada mostra as quantidades e os intervalos de blocos iguais. Clica numa fila para a marcar. As marcas mantêm-se até editares a obra, reiniciares o guia ou recarregares a página.

- **Imprimir camadas** gera a capa com a maquete, a lista de materiais e grelhas numeradas. Os mapas grandes são repartidos por zonas de até 32 × 32, mantendo as coordenadas de A a BL e de 1 a 64. É possível imprimir apenas as páginas que cabem a cada equipa.
- **Vistas e materiais** dá cinco vistas exteriores e uma folha de apresentação com a reflexão do grupo.
- **Ficheiro e código** oferece a estrutura recortada às dimensões da construção e dois programas para o MakeCode. Os comandos de chat são `construir` e `agente`. Para preservar as orientações, escolhe o ficheiro. O MakeCode usa constantes e `blocks.blockByName`, depende dos blocos disponíveis na versão instalada e não reproduz estados. O Agente admite até 62 materiais diferentes no mapa.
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

O editor importa identificadores, versões e estados de blocos Bedrock de ficheiros `.mcstructure`. Mantém as variantes das escadas, lajes e outros blocos ao editar, guardar e exportar. Também guarda uma camada secundária, por exemplo água, quando associada a um bloco. Um identificador adicional de um pacote externo pode usar uma textura genérica. Alguns blocos técnicos, antigos ou recentes podem não estar disponíveis no Minecraft Education instalado na escola.

As texturas e as formas 3D são aproximações. Algumas peças aparecem como cubos e a seleção usa a quadrícula inteira. Cada gesto coloca uma célula, mesmo em peças compostas como portas e camas. O editor não exporta entidades nem dados de posição dos blocos, como textos de placas e inventários dos baús. Guarda sempre o original.

O terreno tem 64 × 64 quadrados e 32 camadas de altura. Ao abrir uma obra antiga de 32 × 32, ficam 16 quadrados livres de cada lado. O editor não simula gravidade, colisões, redstone ou comportamento dos materiais no jogo. O modo de voo requer teclado e rato.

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

O catálogo usa os identificadores e as propriedades do [registo Bedrock da Mojang](https://github.com/Mojang/bedrock-samples/blob/8f675ac1018d3c170a8cc1027421275c7867ad2b/metadata/vanilladata_modules/mojang-blocks.json) da versão 1.26.70.3. Inclui 1 492 entradas sem contar o ar, mais os três nomes antigos `yellow_flower`, `stonebrick` e `double_stone_block_slab`. Cada identificador aparece uma vez no catálogo geral. Uma obra pode conter várias combinações de estados desse bloco.

1. Para atualizar o catálogo, altera a revisão em `tools/update-catalog.mjs` e executa `node tools/update-catalog.mjs` com Internet. O resultado em `src/bedrock-data.js` permite trabalhar offline.
2. Revê nomes, categorias e cores em `src/catalog.js` e as formas em `src/block-shapes.js`. Os 64 materiais iniciais mantêm as suas células nos atlas natural, cor e especial.
3. Executa `node tools/generate-atlases.mjs` para recriar a arte original incluindo `atlas-bedrock.png` (48 × 32 células). Confirma que os limites em `src/atlas.js` são suficientes.
4. Confirma os novos totais nos testes, executa `npm test` e gera a edição autónoma com `npm run offline`.

## Fontes técnicas

- Bedrock Wiki `.mcstructure`: https://wiki.bedrock.dev/nbt/mcstructure
- Microsoft Learn Structure Blocks: https://learn.microsoft.com/en-us/minecraft/creator/documents/structures/introductiontostructureblocks?view=minecraft-bedrock-stable
- Minecraft Education Specialty Blocks: https://edusupport.minecraft.net/hc/en-us/articles/360047116852-Specialty-Blocks-Allow-Deny-Border-Structure
