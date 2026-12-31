/** Uma frase para quem ainda não conhece o jogo. Escritas para o Tabularium, não são do livro. */
export const CLASS_TEXTS: Record<string, string> = {
  alquimista: 'Prepara bombas, elixires e mutagênicos.',
  animista: 'Carrega espíritos que emprestam magias diferentes a cada dia.',
  bardo: 'Anima o grupo com arte e conjura pelo talento.',
  barbaro: 'Entra em fúria, bate forte e aguenta muito.',
  bruxa: 'Aprende magia com um patrono, por meio de um familiar.',
  campeao: 'De armadura pesada, protege quem está ao lado.',
  cineticista: 'Dispara e molda um elemento, sem gastar magias.',
  clerigo: 'Cura e castiga com o poder de uma divindade.',
  comandante: 'Luta e dá ordens que movem os aliados.',
  druida: 'Magia da natureza, bichos e metamorfose.',
  runasculptor: 'Grava runas nas coisas e nos inimigos, e as detona.',
  batedor: 'Duelista ágil que luta com estilo e finaliza com um golpe.',
  exemplar: 'Um herói com uma centelha divina guardada nas armas.',
  feiticeiro: 'Magia que vem do sangue: poucas, sempre prontas.',
  guardiao: 'Fica na frente e puxa o perigo para si.',
  guerreiro: 'O melhor com armas: acerta mais e critica mais.',
  inventor: 'Usa uma invenção própria: arma, armadura ou máquina.',
  investigador: 'Estuda o alvo antes e ataca na hora certa.',
  invocador: 'Divide a luta com uma criatura ligada a ele.',
  ladino: 'Golpes sorrateiros e muitas perícias.',
  mago: 'Estuda e prepara as magias de cada dia.',
  'mago-guerra': 'Junta uma magia e um golpe de arma num ataque só.',
  monge: 'Rápido, luta com o corpo e com posturas.',
  necromante: 'Ergue mortos que lutam por ele.',
  oraculo: 'Tem magia divina, e paga por ela com uma maldição.',
  patrulheiro: 'Escolhe uma presa e a caça, de arco ou de perto.',
  pistoleiro: 'Especialista em armas de fogo e bestas.',
  psiquico: 'Amplia truques com a força da mente.',
  taumaturgo: 'Descobre a fraqueza do monstro e a usa contra ele.',
};
/** As que pedem menos regra na primeira ficha. */
export const EASY_CLASSES = [
  'guerreiro',
  'barbaro',
  'ladino',
  'patrulheiro',
  'clerigo',
  'feiticeiro',
];

export const ANCESTRY_TEXTS: Record<string, string> = {
  humano: 'Versátil e ambicioso, serve para qualquer classe.',
  elfo: 'Ágil, esperto e de vida longa.',
  anao: 'Resistente, teimoso e bom de forja.',
  gnomo: 'Curioso, colorido e ligado à magia.',
  goblin: 'Rápido, bagunceiro e cheio de energia.',
  halfling: 'Pequeno, sortudo e corajoso.',
  leshy: 'Um espírito da natureza num corpo de planta.',
  orc: 'Forte, direto e difícil de derrubar.',
};
export const COMMON_ANCESTRIES = Object.keys(ANCESTRY_TEXTS);
