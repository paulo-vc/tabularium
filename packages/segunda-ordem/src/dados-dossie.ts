/* Vocações do site de fãs Dossiê, com outras palavras, e as do Krampus no formato que a pessoa pode copiar e mudar. */
import type { Hv, Mv } from './dados-meuvo';
export type Fo = 'k' | 'd' | 'v' | 'o' | 'f' | 'h' | 'm' | 'w';
export const FON: Record<Fo, string> = {
  k: 'Oficial, Krampus',
  w: 'Oficial, A Vigília',
  d: 'Homebrew, moderno',
  v: 'Homebrew, Vigília',
  o: 'Homebrew, oneshots',
  f: 'Homebrew, documentos de fãs',
  h: 'Homebrew, Higan',
  m: 'Suas',
};
export interface Vp extends Mv {
  fo: Fo;
}
const F4 = (n: number) => [n, n, n, n];
const H = (n: string, x: string, ap = '', o: Partial<Hv> = {}): Hv => ({
  n,
  t: '',
  x,
  pd: F4(2),
  d: F4(4),
  q: [1, 2, 3, 4],
  ps: [],
  ...(ap ? { ap } : {}),
  ...o,
});
const V = (
  fo: Fo,
  n: string,
  r: string,
  per: string,
  apt: string,
  h: Hv,
  o: Partial<Mv> = {},
): Vp => ({ fo, n, r, it: '', per: per.split(' ').filter(Boolean), apt, h: [h], ...o });
const A = 'atle acro vig',
  P = 'Passiva',
  C = 'Ação',
  DOC = '\nSabe usar ';
export const DOS: Vp[] = [
  V(
    'd',
    'Acadêmico',
    'Historiador, professor, gente de arquivo e teoria',
    'apt pesq intu',
    'Humanas',
    H(
      'Dedicado',
      'Escolha uma *perícia*. Ela sobe *um passo* e pode chegar a [10] já no nível 1. Suba na aba Perícias.',
      'Escolha outra perícia de *Mente* para subir um passo, ou gaste *2 PD* para rolar de novo um dado na perícia escolhida.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Agente de Saúde',
    'Médico, enfermeira ou paramédico, calmo na pressão',
    'med intu disc',
    '',
    H(
      'Técnica Medicinal',
      'Gaste *uma ação e {pd} PD* para tratar alguém ferido e teste *Medicina* (DT 7). Se passar, a pessoa recupera PV igual à sua *RA*. Uma vez por cena em cada um.',
      'A cura também soma o seu dado de *Mente*, e tira uma condição leve, como sangramento.',
      { t: C, ps: ['med'] },
    ),
  ),
  V(
    'd',
    'Artista',
    'Música, texto, palco ou tela',
    'apt enga pers',
    'Artes',
    H(
      'Magnum Opus',
      'Sua obra é conhecida. *Uma vez por cena*, em *Aptidão (Artes)* ou *Persuasão*, gaste *{pd} PD* para somar +{dado}.',
      'A fama traz dinheiro: +1 de *riqueza* com Artes em [8], ou +2 com [12].',
      { d: F4(6), ps: ['apt', 'pers'] },
    ),
  ),
  V(
    'd',
    'Atleta',
    'Corpo no limite, todo dia',
    A,
    '',
    H(
      '110%',
      'Em um teste de *Físico* que não seja ataque, gaste *{pd} PD* para subir *um passo*.',
      'Vale também em ataque *desarmado*, e você sobe um passo em perseguições.',
      { ps: ['acro', 'atle', 'crime', 'furt', 'vig'] },
    ),
  ),
  V(
    'd',
    'Chef',
    'Cozinha bem, corta melhor ainda',
    'sobr vig perc',
    '',
    H(
      'Ingrediente Secreto',
      'No *descanso*, gaste *2 PD* para fazer uma refeição especial. Quem comer recupera [4] de *PV ou PD*, à escolha.',
      'O dado vira [6], e quem comeu soma +[4] no primeiro teste da próxima cena.',
    ),
  ),
  V(
    'd',
    'Cientista',
    'Método rigoroso contra o que não tem explicação',
    'pesq med tec',
    '',
    H(
      'Precaução Cirúrgica',
      'Escolha uma perícia de *Mente*. Gaste *{pd} PD* para analisar antes de agir e somar +{dado} nela.',
      'Seu PD passa a usar o dado de *Mente* no lugar do de Emoção, se for maior.',
      { ps: ['pesq', 'med', 'tec', 'ocul', 'maq', 'apt'] },
    ),
  ),
  V(
    'd',
    'Criminoso',
    'Entra onde não deve e conhece quem compra',
    'crime furt enga',
    '',
    H(
      'O Crime Compensa',
      'No fim da missão, você vende o que achou e ganha *1 ponto de compra*. Ao abrir fechaduras, sofre *uma tentativa a menos* de desgaste.',
      '*Uma vez por cena*, em Crime ou Furtividade, role de novo um dado que caiu em *1*.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Cultista Arrependido',
    'Saiu do culto, e agora usa o que aprendeu contra ele',
    'ocul disc enga',
    '',
    H(
      'Especialista em Elemento',
      'Escolha um *elemento*. Gaste *{pd} PD* para subir *um passo* ao reconhecer ou resistir a coisas dele.',
      '*Uma vez por rodada*, tire *2* do dano paranormal ou emocional causado por criatura desse elemento.',
      { ps: ['ocul', 'disc'] },
    ),
  ),
  V(
    'd',
    'Desgarrado',
    'Endurecido pela rua ou pelo mato',
    'vig sobr furt',
    '',
    H(
      'Calejado',
      'Você tem *+2 PV*, já somado, e soma *1* em testes de *lesão*.',
      'O bônus de PV vira *+4*, e você tira *1* de todo dano físico comum. Some os 2 PV na aba PV e PD.',
      { t: P },
    ),
    { pv: F4(2) },
  ),
  V(
    'd',
    'Engenheiro',
    'Estrutura, mecânica e gambiarra',
    'maq tec pesq',
    '',
    H(
      'Engenho Modular',
      'No *descanso* ou na preparação, gaste *uma ação e 2 PD* para dar uma *propriedade extra* a uma arma ou equipamento, por um tempo.',
      'A propriedade fica até o fim da *missão*, sem gastar ponto de compra.',
    ),
  ),
  V(
    'd',
    'Executivo',
    'Advoga, administra e negocia',
    'pers pesq intu',
    '',
    H(
      'Processo Otimizado',
      'Em um *teste estendido*, ou para revisar documentos, gaste *{pd} PD* para somar +{dado}.',
      'Pelo mesmo preço, dá o [6] a um *aliado* em teste estendido.',
      { d: F4(6), ps: ['pesq', 'apt'] },
    ),
  ),
  V(
    'd',
    'Investigador',
    'Detetive, perito ou repórter',
    'pesq perc intu',
    '',
    H(
      'Faro para Pistas',
      '*Uma vez por cena*, ao investigar, gaste *2 PD* para alcançar uma pista com dificuldade até *2 acima* do seu dado.',
      'Alcança até *4 acima*, ou examinar sem achar nada não custa PD.',
    ),
  ),
  V(
    'd',
    'Lutador',
    'Arte marcial ou briga de rua',
    'luta atle vig',
    '',
    H(
      'Mão Pesada',
      'Desarmado, seu dano é *RA+1*. Escolha também uma *propriedade* para usar com armas de perto.' +
        DOC +
        '*armas táticas*.',
      'Desarmado, o dano vira *RA+2*. Ao acertar, gaste *2 PD* para *empurrar ou derrubar* sem teste.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Magnata',
    'Dinheiro de família e telefone de gente importante',
    'pers apt intu',
    'Burocracia',
    H(
      'Herança',
      'Sua *riqueza* é *uma acima* da normal, com *5 pontos de compra* a mais no começo.',
      'No fim de cada missão, ganha *2 pontos de compra* e pode pagar um item comum para alguém.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Mercenário',
    'Luta por contrato, sem perguntar muito',
    'pont luta inti',
    '',
    H(
      'Posição de Combate',
      'Na *primeira rodada* de um combate, gaste *{pd} PD* para se posicionar e subir *um passo* no primeiro ataque.' +
        DOC +
        '*armas táticas e de fogo*.',
      'Ganha *1 ponto de compra* ao aceitar contrato perigoso.',
      { t: 'Ação livre', ps: ['luta', 'pont'] },
    ),
  ),
  V(
    'd',
    'Militar',
    'Veterano das forças armadas',
    'pont atle vig',
    '',
    H(
      'Para Bellum',
      'Escolha *armas táticas* ou *armas de fogo*: as desse grupo causam *+1* de dano.' +
        DOC +
        '*armas táticas e de fogo*.',
      'Usa também *armas pesadas*, e sobe *um passo* no primeiro ataque da cena.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Operário',
    'Ferramenta pesada e turno longo',
    'atle vig maq',
    '',
    H(
      'Esforço e Suor',
      'Uma *perícia física* sobe *um passo*. Suba na aba Perícias. Ou use suas ferramentas como arma simples, com dano *RA+2*.',
      'Ferramentas e armas simples ocupam *1 espaço a menos*.',
      { t: P },
    ),
  ),
  V(
    'd',
    'Policial',
    'Patrulha, ocorrência tensa e arma de serviço',
    'perc pont intu',
    '',
    H(
      'Patrulha',
      'Gaste *{pd} PD* para agir no primeiro turno contra ameaça escondida, sem sofrer por ter sido *pego de surpresa*.' +
        DOC +
        '*armas de fogo*.',
      'Ao mirar ou cobrir alguém com arma de fogo, essa pessoa soma +[4] na defesa.',
      { ps: ['perc', 'pont'] },
    ),
  ),
  V(
    'd',
    'Religioso',
    'Fé que acalma quem está com medo',
    'disc pers intu',
    '',
    H(
      'Acalentar',
      'Gaste *uma ação e {pd} PD* e teste *Disciplina ou Persuasão* (DT 7). Se passar, a pessoa recupera [6] *PD*. *Uma vez por cena*.',
      'Recupera [4][4] *PD*, e o *Dado de Pavor* da pessoa desce um passo.',
      { t: C, ps: ['disc', 'pers'] },
    ),
  ),
  V(
    'd',
    'Inabalável',
    'Já perdeu muito, e não quebra',
    'disc vig inti',
    '',
    H(
      'Vontade de Ferro',
      'Você tem *+{n} PD*. Já está somado na ficha.',
      'Soma *2* em testes de *trauma* ao chegar a 0 PD, e ignora *1* de dano emocional por cena.',
      { t: P, q: [2, 3, 4, 5] },
    ),
    { pd: [2, 3, 4, 5] },
  ),
  V(
    'd',
    'Servidor Público',
    'Sabe qual papel pedir, e em qual balcão',
    'apt intu pers',
    'Burocracia',
    H(
      'Espírito Cívico',
      'Ao *ajudar* alguém ou buscar *registro oficial*, gaste *{pd} PD* para dar *mais um passo*.',
      'Ajuda sem gastar ação para se preparar, e em *alcance curto*.',
      { ps: ['apt', 'intu', 'pers'] },
    ),
  ),
  V(
    'd',
    'Teórico da Conspiração',
    'Avisou no fórum, e ninguém ouviu',
    'ocul pesq tec',
    '',
    H(
      'Eu Já Sabia',
      'Na *primeira vez* que encontrar uma criatura ou fenômeno, gaste *{pd} PD* e teste *Ocultismo* (DT 7). Se passar, descobre uma *fraqueza* ou pista.',
      'Soma +[4] para resistir à presença de criatura que já *pesquisou*.',
      { ps: ['ocul'] },
    ),
  ),
  V(
    'd',
    'T.I.',
    'Sistema, rede e rastro digital',
    'tec pesq crime',
    '',
    H(
      'Motor de Busca',
      'Com um aparelho conectado, use *Tecnologia* no lugar de outra perícia de Mente para pesquisar. Gaste *{pd} PD* para somar +{dado}.',
      'De longe, abre *trava eletrônica* e desliga *câmera* em metade do tempo.',
      { ps: ['tec'] },
    ),
  ),
  V(
    'd',
    'Trabalhador Rural',
    'Terra, clima e bicho não assustam',
    'sobr atle vig',
    '',
    H(
      'Desbravador',
      'Terreno ruim da natureza não atrapalha você. Sobe *um passo* em *Sobrevivência* para rastrear ou guiar o grupo no mato.',
      'Carrega *2 espaços* a mais, e soma +[4] contra veneno natural.',
      { t: P },
    ),
  ),
  V(
    'v',
    'Ferreiro',
    'Faz arma, ferramenta e armadura para a aldeia',
    'luta ofic vig',
    '',
    H(
      'Segredo do Aço',
      'A armadura que você veste dá *+1 ponto de armadura*.' +
        DOC +
        '*armas e armaduras de guerra*.',
      'O bônus vira *+2*. No descanso, teste *Ofício (Metalurgia)* (DT 7) para consertar 1 ponto de uma armadura.',
      { t: P },
    ),
  ),
  V(
    'v',
    'Caçador',
    'Arco, rastro e um bicho leal',
    'pont sobr anim perc',
    '',
    H(
      'Companheiro Animal',
      'Um animal leal soma +[6] em *ataque de perto* ou para *rastrear*. Se o dado dele cair em *1*, ele se machuca e não ajuda mais nesta cena.' +
        DOC +
        '*armas táticas*.',
      'O dado vira [8], e ele só se machuca no *segundo* 1 da cena.',
      { t: 'Ação livre' },
    ),
  ),
  V(
    'v',
    'Monge',
    'Fé, disciplina e cuidado com os doentes',
    'disc med apt',
    'Religião',
    H(
      'Tratar Feridas',
      'Gaste *uma ação e {pd} PD* e teste *Medicina* (DT 7). Se passar, a pessoa recupera PV igual à sua *RA*. Uma vez por cena em cada um.',
      'Cura *RA+2*. Por *1 PD a mais*, trata a mesma pessoa uma segunda vez na cena.',
      { t: C, ps: ['med'] },
    ),
  ),
  V(
    'v',
    'Mercador',
    'Caravana, raridade e barganha',
    'pers enga intu',
    '',
    H(
      'Olho para Valor',
      'Começa com *2 pontos de compra* a mais, e sobe *um passo* em *Persuasão ou Intuição* numa negociação.',
      'Sua *riqueza* sobe uma categoria, e você leva *2 itens leves* sem contar na carga.',
      { t: P },
    ),
  ),
  V(
    'v',
    'Herborista',
    'Erva, óleo e veneno do bosque',
    'med sobr apt',
    'Folclore',
    H(
      'Arsenal de Herborista',
      'Três preparados. Cada um gasta *uma ação* e serve *uma vez por missão*.\n- *Tônico de urtiga-feroz.* Sobe o *Físico* de alguém em um passo até o fim da cena.\n- *Bálsamo de confrei.* Recupera [4][4] *PV* de quem ficar parado.\n- *Pote de vespas.* Ataque à distância com *Sobrevivência*, dano *RA+1*. O alvo *perde a próxima ação*.',
      '*Duas doses* de cada, e o bálsamo recupera [6][6].',
    ),
  ),
  V(
    'v',
    'Aristocrata',
    'Esgrima, etiqueta e brasão',
    'apt luta pers',
    'Nobreza',
    H(
      'Berço Nobre',
      'Sua *riqueza* é *uma acima* da normal. Você começa com equipamento melhor.' +
        DOC +
        '*armas táticas*.',
      'Sobe *um passo* em *Aptidão (Nobreza)* e *Persuasão* com autoridades e clãs.',
      { t: P },
    ),
  ),
];
/** As do Krampus, para copiar. Os números crescem com o patamar, como no livro. */
const K = (n: string, r: string, x: string, o: Partial<Hv> = {}, m: Partial<Mv> = {}): Vp => ({
  fo: 'k',
  n,
  r,
  it: '',
  h: [{ n, t: '', x, pd: [2, 3, 4, 5], d: [4, 6, 8, 10], q: [1, 2, 3, 4], ps: [], ...o }],
  ...m,
});
export const KRA: Vp[] = [
  K(
    'Cativante',
    'Faz amigos com facilidade',
    'Você tem *+{n}* de *relação*, e pode começar com um ponto já gasto.',
    { t: P },
  ),
  K(
    'Curandeiro',
    'Cura melhor',
    'Quando você *cura* PV ou PD de alguém, a pessoa recupera *+{n}*.',
    { t: P, q: [2, 3, 4, 5] },
  ),
  K(
    'Focado',
    'Bônus em um atributo',
    'Em um *teste do atributo* que você escolheu, gaste *{pd} PD* para somar +{dado}.',
  ),
  K(
    'Marcial',
    'Bate melhor',
    'Em um *teste de ataque*, gaste *{pd} PD* para somar +{dado}. Você também sabe usar armas *históricas* ou *táticas*, à sua escolha.',
    { d: [6, 8, 10, 12], ps: ['luta', 'pont'] },
  ),
  K(
    'Mentor',
    'Ajuda melhor',
    'Quando *ajuda* alguém, faça um teste da mesma perícia (DT 7). Se passar, a pessoa pode trocar *um dado* dela pelo *maior* que você tirou. Se ela passar, você recupera *{n} PD*.',
    { q: [0, 1, 2, 3] },
  ),
  K(
    'Observador',
    'Investiga melhor',
    'Quando *investiga*, escolha *duas perícias* da lista. Se *examinar*, some +{dado}.',
  ),
  K(
    'Perito',
    'Excelente em uma perícia',
    'Uma *perícia* que você escolhe vira *d{n}*, mesmo acima do limite do seu nível. Suba na aba Perícias.',
    { t: P, q: [8, 10, 12, 12] },
  ),
  K(
    'Resoluto',
    'Mais PD',
    'Você tem *+{n} PD*. Já está somado na ficha.',
    { t: P, q: [3, 6, 9, 12] },
    { pd: [3, 6, 9, 12] },
  ),
  K(
    'Robusto',
    'Mais PV',
    'Você tem *+{n} PV*. Já está somado na ficha.',
    { t: P, q: [3, 6, 9, 12] },
    { pv: [3, 6, 9, 12] },
  ),
  K(
    'Talentoso',
    'Ganha um poder geral',
    'Você tem *{n}* de *poder geral* à sua escolha. A lista ainda não saiu: combine com o mestre.',
    { t: P, q: [1, 1, 2, 2] },
  ),
];
