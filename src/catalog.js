import { bedrockGroups } from './bedrock-data.js';

// A descrição e as cores são próprias do editor. O identificador continua
// disponível na pesquisa, mesmo quando não há ainda uma tradução.
const woods = {
  oak: ['carvalho', 'bf9056'],
  spruce: ['abeto', '855839'],
  birch: ['bétula', 'e3cd90'],
  jungle: ['selva', 'ba8157'],
  acacia: ['acácia', 'bf6037'],
  dark_oak: ['carvalho escuro', '55371f'],
  pale_oak: ['carvalho pálido', 'd8d6ca'],
  mangrove: ['mangue', '9b4540'],
  cherry: ['cerejeira', 'f5bfb9'],
  bamboo: ['bambu', 'dcc065'],
  warped: ['madeira distorcida', '278c87'],
  crimson: ['madeira carmesim', '8c405c'],
  poplar: ['choupo', 'bfa16a'],
  wooden: ['carvalho', 'bf9056'],
};
const dyes = {
  light_gray: 'cinzento claro',
  light_blue: 'azul claro',
  white: 'branco',
  black: 'preto',
  gray: 'cinzento',
  brown: 'castanho',
  red: 'vermelho',
  orange: 'laranja',
  yellow: 'amarelo',
  lime: 'lima',
  green: 'verde',
  cyan: 'ciano',
  blue: 'azul',
  purple: 'roxo',
  magenta: 'magenta',
  pink: 'rosa',
};
const forms = {
  fence_gate: 'Portão',
  fence: 'Cerca',
  planks: 'Tábuas',
  log: 'Tronco',
  wood: 'Madeira',
  sapling: 'Rebento',
  leaves: 'Folhas',
  door: 'Porta',
  trapdoor: 'Alçapão',
  button: 'Botão',
  pressure_plate: 'Placa de pressão',
  standing_sign: 'Placa',
  wall_sign: 'Placa de parede',
  hanging_sign: 'Placa suspensa',
  shelf: 'Prateleira',
  stem: 'Caule',
  hyphae: 'Hifas',
  mosaic: 'Mosaico',
};
const colors = {
  stained_glass: 'Vidro',
  stained_glass_pane: 'Painel de vidro',
  terracotta: 'Terracota',
  glazed_terracotta: 'Terracota vidrada',
  concrete_powder: 'Pó de betão',
  carpet: 'Tapete',
  shulker_box: 'Caixa de shulker',
  candle: 'Vela',
  candle_cake: 'Bolo com vela',
  concrete: 'Betão',
  wool: 'Lã',
};
const stone = {
  stone: 'pedra',
  normal_stone: 'pedra lisa',
  stone_brick: 'tijolos de pedra',
  cobblestone: 'calçada',
  brick: 'tijolo',
  mossy_cobblestone: 'calçada com musgo',
  mossy_stone_brick: 'tijolos de pedra com musgo',
  smooth_stone: 'pedra polida',
  petrified_oak: 'carvalho petrificado',
  deepslate: 'ardósia',
  cobbled_deepslate: 'ardósia talhada',
  deepslate_tile: 'ladrilhos de ardósia',
  deepslate_brick: 'tijolos de ardósia',
  granite: 'granito',
  diorite: 'diorito',
  andesite: 'andesito',
  sandstone: 'arenito',
  red_sandstone: 'arenito vermelho',
  quartz: 'quartzo',
  nether_brick: 'tijolos do Nether',
  blackstone: 'pedra negra',
  tuff: 'tufo',
  calcite: 'calcite',
  prismarine: 'prismarinho',
  mud_brick: 'tijolos de lama',
  end_brick: 'tijolos do End',
  cut_copper: 'cobre cortado',
};
const names = {
  calcite_bricks: 'Tijolos de calcite',
  polished_blackstone_button: 'Botão de pedra negra polida',
  polished_blackstone_pressure_plate: 'Placa de pressão de pedra negra polida',
  allium: 'Alho ornamental',
  allow: 'Permissão',
  amethyst_cluster: 'Aglomerado de ametista',
  ancient_debris: 'Detritos antigos',
  azalea: 'Azálea',
  azalea_leaves: 'Folhas de azálea',
  azalea_leaves_flowered: 'Folhas de azálea florida',
  azure_bluet: 'Centáurea azul',
  bamboo_block: 'Bloco de bambu',
  basalt: 'Basalto',
  bee_nest: 'Ninho de abelhas',
  beehive: 'Colmeia',
  beetroot: 'Beterraba',
  big_dripleaf: 'Folha-goteira grande',
  blast_furnace: 'Alto-forno',
  blue_orchid: 'Orquídea azul',
  bone_block: 'Bloco de osso',
  border_block: 'Bloco de fronteira',
  brittle_ice: 'Gelo quebradiço',
  brown_mushroom_block: 'Bloco de cogumelo castanho',
  bubble_column: 'Coluna de bolhas',
  budding_amethyst: 'Ametista em formação',
  bush: 'Arbusto',
  cactus_flower: 'Flor de cato',
  calcite_pillar: 'Pilar de calcite',
  calibrated_sculk_sensor: 'Sensor de sculk calibrado',
  camera: 'Câmara',
  candle: 'Vela',
  candle_cake: 'Bolo com vela',
  cartography_table: 'Mesa de cartografia',
  carved_pumpkin: 'Abóbora esculpida',
  cave_vines: 'Trepadeiras das cavernas',
  cave_vines_body_with_berries: 'Trepadeira com bagas',
  cave_vines_head_with_berries: 'Ponta de trepadeira com bagas',
  chain_command_block: 'Bloco de comandos em cadeia',
  chemical_heat: 'Aquecedor químico',
  chipped_anvil: 'Bigorna lascada',
  chiseled_bookshelf: 'Estante esculpida',
  chorus_flower: 'Flor de coro',
  chorus_plant: 'Planta de coro',
  cinnabar: 'Cinábrio',
  cinnabar_bricks: 'Tijolos de cinábrio',
  closed_eyeblossom: 'Flor-olho fechada',
  coarse_dirt: 'Terra infértil',
  cocoa: 'Cacau',
  composter: 'Compostor',
  compound_creator: 'Criador de compostos',
  conduit: 'Aqueduto',
  cornflower: 'Centáurea',
  crafter: 'Fabricador',
  creaking_heart: 'Coração do rangente',
  creeper_head: 'Cabeça de creeper',
  crimson_fungus: 'Fungo carmesim',
  crimson_nylium: 'Nicélio carmesim',
  crimson_roots: 'Raízes carmesim',
  crying_obsidian: 'Obsidiana chorosa',
  cut_red_sandstone: 'Arenito vermelho cortado',
  cut_sandstone: 'Arenito cortado',
  damaged_anvil: 'Bigorna danificada',
  dark_prismarine: 'Prismarinho escuro',
  darkoak_standing_sign: 'Placa de carvalho escuro',
  darkoak_wall_sign: 'Placa de parede de carvalho escuro',
  daylight_detector: 'Sensor de luz solar',
  daylight_detector_inverted: 'Sensor de luz solar invertido',
  deadbush: 'Arbusto seco',
  decorated_pot: 'Vaso decorado',
  deepslate_tiles: 'Ladrilhos de ardósia',
  deny: 'Proibição',
  dirt_with_roots: 'Terra com raízes',
  dragon_head: 'Cabeça de dragão',
  dried_ghast: 'Ghast seco',
  dried_kelp_block: 'Bloco de algas secas',
  dripstone_block: 'Bloco de espeleotema',
  dropper: 'Ejetor',
  end_bricks: 'Tijolos do End',
  end_portal_frame: 'Moldura do portal do End',
  end_rod: 'Vara do End',
  fern: 'Feto',
  firefly_bush: 'Arbusto de pirilampos',
  fletching_table: 'Mesa de flechas',
  flowering_azalea: 'Azálea florida',
  frame: 'Moldura',
  frog_spawn: 'Ovos de rã',
  frosted_ice: 'Gelo fosco',
  gilded_blackstone: 'Pedra negra dourada',
  glow_frame: 'Moldura luminosa',
  glow_lichen: 'Líquen luminoso',
  golden_dandelion: 'Dente-de-leão dourado',
  grindstone: 'Mó',
  hanging_roots: 'Raízes suspensas',
  hard_glass: 'Vidro reforçado',
  hard_glass_pane: 'Painel de vidro reforçado',
  heavy_core: 'Núcleo pesado',
  heavy_weighted_pressure_plate: 'Placa de pressão pesada',
  honeycomb_block: 'Bloco de favo de mel',
  ice_crystal: 'Cristal de gelo',
  icicle: 'Estalactite de gelo',
  jigsaw: 'Bloco de encaixe',
  kelp: 'Alga',
  lab_table: 'Mesa de laboratório',
  lapis_ore: 'Minério de lápis-lazúli',
  large_amethyst_bud: 'Broto grande de ametista',
  large_fern: 'Feto grande',
  leaf_litter: 'Folhas caídas',
  light_weighted_pressure_plate: 'Placa de pressão leve',
  lightning_rod: 'Para-raios',
  lilac: 'Lilás',
  lily_of_the_valley: 'Lírio-do-vale',
  lodestone: 'Magnetite',
  loom: 'Tear',
  mangrove_propagule: 'Propágulo de mangue',
  mangrove_roots: 'Raízes de mangue',
  material_reducer: 'Redutor de materiais',
  medium_amethyst_bud: 'Broto médio de ametista',
  melon_stem: 'Caule de melancia',
  mob_spawner: 'Gerador de criaturas',
  moss_carpet: 'Tapete de musgo',
  mud_bricks: 'Tijolos de lama',
  muddy_mangrove_roots: 'Raízes de mangue com lama',
  mushroom_stem: 'Pé de cogumelo',
  mycelium: 'Micélio',
  nether_brick_fence: 'Cerca de tijolos do Nether',
  nether_gold_ore: 'Minério de ouro do Nether',
  nether_sprouts: 'Rebentos do Nether',
  nether_wart: 'Fungo do Nether',
  nether_wart_block: 'Bloco de fungos do Nether',
  netherite_block: 'Bloco de netherite',
  ochre_froglight: 'Luz de rã ocre',
  open_eyeblossom: 'Flor-olho aberta',
  orange_poplar_leaves: 'Folhas laranja de choupo',
  orange_tulip: 'Tulipa laranja',
  oxeye_daisy: 'Margarida',
  packed_ice_bricks: 'Tijolos de gelo compacto',
  packed_mud: 'Lama compacta',
  pale_hanging_moss: 'Musgo pálido suspenso',
  pale_moss_block: 'Bloco de musgo pálido',
  pale_moss_carpet: 'Tapete de musgo pálido',
  pearlescent_froglight: 'Luz de rã nacarada',
  peony: 'Peónia',
  piglin_head: 'Cabeça de piglin',
  pink_tulip: 'Tulipa rosa',
  pitcher_crop: 'Rebento de planta carnívora',
  pitcher_plant: 'Planta carnívora',
  player_head: 'Cabeça de jogador',
  pointed_dripstone: 'Espeleotema pontiagudo',
  potent_sulfur: 'Enxofre potente',
  powder_snow: 'Neve em pó',
  powered_comparator: 'Comparador ativo',
  powered_repeater: 'Repetidor ativo',
  prismarine_bricks: 'Tijolos de prismarinho',
  pumpkin_stem: 'Caule de abóbora',
  purpur_block: 'Bloco de púrpura',
  purpur_pillar: 'Pilar de púrpura',
  quartz_bricks: 'Tijolos de quartzo',
  quartz_ore: 'Minério de quartzo',
  quartz_pillar: 'Pilar de quartzo',
  raw_gold_block: 'Bloco de ouro bruto',
  raw_iron_block: 'Bloco de ferro bruto',
  red_mushroom_block: 'Bloco de cogumelo vermelho',
  red_nether_brick: 'Tijolos vermelhos do Nether',
  red_poplar_leaves: 'Folhas vermelhas de choupo',
  red_shrub: 'Arbusto vermelho',
  red_tulip: 'Tulipa vermelha',
  redstone_ore: 'Minério de redstone',
  reeds: 'Cana-de-açúcar',
  reinforced_deepslate: 'Ardósia reforçada',
  repeating_command_block: 'Bloco de comandos de repetição',
  resin_block: 'Bloco de resina',
  resin_bricks: 'Tijolos de resina',
  resin_clump: 'Gota de resina',
  respawn_anchor: 'Âncora de renascimento',
  sculk_catalyst: 'Catalisador de sculk',
  sculk_sensor: 'Sensor de sculk',
  sculk_shrieker: 'Alarme de sculk',
  sculk_vein: 'Veio de sculk',
  sea_pickle: 'Pepino-do-mar',
  seagrass: 'Erva marinha',
  shelf_mushroom: 'Cogumelo de tronco',
  short_dry_grass: 'Erva seca curta',
  shroomlight: 'Cogumelo luminoso',
  silver_glazed_terracotta: 'Terracota vidrada cinzenta clara',
  skeleton_skull: 'Crânio de esqueleto',
  slime: 'Bloco de slime',
  small_amethyst_bud: 'Broto pequeno de ametista',
  small_dripleaf_block: 'Folha-goteira pequena',
  smithing_table: 'Mesa de ferraria',
  smoker: 'Fumeiro',
  smooth_basalt: 'Basalto liso',
  smooth_red_sandstone: 'Arenito vermelho liso',
  smooth_sandstone: 'Arenito liso',
  sniffer_egg: 'Ovo de farejador',
  snow_bricks: 'Tijolos de neve',
  soul_campfire: 'Fogueira das almas',
  soul_fire: 'Fogo das almas',
  soul_lantern: 'Lanterna das almas',
  soul_sand: 'Areia das almas',
  soul_soil: 'Terra das almas',
  soul_torch: 'Tocha das almas',
  spore_blossom: 'Flor de esporos',
  sticky_piston_arm_collision: 'Braço de pistão pegajoso',
  stonecutter_block: 'Cortador de pedra',
  straw_bed: 'Cama de palha',
  stripped_bamboo_block: 'Bloco de bambu sem casca',
  structure_void: 'Vazio de estrutura',
  sulfur: 'Enxofre',
  sulfur_bricks: 'Tijolos de enxofre',
  sulfur_spike: 'Ponta de enxofre',
  suspicious_gravel: 'Cascalho suspeito',
  suspicious_sand: 'Areia suspeita',
  sweet_berry_bush: 'Arbusto de bagas doces',
  tall_dry_grass: 'Erva seca alta',
  target: 'Alvo',
  tinted_glass: 'Vidro fumado',
  torchflower: 'Flor-tocha',
  torchflower_crop: 'Rebento de flor-tocha',
  trial_spawner: 'Gerador de desafios',
  trip_wire: 'Fio de armadilha',
  tripwire_hook: 'Gancho de armadilha',
  tuff_bricks: 'Tijolos de tufo',
  turtle_egg: 'Ovo de tartaruga',
  twisting_vines: 'Trepadeiras retorcidas',
  underwater_tnt: 'TNT subaquático',
  underwater_torch: 'Tocha subaquática',
  undyed_shulker_box: 'Caixa de shulker sem cor',
  unknown: 'Bloco desconhecido',
  unlit_redstone_torch: 'Tocha de redstone apagada',
  unpowered_comparator: 'Comparador inativo',
  unpowered_repeater: 'Repetidor inativo',
  vault: 'Cofre',
  verdant_froglight: 'Luz de rã verde',
  warped_fungus: 'Fungo distorcido',
  warped_nylium: 'Nicélio distorcido',
  warped_roots: 'Raízes distorcidas',
  warped_wart_block: 'Bloco de fungos distorcidos',
  waterlily: 'Nenúfar',
  web: 'Teia de aranha',
  weeping_vines: 'Trepadeiras chorosas',
  wet_sponge: 'Esponja molhada',
  white_tulip: 'Tulipa branca',
  wildflowers: 'Flores silvestres',
  wither_rose: 'Rosa do Wither',
  wither_skeleton_skull: 'Crânio de esqueleto do Wither',
  yellow_poplar_leaves: 'Folhas amarelas de choupo',
  zombie_head: 'Cabeça de zombie',
  copper_door: 'Porta de cobre',
  copper_bars: 'Grades de cobre',
  copper_chain: 'Corrente de cobre',
  copper: 'Cobre',
  copper_grate: 'Grelha de cobre',
  raw_copper_block: 'Bloco de cobre bruto',
  copper_trapdoor: 'Alçapão de cobre',
  copper_chest: 'Baú de cobre',
  copper_golem_statue: 'Estátua de gólem de cobre',
  copper_torch: 'Tocha de cobre',
  copper_bulb: 'Lâmpada de cobre',
  copper_lantern: 'Lanterna de cobre',
  copper_block: 'Bloco de cobre',
  quartz_block: 'Bloco de quartzo',
  soulshale: 'Xisto das almas',
  nether_bricks: 'Tijolos do Nether',
  end_stone_brick: 'Tijolos do End',
  packed_ice_brick: 'Tijolos de gelo compacto',
  prismarine_brick: 'Tijolos de prismarinho',
  purpur: 'Púrpura',
  resin_brick: 'Tijolos de resina',
  smooth_quartz: 'Quartzo liso',
  snow_brick: 'Tijolos de neve',
  sulfur_brick: 'Tijolos de enxofre',
  tuff_brick: 'Tijolos de tufo',
  blackstone_brick: 'Tijolos de pedra negra',
  calcite_brick: 'Tijolos de calcite',
  cinnabar_brick: 'Tijolos de cinábrio',
  polished_blackstone_bricks: 'Tijolos de pedra negra polida',
  deepslate_bricks: 'Tijolos de ardósia',
  structure_block: 'Bloco de estrutura',
  short_grass: 'Erva curta',
  yellow_flower: 'Flor amarela',
  poppy: 'Papoila',
  stonebrick: 'Tijolos de pedra',
  glass_pane: 'Painel de vidro',
  stone_button: 'Botão de pedra',
  chest: 'Baú',
  bookshelf: 'Estante de livros',
  stone_pressure_plate: 'Placa de pressão de pedra',
  bed: 'Cama',
  double_stone_block_slab: 'Laje dupla de pedra',
  wall_sign: 'Placa de parede',
  iron_door: 'Porta de ferro',
  ladder: 'Escada de mão',
  trapdoor: 'Alçapão de carvalho',
  water: 'Água',
  fence_gate: 'Portão de carvalho',
  torch: 'Tocha',
  iron_bars: 'Grades de ferro',
  enchanting_table: 'Mesa de encantamentos',
  piston: 'Pistão',
  piston_arm_collision: 'Braço de pistão',
  cauldron: 'Caldeirão',
  coal_block: 'Bloco de carvão',
  brewing_stand: 'Suporte de poções',
  crafting_table: 'Bancada de trabalho',
  furnace: 'Fornalha',
  lever: 'Alavanca',
  lava: 'Lava',
  flowing_lava: 'Lava corrente',
  flowing_water: 'Água corrente',
  fire: 'Fogo',
  brick_block: 'Tijolos',
  stone_bricks: 'Tijolos de pedra',
  mossy_stone_bricks: 'Tijolos de pedra com musgo',
  cracked_stone_bricks: 'Tijolos de pedra rachados',
  chiseled_stone_bricks: 'Tijolos de pedra esculpidos',
  bedrock: 'Rocha-mãe',
  barrel: 'Barril',
  sponge: 'Esponja',
  rail: 'Carril',
  golden_rail: 'Carril elétrico',
  activator_rail: 'Carril ativador',
  detector_rail: 'Carril detetor',
  redstone_wire: 'Fio de redstone',
  redstone_lamp: 'Lâmpada de redstone',
  redstone_torch: 'Tocha de redstone',
  sticky_piston: 'Pistão pegajoso',
  hopper: 'Funil',
  dispenser: 'Distribuidor',
  observer: 'Observador',
  command_block: 'Bloco de comandos',
  ender_chest: 'Baú do End',
  trapped_chest: 'Baú armadilhado',
  anvil: 'Bigorna',
  beacon: 'Farol',
  lantern: 'Lanterna',
  campfire: 'Fogueira',
  flower_pot: 'Vaso de flores',
  cake: 'Bolo',
  cactus: 'Cato',
  bamboo: 'Bambu',
  tall_grass: 'Erva alta',
  grass_path: 'Caminho de terra',
  wheat: 'Trigo',
  carrots: 'Cenouras',
  potatoes: 'Batatas',
  sunflower: 'Girassol',
  dandelion: 'Dente-de-leão',
  daisy: 'Margarida',
  rose_bush: 'Roseira',
  pink_petals: 'Pétalas cor-de-rosa',
  vine: 'Trepadeira',
  pumpkin: 'Abóbora',
  melon_block: 'Melancia',
  brown_mushroom: 'Cogumelo castanho',
  red_mushroom: 'Cogumelo vermelho',
  moss_block: 'Bloco de musgo',
  farmland: 'Terra lavrada',
  honey_block: 'Bloco de mel',
  hay_block: 'Fardo de palha',
  red_sand: 'Areia vermelha',
  snow_layer: 'Camada de neve',
  packed_ice: 'Gelo compacto',
  blue_ice: 'Gelo azul',
  iron_trapdoor: 'Alçapão de ferro',
  iron_chain: 'Corrente de ferro',
  bell: 'Sino',
  scaffolding: 'Andaime',
  tnt: 'TNT',
  barrier: 'Barreira',
  standing_sign: 'Placa de carvalho',
  standing_banner: 'Estandarte',
  wall_banner: 'Estandarte de parede',
  jukebox: 'Jukebox',
  noteblock: 'Bloco musical',
  lectern: 'Atril',
  diamond_ore: 'Minério de diamante',
  gold_ore: 'Minério de ouro',
  iron_ore: 'Minério de ferro',
  emerald_ore: 'Minério de esmeralda',
  coal_ore: 'Minério de carvão',
  copper_ore: 'Minério de cobre',
  portal: 'Portal do Nether',
  end_portal: 'Portal do End',
  end_stone: 'Pedra do End',
  dragon_egg: 'Ovo de dragão',
  stone_stairs: 'Escadas de calçada',
  normal_stone_stairs: 'Escadas de pedra',
  hardened_clay: 'Terracota',
};
const swatches = [
  [/cherry_leaves|pink_petals|pink_tulip|peony/, 'f19aae'],
  [/orange_poplar|orange_tulip/, 'e2923a'],
  [/red_poplar|red_tulip|rose_bush/, 'd74340'],
  [/brain_coral/, 'd7629f'],
  [/bubble_coral/, '9c67c9'],
  [/tube_coral/, '496ecb'],
  [/horn_coral/, 'e4c44b'],
  [/fire_coral/, 'c54c40'],
  [/glass|ice|diamond|sea_lantern/, '99def0'],
  [/water$|lapis/, '327ddc'],
  [/lava|fire$|campfire|magma/, 'f86b18'],
  [/torch|lantern|gold|yellow_flower|dandelion|honey|hay_block|sunflower/, 'ffc645'],
  [/grass|leaves|moss|fern|cactus|bush|vine|azalea|kelp|wheat|sapling|lily|slime|reeds/, '68a342'],
  [/poppy|redstone|tnt|^bed$/, 'de413a'],
  [/emerald/, '35c784'],
  [/amethyst|purpur|chorus|portal/, '9965c7'],
  [/oxidized|weathered|prismarine/, '47a18f'],
  [/copper|resin|pumpkin/, 'd77d43'],
  [/nether|crimson/, '71383f'],
  [/deepslate|blackstone|coal|obsidian|anvil|cauldron|hopper/, '393845'],
  [/snow|quartz|calcite|diorite/, 'efece6'],
  [/iron|chain/, 'c6cbcf'],
  [/red_sand|granite|terracotta|^brick/, 'b3644b'],
  [/sand|end_stone/, 'e3ce94'],
  [/dirt|mud|soul|farmland/, '77503a'],
  [/book|chest|crafting|ladder|sign|barrel|fence|trapdoor|wood|shelf|piston|lever/, 'b78041'],
  [/bone/, 'e8e4d8'],
  [/stone|slab|brick|furnace|rail|ore|andesite|gravel|tuff/, '85868a'],
];

function category(k, wood, dye) {
  if (/^element_|^chemical|^compound_|lab_table|material_reducer/.test(k)) return 'Química';
  if (
    /^light_block|^structure_|command_block|^unknown|^allow$|^deny$|barrier|jigsaw|collision|border_block/.test(
      k,
    )
  )
    return 'Técnicos';
  if (k.endsWith('_stairs')) return 'Escadas';
  if (k.endsWith('_slab')) return 'Lajes';
  if (/door|_gate|_fence|_wall$|_bars$|ladder/.test(k)) return 'Portas e vedações';
  if (/glass|torch|lantern|candle|light|lamp/.test(k)) return 'Vidros e luz';
  if (
    /redstone|piston|lever|button|pressure_plate|rail|repeater|comparator|hopper|observer|dispenser|tnt|dropper/.test(
      k,
    )
  )
    return 'Mecanismos';
  if (
    /grass|flower|sapling|leaves|plant|coral|bush|fern|tulip|vine|mushroom|poppy|moss_block|water|lava|cactus|wheat|dandelion|kelp|ice|snow|dirt|roots|pumpkin|sand$/.test(
      k,
    )
  )
    return 'Natureza';
  if (
    /sign|banner|bed$|chest|bookshelf|crafting|table|furnace|brewing|cauldron|pot$|barrel|anvil|shelf/.test(k)
  )
    return 'Mobília e oficinas';
  if (wood) return 'Madeiras';
  if (dye || /terracotta/.test(k)) return 'Decoração e cores';
  if (/copper|_ore$|_metal|iron_|gold_|amethyst/.test(k)) return 'Metais e minérios';
  if (/stone|slate|brick|quartz|granite|andesite|calcite|diorite|tuff/.test(k)) return 'Pedra';
  return 'Outros';
}

function label(k, wood, dye) {
  if (names[k]) return names[k];
  if (k.startsWith('element_')) return 'Elemento ' + k.slice(8);
  if (k.startsWith('light_block_')) return 'Luz ' + k.slice(12);
  const coral = k.match(/^(dead_)?(brain|bubble|fire|horn|tube)_coral(_block|_fan|_wall_fan)?$/);
  if (coral) {
    const form = { _block: 'Bloco de ', _fan: 'Leque de ', _wall_fan: 'Leque de parede de ' };
    const types = { brain: 'cérebro', bubble: 'bolha', fire: 'fogo', horn: 'chifre', tube: 'tubo' };
    return (form[coral[3]] ?? '') + 'coral-' + types[coral[2]] + (coral[1] ? ' morto' : '');
  }
  if (k.startsWith('colored_torch_')) return 'Tocha · ' + dyes[k.slice(14)];
  if (k.startsWith('deepslate_') && k.endsWith('_ore')) return label(k.slice(10)) + ' em ardósia';
  if (k.includes('double_cut_copper_slab'))
    return 'Laje dupla de ' + label(k.replace('double_cut_copper_slab', 'cut_copper')).toLowerCase();
  const piece = k.match(/^(.+?)_(double_slab|slab|stairs|wall)$/);
  if (piece) {
    const form = { stairs: 'Escadas', slab: 'Laje', double_slab: 'Laje dupla', wall: 'Muro' }[piece[2]];
    return form + ' de ' + label(piece[1], wood, dye).toLowerCase();
  }
  if (stone[k]) return stone[k];
  if (wood) {
    const part = k.replace(/^stripped_/, '').slice(wood.length + 1);
    if (!part || forms[part])
      return (
        (part ? forms[part] + ' de ' : '') +
        woods[wood][0] +
        (k.startsWith('stripped_') ? ' · sem casca' : '')
      );
  }
  if (dye) {
    const material = colors[k.replace(/^hard_/, '').slice(dye.length + 1)];
    if (material) return material + (k.startsWith('hard_') ? ' reforçado' : '') + ' · ' + dyes[dye];
  }
  const treatment = {
    waxed: 'com cera',
    exposed: 'exposto',
    oxidized: 'oxidado',
    weathered: 'envelhecido',
    infested: 'com insetos',
    lit: 'aceso',
    chiseled: 'esculpido',
    cracked: 'com rachas',
    polished: 'polido',
  };
  const prefix = k.split('_')[0];
  if (treatment[prefix]) {
    const base = label(k.slice(prefix.length + 1));
    let adjective = treatment[prefix];
    if (/o$/.test(adjective)) {
      if (
        /^(pedra|ardósia|calcite|lâmpada|abóbora|fornalha|porta|corrente|lanterna|estátua|grelha|grades)/i.test(
          base,
        )
      )
        adjective = adjective.slice(0, -1) + 'a';
      if (/^(tijolos|grades)/i.test(base)) adjective += 's';
    }
    return base + ' ' + adjective;
  }
  return k.replaceAll('_', ' ');
}

export function extendPalette(blocks) {
  const basic = new Map(blocks.map((b) => [b.id.slice(10), b]));
  let i = 0;
  // Estes três nomes antigos ainda existem em obras de turmas anteriores.
  const legacy = [
    [{}, 'yellow_flower'],
    [{ stone_brick_type: 'default' }, 'stonebrick'],
    [{ 'minecraft:vertical_half': 'bottom', stone_slab_type: 'smooth_stone' }, 'double_stone_block_slab'],
  ];
  for (const [defaults, keys] of [...bedrockGroups, ...legacy])
    for (const k of keys.split(' ')) {
      const states = { ...defaults };
      if ('torch_facing_direction' in states) states.torch_facing_direction = 'top';
      if ('facing_direction' in states) states.facing_direction = 3;
      if (basic.has(k)) {
        basic.get(k).states = states;
        continue;
      }
      const wood = Object.keys(woods).find((w) => k.replace(/^stripped_/, '').startsWith(w + '_'));
      const dye = Object.keys(dyes).find((d) => k.replace(/^hard_/, '').startsWith(d + '_'));
      const title = label(k, wood, dye);
      const group = category(k, wood, dye);
      let tint = swatches.find(([pattern]) => pattern.test(k))?.[1];
      if (k.includes('mossy')) tint = '729348';
      if (k.startsWith('dead_')) tint = '827e78';
      if (wood && group !== 'Natureza') tint = woods[wood][1];
      if (dye && /glass|terracotta|concrete|carpet|shulker|wool|candle/.test(k))
        tint = basic.get(dye + '_wool').color.slice(1);
      const color = '#' + (tint ?? ['9e89ba', '748996', '9a8474', '6d9390', 'bea05a'][i % 5]);
      blocks.push({
        id: 'minecraft:' + k,
        name: title[0].toUpperCase() + title.slice(1),
        category: group,
        color,
        states,
        atlas: 'bedrock',
        col: i % 48,
        row: Math.floor(i / 48),
      });
      i++;
    }
}
