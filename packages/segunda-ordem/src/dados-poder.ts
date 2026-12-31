/* Poderes gerais e de especialização. O playtest diz em qual nível eles chegam, mas não traz a lista. Estes são exemplos feitos para esta ficha. */
import type { Dd, Hb } from './base';
import type { F } from './tipos';
const P = (n: string, x: string, o: Partial<Hb> = {}): Hb => ({
  k: 'p_' + n,
  n,
  x,
  de: 'Poder geral, exemplo',
  g: 'Poderes',
  ...o,
});
export const PODER: Hb[] = [
  P('Duro na Queda', 'Você soma +[4] em *testes de lesão*.', {
    t: 'Passiva',
    uso: { d: 4 as Dd, ps: ['vig'] },
  }),
  P('Mente Fechada', 'Você soma +[4] em *testes de trauma*.', {
    t: 'Passiva',
    uso: { d: 4 as Dd, ps: ['disc'] },
  }),
  P('Pernas Boas', '*Uma vez por cena*, você se move sem gastar ação.', { t: 'Ação livre' }),
  P('Sorte de Principiante', '*Uma vez por cena*, role *um dado* de novo e fique com o melhor.', {
    t: 'Ação livre',
    uso: { re: true },
  }),
  P(
    'Memória de Elefante',
    '*Uma vez por missão*, pergunte ao mestre algo que a sua personagem *já viu ou ouviu*. Ele responde tudo.',
    { t: 'Ação livre' },
  ),
  P(
    'Mala Pronta',
    '*Uma vez por missão*, tire da mochila um item de *preço I ou II* que você não tinha anotado.',
    { t: 'Ação livre' },
  ),
  P('Golpe Pesado', 'Quando *acerta de perto*, gaste *2 PD* para causar *+2* de dano.', {
    uso: { pd: 2, ps: ['luta'] },
  }),
  P(
    'Mira Paciente',
    'Se não se mexeu nesta rodada, gaste *2 PD* para somar +[6] em um teste de *Pontaria*.',
    { uso: { pd: 2, d: 6 as Dd, ps: ['pont'] } },
  ),
  P(
    'Conversa Mole',
    '*Uma vez por cena*, quando falha em *Persuasão ou Enganação*, a pessoa só desconfia. Nada piora.',
    { t: 'Passiva' },
  ),
  P(
    'Fôlego Curto, Cabeça Fria',
    'Com *metade dos PD ou menos*, você não perde PD por *ver* algo estranho.',
    { t: 'Passiva' },
  ),
  P(
    'Segunda Profissão',
    'Escolha *duas perícias* em d4. As duas viram [6]. Suba na aba Perícias.',
    { t: 'Passiva' },
  ),
  P('Não Desisto', 'Quando *falha* com a barra de ímpeto cheia, recupere *2 PD*.', {
    t: 'Passiva',
  }),
  P(
    'No Embalo',
    'Quando *derruba* um inimigo, mova-se de graça e encha *um espaço* da barra de ímpeto.',
    { t: 'Ação livre' },
  ),
  P(
    'Pé na Porta',
    'Gaste *dois espaços* da barra de ímpeto para abrir porta, grade ou caixa *sem teste*. Todo mundo escuta.',
    { t: 'Ação' },
  ),
  P(
    'Caderno de Campo',
    'No fim da cena, *um* dos seus marcadores não some. Ele fica para a próxima.',
    { t: 'Passiva' },
  ),
  P(
    'Escuta o Que Eu Digo',
    'Gaste *um marcador* seu para um aliado que ouve você somar +[4] no próximo teste.',
    { t: 'Ação livre' },
  ),
  P('Um Olho Aberto', 'Você nunca é pego de *surpresa*, nem dormindo.', { t: 'Passiva' }),
  P(
    'Eu Avisei',
    'Quando a sua Prontidão faz alguém *passar* em um teste, a pessoa recupera *1 PD*.',
    { t: 'Passiva' },
  ),
  P(
    'Mão no Ombro',
    '*Uma vez por cena*, gaste *1 PD* e toque em alguém: a pessoa recupera [4] *PD*.',
    { t: 'Ação livre' },
  ),
  P(
    'Saída de Emergência',
    'Ao entrar em um lugar, pergunte ao mestre por onde dá para *fugir*. Correr por ali sobe *um passo*.',
    { t: 'Passiva' },
  ),
];
/** Cada especialização dá uma habilidade no nível 4, outra no 7 e a última no 10. */
export const ESPC: { n: string; x: string; l: Hb[] }[] = (
  [
    [
      'Linha de Frente',
      'Fica entre o perigo e os outros',
      [
        [
          'Presença',
          '*Uma vez por rodada*, um inimigo perto de você tem *um passo a menos* para atacar outra pessoa.',
          { t: 'Passiva' },
        ],
        [
          'Não Passa',
          'Quando alguém tenta passar por você, gaste *3 PD* e ataque na hora.',
          { t: 'Reação', uso: { pd: 3 } },
        ],
        [
          'Último de Pé',
          '*Uma vez por missão*, ao chegar a 0 PV, fique com *1 PV* e continue de pé.',
          { t: 'Reação' },
        ],
      ],
    ],
    [
      'Faro',
      'Acha o que os outros não viram',
      [
        [
          'Olho Treinado',
          'Ao investigar, gaste *2 PD* para saber *qual perícia* revela mais no lugar.',
          { t: 'Ação livre', uso: { pd: 2 } },
        ],
        [
          'Ligar os Pontos',
          '*Uma vez por cena*, junte duas pistas. O mestre diz se elas *têm relação*, e qual.',
          { t: 'Ação' },
        ],
        [
          'Caso Encerrado',
          '*Uma vez por missão*, diga a sua teoria em voz alta. O mestre diz *a parte certa* e *a parte errada*.',
          { t: 'Ação' },
        ],
      ],
    ],
    [
      'Ritualista',
      'Mexe com o Outro Lado e paga por isso',
      [
        ['Mão Firme', 'Seus rituais ficam *1 PD mais baratos*, com mínimo de 1.', { t: 'Passiva' }],
        ['Troca Justa', 'Pode pagar *PV no lugar de PD* em rituais, um por um.', { t: 'Passiva' }],
        [
          'Voz Dupla',
          '*Uma vez por missão*, um ritual seu custa *metade dos PD*.',
          { t: 'Ação livre' },
        ],
      ],
    ],
    [
      'Socorrista',
      'Ninguém morre no turno dele',
      [
        [
          'Mãos Limpas',
          'Tratar alguém com 0 PV é *ação livre* para você, uma vez por rodada.',
          { t: 'Ação livre' },
        ],
        [
          'Respira Comigo',
          'Gaste *uma ação e 3 PD* para tirar *uma condição* de alguém perto.',
          { t: 'Ação', uso: { pd: 3 } },
        ],
        [
          'Hoje Não',
          '*Uma vez por missão*, alguém que ia *morrer nesta rodada* fica com *1 PV* e ganha uma lesão.',
          { t: 'Ação' },
        ],
      ],
    ],
    [
      'Sombra',
      'Entra, faz e some',
      [
        [
          'Passo Leve',
          'Gaste *2 PD* para somar +[6] em *Furtividade ou Crime*.',
          { uso: { pd: 2, d: 6 as Dd, ps: ['furt', 'crime'] } },
        ],
        ['De Costas', 'Contra quem não viu você, o ataque causa *+2* de dano.', { t: 'Passiva' }],
        [
          'Nunca Estive Aqui',
          '*Uma vez por cena*, gaste *uma ação e 3 PD* para se esconder mesmo com gente olhando.',
          { t: 'Ação', uso: { pd: 3 } },
        ],
      ],
    ],
  ] as [string, string, [string, string, Partial<Hb>][]][]
).map(([n, x, l]) => ({
  n,
  x,
  l: l.map(([a, b, o], i) => ({
    k: 'e_' + a,
    n: a,
    x: b,
    de: `${n}, nível ${[4, 7, 10][i]}, exemplo`,
    g: 'Poderes',
    ...o,
  })),
}));
export const TODOSP: Hb[] = [...PODER, ...ESPC.flatMap((q) => q.l)];
/** A especialização que a ficha já segue. */
export const espDe = (f: F) => ESPC.find((q) => q.l.some((h) => f.hab.some((z) => z.n === h.n)));
