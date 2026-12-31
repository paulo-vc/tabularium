/* Gerador de NPC: tabelas, sorteio e a ficha dele. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { K } from './prontos';
import { uid, type C } from './tipos';
export type Era = 'm' | 'v' | 'j';
export interface Npc {
  id: string;
  era: Era;
  g: 'm' | 'f';
  n: string;
  o: string;
  j: string;
  q: string;
  s: string;
  f: string;
  h: string;
  /** força: 0 comum, 1 preparado, 2 perigoso */ p: number;
}
export const ERAS: [Era, string][] = [
  ['m', 'Moderno'],
  ['v', 'Medieval'],
  ['j', 'Japão, anos 60'],
];
const l = (x: string) =>
  x
    .trim()
    .split('|')
    .map((q) => q.trim());
const NOM: Record<Era, [string[], string[], string[]]> = {
  m: [
    l(
      'Adauto|Breno|Celso|Davi|Edmilson|Geraldo|Ivan|Jonas|Kléber|Leandro|Murilo|Nelson|Otávio|Raimundo|Sidnei|Tadeu|Valter|Wagner',
    ),
    l(
      'Alzira|Bianca|Célia|Dalva|Edna|Fabiana|Gisele|Ivone|Jussara|Lurdes|Marlene|Neide|Olívia|Priscila|Rosana|Sueli|Tânia|Vanda',
    ),
    l(
      'Abreu|Barreto|Camargo|Dutra|Farias|Guedes|Lacerda|Machado|Nogueira|Peixoto|Queiroz|Rangel|Siqueira|Teixeira|Vilela|Xavier',
    ),
  ],
  v: [
    l('Aedan|Brogan|Cael|Donal|Eoghan|Fergus|Garvan|Lorcan|Niall|Oran|Ronan|Tadhg'),
    l('Aine|Brenna|Ciara|Deirdre|Etain|Fiadh|Grania|Maeve|Niamh|Orla|Rhona|Sorcha'),
    l(
      'do Moinho|da Ponte Velha|Mão Torta|de Pedra Alta|do Charco|Três Dedos|da Neve|Sem Terra|do Carvalho|Barba Rala|da Colina|do Vau',
    ),
  ],
  j: [
    l('Akira|Goro|Hideo|Isamu|Kenji|Makoto|Noboru|Osamu|Saburo|Shigeru|Takeshi|Yoshio'),
    l('Chiyo|Fumiko|Haruko|Hisako|Kazuko|Kiyoko|Michiko|Nobuko|Sachiko|Setsuko|Toshiko|Yoshiko'),
    l('Arai|Endo|Hoshino|Ikeda|Kuroda|Matsui|Nishida|Okabe|Sakai|Tachibana|Uchida|Yamane'),
  ],
};
/** ofício no masculino, no feminino e as perícias em que é bom. */
const OFI: Record<Era, [string, string, string][]> = {
  m: [
    ['Porteiro da noite', 'Porteira da noite', 'perc intu'],
    ['Enfermeiro', 'Enfermeira', 'med disc'],
    ['Motorista de aplicativo', 'Motorista de aplicativo', 'maq perc'],
    ['Delegado cansado', 'Delegada cansada', 'inti pont pesq'],
    ['Dono de bar', 'Dona de bar', 'pers intu'],
    ['Professor de história', 'Professora de história', 'ocul pesq'],
    ['Técnico de informática', 'Técnica de informática', 'tec maq'],
    ['Coveiro', 'Coveira', 'vig ocul'],
    ['Repórter de bairro', 'Repórter de bairro', 'enga pesq'],
    ['Segurança de loja', 'Segurança de loja', 'luta vig'],
    ['Pastor sem igreja', 'Pastora sem igreja', 'pers ocul'],
    ['Eletricista', 'Eletricista', 'ofic maq'],
    ['Vendedor de antiguidades', 'Vendedora de antiguidades', 'enga ocul'],
    ['Estudante de medicina', 'Estudante de medicina', 'med pesq'],
  ],
  v: [
    ['Ferreiro', 'Ferreira', 'ofic luta'],
    ['Pastor de ovelhas', 'Pastora de ovelhas', 'anim sobr'],
    ['Taberneiro', 'Taberneira', 'pers intu'],
    ['Guarda do portão', 'Guarda do portão', 'luta perc'],
    ['Curandeiro', 'Curandeira', 'med sobr'],
    ['Coveiro', 'Coveira', 'vig ocul'],
    ['Caçador', 'Caçadora', 'pont furt sobr'],
    ['Mercador de passagem', 'Mercadora de passagem', 'enga pers'],
    ['Moleiro', 'Moleira', 'ofic atle'],
    ['Barqueiro', 'Barqueira', 'atle perc'],
    ['Contador de histórias', 'Contadora de histórias', 'enga ocul'],
    ['Soldado que desertou', 'Soldada que desertou', 'luta furt'],
  ],
  j: [
    ['Dono da pensão', 'Dona da pensão', 'intu pers'],
    ['Policial do vilarejo', 'Policial do vilarejo', 'perc inti'],
    ['Pescador', 'Pescadora', 'atle sobr'],
    ['Zelador do santuário', 'Zeladora do santuário', 'ocul disc'],
    ['Médico recém-chegado', 'Médica recém-chegada', 'med pesq'],
    ['Motorista do ônibus', 'Motorista do ônibus', 'maq perc'],
    ['Professor da escola', 'Professora da escola', 'pesq pers'],
    ['Vendedor de rádios', 'Vendedora de rádios', 'tec enga'],
    ['Carpinteiro', 'Carpinteira', 'ofic vig'],
    ['Funcionário dos correios', 'Funcionária dos correios', 'perc intu'],
    ['Cobrador de dívidas', 'Cobradora de dívidas', 'inti luta'],
    ['Cozinheiro de lámen', 'Cozinheira de lámen', 'pers ofic'],
  ],
};
const JEI = l(
  `Nunca termina a frase|Fala olhando para a porta|Ri na hora errada|Repete a última palavra que ouviu|Oferece comida a cada cinco minutos|Anota tudo em um caderninho|Chama todo mundo de “filho”|Não encosta em maçaneta|Coça sempre o mesmo ponto do braço|Fala baixo demais, e se irrita se pedem para repetir|Conta dinheiro enquanto conversa|Responde pergunta com pergunta|Cumprimenta alguém que não está ali|Arruma tudo o que está torto|Só fala bem de quem já morreu|Boceja quando mente|Está sempre com frio|Pergunta a hora e não escuta a resposta`,
);
const QUE = l(
  `Que alguém ache a pessoa que sumiu|Ir embora hoje, sem ninguém notar|Que o grupo leve um pacote e não abra|Saber quanto o grupo já descobriu|Vender uma informação antes que ela perca o valor|Companhia até amanhecer|Que não chamem a polícia|Recuperar um objeto que era da mãe|Proteger alguém que não merece|Que parem de fazer barulho à noite|Uma desculpa para não voltar para casa|Que alguém diga que não foi culpa dele|Provar que não está ficando louco|Trocar de lugar com qualquer um do grupo|Terminar o que a família começou|Ser lembrado por alguém`,
);
const SEG = l(
  `Viu tudo da janela e não contou para ninguém|Foi quem abriu a porta naquela noite|Já morreu uma vez, por quatro minutos|Recebe dinheiro todo mês, e não sabe de quem|O documento é de outra pessoa|Guarda uma coisa viva no quintal|Fez um pedido, e ele foi atendido|Não envelheceu desde a foto da parede|Escreve carta para quem já morreu, e recebe resposta|Trabalha para quem o grupo está procurando|Enterrou alguém no lugar errado|Sonha com o grupo há uma semana|Apagou a gravação|Está doente e só tem mais um mês|Sabe o nome verdadeiro da criatura|Tem a mesma marca que a vítima`,
);
const FRA = l(
  `“Eu já falei com vocês ontem.”|“Não é barulho de cano. Cano para.”|“Se perguntarem, eu estava dormindo.”|“Pode entrar. Só não olha a parede.”|“Ele era tão educado.”|“Vocês também sentiram o cheiro, né?”|“Tem dois de vocês que eu não estou conseguindo contar.”|“Eu tranco por fora. É mais seguro.”|“Quem mandou vocês sabia que eu ia estar aqui.”|“Não fala o nome. Fala *aquilo*.”|“Já paguei. Eu paguei tudo.”|“Isso aí não estava na foto.”|“Vocês vão descer? Então me dá um abraço.”|“Eu conto. Mas vocês saem primeiro.”|“A última pessoa que perguntou isso morava aqui.”|“Está cedo para ele aparecer.”`,
);
const de = <T>(q: T[], fora?: T): T => {
  const z = q.filter((x) => x !== fora);
  return z[Math.floor(Math.random() * z.length)];
};
export const CAM: [keyof Npc & ('n' | 'o' | 'j' | 'q' | 's' | 'f'), string][] = [
  ['n', 'Nome'],
  ['o', 'O que faz'],
  ['j', 'Jeito'],
  ['q', 'O que quer'],
  ['s', 'Segredo'],
  ['f', 'Uma fala'],
];
const TAB = { j: JEI, q: QUE, s: SEG, f: FRA };
const nome = (e: Era, g: 'm' | 'f') => {
  const [m, f, s] = NOM[e],
    p = de(g === 'm' ? m : f),
    z = de(s);
  return e === 'j' ? `${z} ${p}` : `${p} ${z}`;
};
const oficio = (e: Era, g: 'm' | 'f', fora = '') => {
  const q = OFI[e].filter((x) => x[0] !== fora && x[1] !== fora),
    z = q[Math.floor(Math.random() * q.length)];
  return { o: z[g === 'm' ? 0 : 1], h: z[2] };
};
export const sorteia = (era: Era): Npc => {
  const g = Math.random() < 0.5 ? 'm' : 'f';
  return {
    id: uid(),
    era,
    g,
    n: nome(era, g),
    ...oficio(era, g),
    j: de(JEI),
    q: de(QUE),
    s: de(SEG),
    f: de(FRA),
    p: 0,
  };
};
/** Troca um campo só. */
export const troca1 = (n: Npc, k: (typeof CAM)[0][0]): Npc =>
  k === 'n'
    ? { ...n, n: nome(n.era, n.g) }
    : k === 'o'
      ? { ...n, ...oficio(n.era, n.g, n.o) }
      : { ...n, [k]: de(TAB[k], n[k]) };
export const FORC: [string, string][] = [
  ['Comum', 'PV 10. Foge antes de brigar'],
  ['Preparado', 'PV 18. Sabe se virar'],
  ['Perigoso', 'PV 30. Aguenta uma luta'],
];
/** O NPC vira ficha, pelo caminho das criaturas. */
export function fichaN(n: Npc): C {
  const p = n.p,
    ks = n.h.split(' ').filter(Boolean),
    b = [6, 8, 10][p],
    lon = ks.includes('pont'),
    per: Record<string, number> = { perc: 6, vig: [4, 6, 8][p], luta: [4, 6, 8][p] };
  ks.forEach((k, i) => {
    per[k] = i ? Math.max(6, b - (p ? 2 : 0)) : [8, 8, 10][p];
  });
  const at = p === 2 ? [8, 8, 8] : p === 1 ? [8, 6, 6] : [6, 6, 6];
  return K({
    nome: n.n || 'Sem nome',
    cat: 'Humano',
    ele: 'Realidade',
    modo: n.era === 'v' ? 'vigilia' : undefined,
    r: n.g === 'f' ? 'longo' : 'curto',
    resumo: n.f.replace(/[“”*]/g, ''),
    desc: `${n.o}. ${n.j}.`,
    at,
    per,
    pv: [10, 18, 30][p],
    pd: [8, 14, 20][p],
    est: [
      p === 2
        ? 'Luta até perder metade do PV, e aí *negocia*.'
        : p === 1
          ? 'Se defende, e *foge* na primeira chance.'
          : 'Se esconde, grita ou *foge*. Só ataca se não houver saída.',
    ],
    ac: [
      lon
        ? ['Tiro', 'pont', `Dano *RA+${[1, 2, 4][p]}*.`, 'd']
        : [p ? 'Golpe' : 'O que tiver na mão', 'luta', `Dano *RA+${[0, 2, 3][p]}*.`, 'c'],
    ],
    hab: [['O que quer', `${n.q}.`]],
    en: `${n.s}.`,
    enn: 'Segredo',
    hist: `*Jeito.* ${n.j}.\n*O que quer.* ${n.q}.`,
    sec: ['Uma fala', n.f],
  });
}
/* ---------- guardados ---------- */
const KY = 'op2:npcs',
  tx = (v: unknown, m: number) => (typeof v === 'string' ? v.slice(0, m) : '');
const ler = (v: unknown): Npc | null => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return o.n || o.o
    ? {
        id: tx(o.id, 20) || uid(),
        era: (['m', 'v', 'j'] as const).find((e) => e === o.era) ?? 'm',
        g: o.g === 'f' ? 'f' : 'm',
        n: tx(o.n, 60),
        o: tx(o.o, 80),
        j: tx(o.j, 300),
        q: tx(o.q, 300),
        s: tx(o.s, 300),
        f: tx(o.f, 300),
        h: tx(o.h, 40).replace(/[^a-z ]/g, ''),
        p: o.p === 1 ? 1 : o.p === 2 ? 2 : 0,
      }
    : null;
};
let v: Npc[] = (() => {
  try {
    const q = JSON.parse(loja.getItem(KY) ?? '[]');
    return Array.isArray(q)
      ? q
          .slice(0, 200)
          .map(ler)
          .filter((x): x is Npc => !!x)
      : [];
  } catch {
    return [];
  }
})();
const ou = new Set<() => void>(),
  poe = (q: Npc[]) => {
    v = q;
    let ok = true;
    try {
      loja.setItem(KY, JSON.stringify(q));
    } catch {
      ok = false;
    }
    ou.forEach((g) => g());
    return ok;
  };
export const useNpcs = () =>
  useSyncExternalStore(
    (g) => {
      ou.add(g);
      return () => {
        ou.delete(g);
      };
    },
    () => v,
  );
export const gravaN = (n: Npc) =>
  poe(v.some((q) => q.id === n.id) ? v.map((q) => (q.id === n.id ? n : q)) : [n, ...v]);
export const tiraN = (id: string) => poe(v.filter((q) => q.id !== id));
