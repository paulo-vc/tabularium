/* Os personagens dos playtests, com os números das fichas e os textos reescritos. */
import { arte } from './arte';
import { habK, type Dd } from './base';
import { DESC } from './descr';
import { IMG0, VIS0, pdr, poeH, uid, vazia, type Modo, type Px, type S } from './tipos';
const ALAN = arte('alan');
const EDGAR = arte('edgar');
const ELOISA = arte('eloisa');
const KENIA = arte('kenia');
const VICTOR = arte('victor');
const SORCHA = arte('sorcha');
const SORCHA_T = arte('sorcha-t');
const CAVAN = arte('cavan');
const CAVAN_T = arte('cavan-t');
const RHIONA = arte('rhiona');
const RHIONA_T = arte('rhiona-t');
const ROWAN = arte('rowan');
const ROWAN_T = arte('rowan-t');
const SIRA = arte('sira');
const SIRA_T = arte('sira-t');
const AMANDA = arte('amanda');
const ANTONIO = arte('antonio');
const HEITOR = arte('heitor');
const RAVEN = arte('raven');
const VAL = arte('val');
const MUIRENN = arte('muirenn');
const MUIRENN_T = arte('muirenn-t');
const MALIK = arte('malik');
const MALIK_T = arte('malik-t');
const CORMAC = arte('cormac');
const CORMAC_T = arte('cormac-t');
const R_CAVAN = arte('r-cavan');
const R_CORMAC = arte('r-cormac');
const R_MALIK = arte('r-malik');
const R_MUIRENN = arte('r-muirenn');
const R_RHIONA = arte('r-rhiona');
const R_ROWAN = arte('r-rowan');
const R_SIRA = arte('r-sira');
const R_SORCHA = arte('r-sorcha');
const I_MACHADO = arte('i-machado');
const I_LANCA = arte('i-lanca');
const I_ESCUDO = arte('i-escudo');
const I_ESPADA = arte('i-espada');
const I_ADAGA = arte('i-adaga');
const Q = (n: string, e = 1, x = '', u = '') => ({
    id: uid(),
    n,
    e,
    x,
    ...(DESC[n] ? { d: DESC[n] } : {}),
    ...(u ? { u } : {}),
  }),
  X = (n: string, d: Dd, a: Px['a'] = 'm'): Px => ({ id: uid(), n, a, d });
const P = (x: number, y = 0) => ({ x, y, z: 100, e: 100 }),
  T = (u: string, w: number, z = 100) => ({ ...IMG0, u, op: false, w, h: 1150, z });
/** Retrato da cintura para cima, com o token de corpo inteiro guardado para trocar. */
const B = (u: string, w: number, t: string, wt: number) => ({
  img: { ...IMG0, u, w, h: 960, alt: { u: t, w: wt, h: 1050 } },
  vis: { ...VIS0, l: 3 as const, sem: true },
});
const G = (
  modo: Modo,
  nv: number,
  nome: string,
  perf: string,
  ocup: string,
  at: [Dd, Dd, Dd],
  pv: number,
  pd: number,
  per: Record<string, number>,
  hab: string[],
  r: string,
  o: Partial<S> = {},
): S => ({
  ...vazia(perf, modo, nv),
  nome,
  ocup,
  at: { f: at[0], m: at[1], e: at[2] },
  pv,
  pvM: pv,
  pd,
  pdM: pd,
  per: pdr(per),
  hab: hab.map((k) => poeH(habK(k))),
  img: { ...IMG0, r },
  cap: ({ 6: 6, 8: 8, 10: 10 } as Record<number, number>)[at[0]] ?? 10,
  ...o,
});
const RF: Record<string, string> = {
  Cavan: R_CAVAN,
  Cormac: R_CORMAC,
  Malik: R_MALIK,
  Muirenn: R_MUIRENN,
  Rhiona: R_RHIONA,
  Rowan: R_ROWAN,
  Sira: R_SIRA,
  Sorcha: R_SORCHA,
};
/** O que cada um acha dos outros: nome, grau e texto. */
const REL = (t: string) =>
  t
    .trim()
    .split('\n')
    .map((q) => {
      const [n, g, x] = q.trim().split('|');
      return { id: uid(), n, g: Number(g), x, us: false, u: RF[n] };
    });
const OFI0: { t: string; x: string; l: S[] }[] = [
  {
    t: 'Ídolo de Pedra, Ato I',
    x: 'Nível 2',
    l: [
      G(
        'playtest',
        2,
        'Alan',
        'Executor',
        'Cientista',
        [6, 8, 8],
        10,
        16,
        { apt: 6, crime: 6, disc: 6, enga: 6, perc: 8, pesq: 6, vig: 6 },
        ['fm1', 'imp1'],
        '',
        {
          img: T(ALAN, 358, 160),
          apt: 'Humanas',
          resumo: 'Réveillon de 2021 para 2022.',
          hist: 'Arqueólogo, está em casa fechando a mala. *Amanhã voa para o Iraque*, para escavar um sítio da antiga Mesopotâmia.\nÉ a chance de deixar alguma coisa para trás. Há três meses descobriu um *tumor no cérebro*, e lhe deram um ano.\nNum grupo de apoio pela internet, ficou próximo de *Gustavo*, que sofre por deixar a mulher e a filha.\nLá fora começam os fogos. *Depois, tudo escurece.*',
        },
      ),
      G(
        'playtest',
        2,
        'Edgar',
        'Executor',
        'Operário',
        [10, 6, 6],
        18,
        10,
        { atle: 8, crime: 6, inti: 6, luta: 6, perc: 6, sobr: 6, vig: 6 },
        ['esf', 'imp1'],
        '',
        {
          img: { ...T(EDGAR, 434, 152), x: -14 },
          vis: {
            ...VIS0,
            pos: { per: P(-42), atr: P(-34), hab: { x: 34, y: 8, z: 94, e: 100 }, bar: P(10) },
          },
          resumo: 'Réveillon de 2021 para 2022.',
          hist: 'Passa a virada sozinho no apartamento, com espumante barato e uma *live de futebol* no celular.\nPouco antes do Natal, soube que tem uma *doença degenerativa*. Dois anos, no máximo.\nContinuou indo ao porto, carregar e descarregar, sem saber direito *para quê*.\nNa tela, a contagem chega aos últimos segundos. *Depois, tudo escurece.*',
        },
      ),
      G(
        'playtest',
        2,
        'Eloísa',
        'Analista',
        'Artista',
        [8, 8, 6],
        12,
        14,
        { acro: 6, crime: 6, disc: 6, intu: 8, perc: 6, pesq: 6, tec: 6 },
        ['ava', 'fe1'],
        '',
        {
          img: T(ELOISA, 352, 160),
          resumo: 'Réveillon de 2021 para 2022.',
          hist: 'Influencer, ganha a vida mostrando uma *rotina perfeita*: maquiagem, moda, gratidão e publicidade.\nNinguém sabe das dores de cabeça, das tonturas e do *sangue na tosse*. Tristeza não dá curtida.\nO que é de verdade está na sala: a esposa, *Mara*, e o filho, *Bruninho*. Ela abraça os dois e começa a gravar a contagem.\n*Depois, tudo escurece.*',
        },
      ),
      G(
        'playtest',
        2,
        'Kênia',
        'Analista',
        'Profissional de Escritório',
        [6, 10, 6],
        12,
        12,
        { acro: 6, apt: 6, atle: 6, disc: 6, intu: 6, perc: 6, pesq: 6, tec: 8, vig: 6 },
        ['ava', 'cot'],
        '',
        {
          img: T(KENIA, 368, 160),
          apt: 'Atualidades',
          resumo: 'Réveillon de 2021 para 2022.',
          hist: 'De dia cursava *Direito* e sonhava com um concurso. De noite resolvia problema de internet por telefone, e chegou a funcionária do mês. No fim de semana, nadava.\nO *lúpus* tirou primeiro a piscina, depois a faculdade. Quando nenhum tratamento funcionou, o resto perdeu a graça.\nAceitou o plantão da virada porque pagava melhor. Come salgadinho num *escritório quase vazio* e escuta os fogos.\n*Depois, tudo escurece.*',
        },
      ),
      G(
        'playtest',
        2,
        'Victor',
        'Vigilante',
        'Professor',
        [8, 6, 8],
        14,
        14,
        { apt: 6, atle: 6, disc: 6, perc: 6, pesq: 8, vig: 6 },
        ['men', 'pro1'],
        '',
        {
          img: T(VICTOR, 393, 160),
          apt: 'Humanas',
          resumo: 'Réveillon de 2021 para 2022.',
          hist: 'Dá aula de *literatura* no ensino médio. Foi à festa de uns amigos para não ficar em casa pensando no diagnóstico.\nPassou horas conversando com *Gustavo*, que comemorava com a família o que chamou de último ano novo. Falar com alguém na mesma situação aliviou um pouco.\nGustavo indicou um *grupo de apoio* pela internet. Os fogos começaram no meio da conversa.\n*Depois, tudo escurece.*',
        },
      ),
    ],
  },
  {
    t: 'Ídolo de Pedra, Ato II',
    x: 'Nível 6',
    l: [
      G(
        'playtest',
        6,
        'Amanda',
        'Analista',
        'Cientista',
        [8, 8, 8],
        26,
        26,
        {
          apt: 8,
          crime: 6,
          disc: 6,
          enga: 6,
          intu: 8,
          maq: 6,
          med: 6,
          perc: 10,
          pesq: 10,
          tec: 10,
        },
        ['ava', 'fm2', 'olh'],
        '',
        {
          img: T(AMANDA, 435),
          apt: 'Burocracia',
          px: [X('Aptidão (Exatas)', 8)],
          idade: '25',
          hist: 'Prodígio da *ciência forense*, fechou casos que ninguém fechava. Fala pouco, confia menos ainda.\nAté o dia em que achou, na cena de um crime, um *elemento que a química não explica*. Procurar a resposta a levou até a Ordo Realitas. Lá, a desconfiança dela virou a melhor ferramenta da equipe.',
        },
      ),
      G(
        'playtest',
        6,
        'Antônio',
        'Analista',
        'Professor',
        [6, 12, 6],
        24,
        24,
        {
          apt: 10,
          crime: 8,
          disc: 10,
          enga: 8,
          furt: 6,
          intu: 8,
          ocul: 10,
          perc: 8,
          pont: 6,
          tec: 6,
          vig: 8,
        },
        ['amo', 'ava', 'men'],
        '',
        {
          img: T(ANTONIO, 410),
          apt: 'Humanas',
          px: [X('Aptidão (Burocracia)', 8)],
          idade: '60',
          hist: 'Pesquisador respeitado na universidade, tem um projeto de *filosofia da ciência* que os colegas acham uma piada.\nEle deixa que riam. O projeto é *fachada*: o que ele estuda de verdade são as manifestações do paranormal, e quem lê os resultados é a Ordo Realitas.',
        },
      ),
      G(
        'playtest',
        6,
        'Heitor',
        'Executor',
        'Policial',
        [10, 6, 8],
        34,
        20,
        { apt: 8, atle: 10, disc: 6, inti: 6, luta: 10, perc: 10, pesq: 6, pont: 8, vig: 8 },
        ['imp2', 'inc', 'lin'],
        '',
        {
          img: T(HEITOR, 471),
          apt: 'Tática',
          idade: '31',
          hist: 'Largou a polícia e virou *linha de frente* da Ordo Realitas.\nÉ grande, sério, e tem no pescoço uma *cicatriz* sobre a qual ninguém pergunta. Quem trabalha com ele conhece o outro lado: um sorriso discreto, guardado para os amigos.',
        },
      ),
      G(
        'playtest',
        6,
        'Raven',
        'Executor',
        'Militar',
        [10, 8, 6],
        28,
        24,
        {
          apt: 10,
          atle: 8,
          disc: 6,
          inti: 6,
          luta: 6,
          maq: 10,
          perc: 8,
          pont: 10,
          sobr: 8,
          vig: 10,
        },
        ['est', 'imp4', 'par'],
        '',
        {
          impM: 3,
          img: T(RAVEN, 376),
          apt: 'Tática',
          idade: '29',
          hist: 'Queria voar desde criança. Passou pela academia de oficiais, virou *piloto* e serviu fora do país.\nAlguma coisa mudou numa *missão de paz*, e ela não conta o quê. Voltou, deixou a Força Aérea e hoje divide o tempo entre a aviação civil e a Ordo Realitas.',
        },
      ),
      G(
        'playtest',
        6,
        'Val',
        'Vigilante',
        'Médico',
        [6, 10, 8],
        18,
        32,
        {
          apt: 10,
          disc: 10,
          enga: 6,
          intu: 8,
          med: 10,
          ocul: 8,
          perc: 6,
          pers: 8,
          pesq: 6,
          pont: 10,
          tec: 10,
        },
        ['pro2', 'tem', 'var'],
        '',
        {
          img: T(VAL, 397),
          apt: 'Exatas',
          idade: '28',
          hist: 'Vem de uma família de *caçadores esportivos*, e passou anos tentando caber nela. Aprendeu a mirar muito bem.\nTudo mudou depois de *um encontro com o paranormal*. Foi estudar medicina: em vez de tirar vidas, queria salvar.',
        },
      ),
    ],
  },
  {
    t: 'A Vigília, oneshot',
    x: 'Nível 3',
    l: [
      G(
        'vigilia',
        3,
        'Sorcha Roth',
        'Vigilante',
        'Talentosa',
        [8, 6, 8],
        22,
        14,
        { atle: 8, disc: 8, intu: 6, luta: 8, med: 6, perc: 6, vig: 8 },
        ['pro3', 'gua', 'isb'],
        '',
        {
          ...B(SORCHA, 607, SORCHA_T, 484),
          apt: 'Erudição',
          pa: 1,
          it: [
            Q(
              'Lança',
              2,
              'arma corpo a corpo, dano RA+2, um passo a mais no primeiro ataque contra quem ainda não a atacou',
              I_LANCA,
            ),
            Q(
              'Escudo',
              1,
              'se perder um teste de ataque oposto e somar 7 ou mais, tira a sua RB do dano',
              I_ESCUDO,
            ),
            Q('Elmo aberto', 1, '1 de armadura, Percepção desce 1 passo'),
          ],
          resumo: 'Uma infância interrompida, uma lança e poucas palavras.',
          hist: 'Nasceu numa vila de pescadores. Era criança quando os *vikings* chegaram pela praia, e não sobrou vila.\nCresceu nas estradas. Foi *batedora e mercenária* de chefes de clã, e aprendeu a dormir pouco e a escutar muito.\nParou em *Ballynyr*, onde vigia os caminhos que chegam na aldeia. Fala só o necessário e desconfia de quem sorri demais.',
          rel: REL(`Cavan|1|Alguém tem que proteger um homem bom desse jeito.
Cormac|1|O sotaque e a postura não combinam com a história dele.
Malik|0|Pergunta demais. Ela fica de olho.
Muirenn|2|Admira o que ela sabe fazer com a floresta.
Rhiona|2|A lança que a mantém viva saiu daquela forja.
Rowan|1|Respeita o trabalho dele, de longe do lobo.
Sira|0|Quem anda assim já lutou no mar. Por que esconder?`),
        },
      ),
      G(
        'vigilia',
        3,
        'Irmão Cavan',
        'Analista',
        'Professor',
        [6, 10, 6],
        15,
        15,
        {
          acro: 6,
          apt: 6,
          atle: 10,
          disc: 8,
          pesq: 8,
          intu: 6,
          luta: 8,
          med: 6,
          ocul: 6,
          perc: 6,
          vig: 6,
        },
        ['ana3', 'crv', 'mev'],
        '',
        {
          ...B(CAVAN, 682, CAVAN_T, 458),
          apt: 'Erudição',
          it: [Q('Porrete', 1, 'arma corpo a corpo, dano RA+1')],
          resumo: 'Do Mosteiro do Olmo Cinzento.',
          hist: 'Tinha sete anos quando o irmão morreu de fome no inverno. A família, sem saída, entregou o menino ao *Mosteiro do Olmo Cinzento*.\nLá aprendeu a ler, a cuidar das contas e a trabalhar com as mãos. Fez os votos e foi mandado para *Ballynyr*, ensinar hinos e plantio.\n*Rhiona* abriu as portas da aldeia para ele. Nem todas: o que ele prega esbarra nas crenças antigas do lugar.\nGosta de contas certas, de bons conselhos e de letra bonita.',
          rel: REL(`Cormac|1|Percebeu que ele é nobre, e guarda o segredo.
Malik|1|Admira tanto conhecimento, mas ainda de longe.
Muirenn|0|Não aprova as tradições dela. Também não a odeia.
Rhiona|3|A amiga mais próxima. A admiração já passou do que os votos permitem.
Rowan|0|Queria conversar mais com ele.
Sira|0|Espera ela melhorar para fazer perguntas.
Sorcha|0|Ela deve ter sofrido muito.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Rowan Lobo Castanho',
        'Vigilante',
        'Adestrador',
        [8, 8, 6],
        20,
        12,
        { acro: 6, anim: 6, atle: 6, furt: 6, luta: 6, med: 6, perc: 8, pont: 10, sobr: 8, vig: 6 },
        ['pro3', 'esq', 'lob'],
        '',
        {
          ...B(ROWAN, 646, ROWAN_T, 432),
          it: [
            Q('Arco curto de teixo', 2, 'arma à distância, dano RA+1'),
            Q(
              'Lança de javali',
              2,
              'arma corpo a corpo, dano RA+2, um passo a mais no primeiro ataque da cena',
            ),
          ],
          resumo: 'Dizem que ele enxerga pelos olhos do bicho.',
          hist: 'Filho do meio de uma família grande de camponeses, sobrou para ele ser aprendiz do tio, o caçador *Fergus Mac Colum*.\nUm dia encontrou no mato um *lobo castanho ferido*. Em vez de terminar o serviço, cuidou dele. O lobo ficou, e ganhou o nome de *Espectro*.\nNa aldeia, cochicham sobre os dois. Rowan não liga: prefere a companhia dos bichos.',
          rel: REL(`Cavan|0|Dá bons conselhos.
Cormac|1|Sabe de onde ele veio. Não é ameaça.
Malik|0|Tem medo de lobo por causa de uma história.
Muirenn|2|Leva caça para ela. Os dois vivem do lado de fora.
Rhiona|1|Leva minério do brejo para a forja.
Sira|0|Só viu uma vez.
Sorcha|0|Deixa rastro demais.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Muirenn da Lua Pálida',
        'Executor',
        'Herborista',
        [8, 8, 8],
        15,
        17,
        {
          apt: 8,
          atle: 6,
          disc: 6,
          pesq: 6,
          inti: 6,
          intu: 6,
          med: 8,
          ocul: 8,
          pont: 6,
          sobr: 8,
          vig: 6,
        },
        ['imp3', 'arh'],
        '',
        {
          ...B(MUIRENN, 523, MUIRENN_T, 351),
          img: { ...B(MUIRENN, 523, MUIRENN_T, 351).img, x: -34 },
          apt: 'Folclore',
          it: [Q('Faca ritual', 1, 'arma corpo a corpo, dano RA+0'), Q('Maleta de medicina', 1)],
          resumo: 'Apareceu num cesto, com uma lua na testa.',
          hist: 'Numa manhã de outono, alguém deixou um *cesto com um bebê* perto da aldeia. A marca branca e redonda na testa bastou: disseram que era coisa das *fadas*.\nQuem ficou com ela foi *Marróg Niamh*, a velha curandeira que todos chamavam de bruxa, e só procuravam de noite.\nMarróg morreu. Muirenn assumiu o lugar dela e protege a aldeia inteira, inclusive quem não merece.',
          rel: REL(`Cavan|0|Um homem de outra fé, em terra que não é dele.
Cormac|0|Mais um de fora.
Malik|0|Tolo. Perigoso, não.
Rhiona|0|Não gosta de tanto ferro virando arma.
Rowan|2|O único amigo. Aparece com caça e sem perguntas.
Sira|0|Já sarou faz tempo, e as duas sabem disso.
Sorcha|0|Duvida que ela a defendesse.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Malik Ibn Qamar',
        'Executor',
        'Explorador',
        [6, 6, 10],
        15,
        19,
        { apt: 8, atle: 6, disc: 6, pesq: 6, perc: 10, pers: 6, pont: 8, sobr: 6 },
        ['imp3', 'imf'],
        '',
        {
          ...B(MALIK, 663, MALIK_T, 532),
          vis: { ...VIS0, l: 7 as const, sem: true },
          imp: 1,
          apt: 'Erudição',
          it: [
            Q('Arco composto de Al-Andalus', 2, 'arma à distância, dano RA+1, perfuração'),
            Q('Diário de viagem', 1, 'Anote o que descobriu. Ajuda a recapitular'),
          ],
          resumo: 'Anota tudo, para não esquecer de voltar.',
          hist: 'Nasceu no *Emirado de Al-Andalus*, criado com os versos dos grandes poetas. Um dia, ler sobre o mundo deixou de bastar.\nPartiu atrás de conhecimento. Cruzou a *Península Ibérica*, depois o canal, e foi parar em *Ballynyr*, onde faz frio e ninguém conhece laranja.\nPergunta sobre tudo e escreve tudo no *diário*: palavras, receitas, bichos e lendas.',
          rel: REL(`Cavan|1|Letra linda. Queria aprender.
Cormac|1|Vocabulário fino demais para um andarilho.
Muirenn|1|Guarda um saber que não está em livro nenhum.
Rhiona|0|Escuta uma história até o fim.
Rowan|0|O lobo lembra uma superstição antiga. Melhor manter distância.
Sira|1|Tem curiosidade sobre o caminho que ela fez.
Sorcha|0|Sente o olhar dela nas costas.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Sira Cissé',
        'Vigilante',
        'Viking',
        [8, 6, 8],
        20,
        12,
        { acro: 6, apt: 6, atle: 6, crime: 8, furt: 10, luta: 8, perc: 6, vig: 6 },
        ['pro3', 'ant', 'sor'],
        '',
        {
          ...B(SIRA, 567, SIRA_T, 587),
          apt: 'Erudição',
          it: [
            Q('Machado de batalha nórdico', 2, 'arma corpo a corpo, dano RA+3, corte', I_MACHADO),
          ],
          resumo: 'Está bem melhor do que finge.',
          hist: 'Filha de mercadores do *reino de Wagadu*, cruzou o deserto em caravanas até o Mediterrâneo, e se apaixonou pelo *mar*.\nTrabalhou em navio mercante. Numa taverna, enfrentou sozinha um bando de *vikings*, e eles gostaram tanto que a levaram na tripulação.\nUma tempestade partiu o barco. Foi achada na costa e tratada por *Muirenn*. Em *Ballynyr*, esconde o passado e finge que ainda está fraca.',
          rel: REL(`Cavan|1|A influência dele pode devolver ela ao mar.
Cormac|1|Ele também esconde alguma coisa.
Malik|0|Perguntas que ninguém precisava fazer.
Muirenn|1|Está viva por causa dela.
Rhiona|1|Outra pessoa que a aldeia escuta. Pode ser útil.
Rowan|0|Só viu uma vez.
Sorcha|1|Reconhece força quando vê.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Cormac Coluim',
        'Executor',
        'Aristocrata',
        [8, 8, 6],
        17,
        15,
        { apt: 6, atle: 6, disc: 8, pesq: 6, luta: 8, perc: 6, pers: 6, sobr: 8, vig: 8 },
        ['imp3', 'her', 'pla'],
        '',
        {
          ...B(CORMAC, 520, CORMAC_T, 391),
          apt: 'Guerra',
          px: [X('Aptidão (Erudição)', 6), X('Aptidão (Nobreza)', 6)],
          pc: 10,
          pa: 2,
          it: [
            Q(
              'Espada forjada em castelo',
              1,
              'arma corpo a corpo, dano RA+3, crítico com dois valores iguais de 5 ou mais',
              I_ESPADA,
            ),
            {
              ...Q(
                'Adaga',
                1,
                'arma corpo a corpo, dano RA+1, perfuração. Pequena: +d6 para esconder',
                I_ADAGA,
              ),
              d: DESC['Adaga de Cormac'],
            },
            Q('Cota de malha', 0, '2 de armadura, Furtividade desce 1 passo'),
          ],
          resumo: 'Herdeiro de uma casa que ele não quis.',
          hist: 'Único herdeiro dos *Coluim*, casa nobre de Strathclyde. Teve mestres de esgrima, de etiqueta, de línguas e de política, e nenhuma escolha.\nNa *noite da consagração*, raspou o selo da família da espada, pegou um barco e sumiu.\nEm *Ballynyr*, diz que é um andarilho. As mãos, o sotaque e a espada dizem outra coisa.',
          rel: REL(`Cavan|2|A única conversa à altura que ele achou ali.
Malik|1|Gosta das histórias dele.
Muirenn|0|Tem medo do que ela pode ver.
Rhiona|1|A líder que ele nunca conseguiu ser.
Rowan|0|Inveja um pouco aquela liberdade.
Sira|0|Prefere evitar.
Sorcha|1|Confia num soldado mais do que num lorde.`),
        },
      ),
      G(
        'vigilia',
        3,
        'Rhiona Mac Tuirenn',
        'Analista',
        'Ferreira',
        [10, 6, 6],
        22,
        12,
        { atle: 8, disc: 6, luta: 10, perc: 6, pers: 6, vig: 8 },
        ['ana3', 'lei', 'seg'],
        '',
        {
          ...B(RHIONA, 594, RHIONA_T, 402),
          oc: ['ofic'],
          px: [X('Ofício (Metalurgia)', 8)],
          it: [Q('Martelo de forja', 2, 'arma corpo a corpo, dano RA+3'), Q('Tenaz', 1)],
          resumo: 'Se é de ferro em Ballynyr, passou pela mão dela.',
          hist: 'Filha do ferreiro. Quando o pai adoeceu, ela *assumiu a forja*, e o trabalho ficou melhor.\nTira ferro do minério do brejo e faz de tudo, da panela à ponta de lança. Metade dos homens da região já pediu a mão dela. Nenhum levou.\nFoi ela quem ajudou o *irmão Cavan* a ser aceito na aldeia.',
          rel: REL(`Cavan|2|Passam horas falando de contas, e ela gosta.
Cormac|1|De qual forja saiu aquela espada?
Malik|1|Histórias boas, do lado do fogo.
Muirenn|0|Já cuidou de gente doente dali.
Rowan|1|Traz o minério do brejo.
Sira|0|Espera a hora certa de perguntar.
Sorcha|1|Dorme melhor sabendo quem vigia a estrada.`),
        },
      ),
    ],
  },
];
export const OFI = OFI0.map((g) => ({ ...g, l: g.l.map((s) => ({ ...s, ori: s.nome })) }));
