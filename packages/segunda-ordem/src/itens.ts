/* O banco de itens. Preços, espaços e tipos seguem as regras do playtest. A lista e os números das armas são desta ficha. */
import { loja } from './loja';
import { uid, type F, type It } from './tipos';
/** Quantos itens de cada preço (1 a 6) a categoria de riqueza dá por missão. */
export const RIQ: [string, string, number[]][] = [
  ['Pé-rapado', 'Comida e roupa simples, e só. Anda a pé.', [2, 0, 0, 0, 0, 0]],
  ['Humilde', 'Pouco dinheiro. Com esforço, compra algo especial.', [4, 2, 0, 0, 0, 0]],
  ['Classe média', 'Renda estável, sem sufoco.', [6, 3, 1, 0, 0, 0]],
  ['Confortável', 'Carreira firme e veículo próprio.', [8, 3, 2, 1, 0, 0]],
  ['Abastado', 'Patrimônio e dinheiro guardado.', [10, 3, 3, 2, 1, 0]],
  ['Rico', 'Tem o que quer.', [99, 3, 3, 3, 2, 1]],
  ['Magnata', 'Já não quer mais nada.', [99, 3, 3, 3, 3, 2]],
];
export const PRE = [
    'Sem preço',
    'I, acessível',
    'II, elevado',
    'III, luxo',
    'IV, prestígio',
    'V, ultraexclusivo',
    'VI, inestimável',
  ],
  ROM = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI'];
export type Cat =
  | 'Corpo a corpo'
  | 'À distância'
  | 'Munição'
  | 'Proteção'
  | 'Cura'
  | 'Geral'
  | 'Investigação'
  | 'Paranormal'
  | 'Serviço';
export const CATS: Cat[] = [
  'Corpo a corpo',
  'À distância',
  'Munição',
  'Proteção',
  'Cura',
  'Geral',
  'Investigação',
  'Paranormal',
  'Serviço',
];
/** n nome, c categoria, p preço, e espaços, x o que faz, ar armadura, m moderno, v medieval, $ preço em moedas. */
export interface Ib {
  n: string;
  c: Cat;
  p: number;
  e: number;
  x: string;
  ar?: number;
  m: boolean;
  v: boolean;
  $: number;
  d?: string;
}
const L = (c: Cat, t: string, m: boolean, v: boolean): Ib[] =>
  t
    .trim()
    .split('\n')
    .map((q) => {
      const [n, p, e, $, x, ar] = q.split('|').map((z) => z.trim());
      return {
        n,
        c,
        p: Number(p),
        e: Number(e),
        $: Number($),
        x: x ?? '',
        m,
        v,
        ...(ar ? { ar: Number(ar) } : {}),
      };
    });
export const ITENS: Ib[] = [
  ...L(
    'Corpo a corpo',
    `Faca|1|1|3|arma corpo a corpo, dano RA+1, corte. Pequena: +d6 para esconder
Bastão|1|1|1|arma corpo a corpo, dano RA+1, impacto
Machadinha|1|1|4|arma corpo a corpo, dano RA+2, corte. Dá para arremessar
Lança|2|2|6|arma corpo a corpo, dano RA+3, perfuração. Alongada: um passo a mais no primeiro ataque
Espada|2|1|15|arma corpo a corpo, histórica, dano RA+3, corte`,
    true,
    true,
  ),
  ...L(
    'Corpo a corpo',
    `Soco inglês|1|1|0|arma corpo a corpo, dano RA+1, impacto. Pequena: +d6 para esconder
Pé de cabra|1|2|0|arma corpo a corpo, dano RA+2, impacto. Um passo a mais para arrombar
Canivete|1|1|0|arma corpo a corpo, dano RA+0, corte. Cabe em qualquer bolso
Facão|1|1|0|arma corpo a corpo, dano RA+2, corte
Taco com pregos|1|2|0|arma corpo a corpo, dano RA+3, perfuração. Desbalanceada: um passo a menos no ataque
Machado de bombeiro|2|2|0|arma corpo a corpo, tática, dano RA+4, corte
Motosserra|2|2|0|arma corpo a corpo, tática, dano RA+5, corte. Desbalanceada, e todo mundo ouve
Bastão retrátil|2|1|0|arma corpo a corpo, tática, dano RA+2, impacto. Pequena: +d6 para esconder
Katana|3|1|0|arma corpo a corpo, histórica, dano RA+4, corte. Certeira: crítico com dois valores iguais de 5 ou mais`,
    true,
    false,
  ),
  ...L(
    'Corpo a corpo',
    `Adaga|1|1|2|arma corpo a corpo, dano RA+1, perfuração. Pequena: +d6 para esconder
Porrete|1|1|1|arma corpo a corpo, dano RA+1, impacto
Foice|1|2|3|arma corpo a corpo, dano RA+2, corte
Martelo de guerra|2|2|14|arma corpo a corpo, histórica, dano RA+4, impacto
Machado de batalha|2|2|12|arma corpo a corpo, histórica, dano RA+4, corte
Espada longa|3|2|30|arma corpo a corpo, histórica, dano RA+4, corte. Certeira: crítico com dois valores iguais de 5 ou mais
Mangual|2|1|13|arma corpo a corpo, histórica, dano RA+3, impacto. Um passo a mais para desarmar`,
    false,
    true,
  ),
  ...L(
    'À distância',
    `Arco|2|2|10|arma à distância, histórica, dano RA+3, perfuração. Usa flechas
Besta|2|2|18|arma à distância, histórica, dano RA+4, perfuração. Recarregar gasta uma ação
Funda|1|1|1|arma à distância, dano RA+1, impacto. Pedra tem em todo lugar`,
    true,
    true,
  ),
  ...L(
    'À distância',
    `Revólver|2|1|0|arma de fogo, dano RA+3, perfuração. Seis tiros
Pistola|2|1|0|arma de fogo, dano RA+3, perfuração. Dez tiros
Pistola compacta|2|1|0|arma de fogo, dano RA+2, perfuração. Pequena: +d6 para esconder
Espingarda|3|2|0|arma de fogo, tática, dano RA+5, impacto. Dois tiros, só de perto
Rifle de caça|3|2|0|arma de fogo, tática, dano RA+5, perfuração. Ignora 5 da redução de dano
Fuzil de assalto|4|2|0|arma de fogo, tática, dano RA+4, perfuração. Rajada: gasta 10 munições
Submetralhadora|3|1|0|arma de fogo, tática, dano RA+3, perfuração. Rajada: gasta 10 munições
Sinalizador|1|1|0|arma de fogo, dano RA+1, fogo. Ilumina o lugar todo por uma cena
Spray de pimenta|1|0.5|0|arma à distância, sem dano. Deixa cego por 1 rodada quem falhar em Vigor (DT 7)
Taser|2|1|0|arma à distância, dano RB, elétrico. Atordoa quem falhar em Vigor (DT 7)`,
    true,
    false,
  ),
  ...L(
    'Munição',
    `Flechas|1|0.5|2|10 tiros de arco
Virotes|1|0.5|3|10 tiros de besta`,
    true,
    true,
  ),
  ...L(
    'Munição',
    `Balas curtas|1|0.5|0|10 tiros de revólver ou pistola
Balas longas|2|0.5|0|10 tiros de rifle ou fuzil
Cartuchos|1|0.5|0|10 tiros de espingarda`,
    true,
    false,
  ),
  ...L(
    'Proteção',
    `Jaqueta de couro|1|1|0|1 de armadura|1
Colete leve|2|1|0|2 de armadura, dá para usar por baixo da roupa|2
Colete tático|3|2|0|3 de armadura, tático|3
Capacete|1|1|0|1 de armadura|1
Luvas anticorte|2|1|0|1 de armadura, só contra corte|1
Escudo policial|3|2|0|2 de armadura, ocupa uma mão|2
Máscara de gás|2|1|0|Imune a gás e fumaça
Óculos escuros|1|0.5|0|Um passo a mais contra quem ataca pelo olhar`,
    true,
    false,
  ),
  ...L(
    'Proteção',
    `Gibão de couro|1|1|6|1 de armadura|1
Cota de malha|2|2|20|2 de armadura, Furtividade desce 1 passo|2
Armadura de placas|4|5|80|4 de armadura, histórica. Furtividade desce 2 passos|4
Escudo|1|1|5|1 de armadura, ocupa uma mão|1
Elmo|2|1|8|1 de armadura|1
Manto encerado|1|1|3|Protege da chuva e do frio`,
    false,
    true,
  ),
  ...L(
    'Cura',
    `Bandagens|1|0.5|1|Uma ação e Medicina (DT 7): recupera [4] PV
Ervas calmantes|1|0.5|2|Uma ação: recupera [4] PD`,
    true,
    true,
  ),
  ...L(
    'Cura',
    `Kit de primeiros socorros|2|1|0|Uma ação e Medicina (DT 7): recupera [8] PV. Três usos
Analgésico|1|0.5|0|Uma ação: ignora uma lesão até o fim da cena
Calmante|2|0.5|0|Uma ação: recupera [6] PD
Betabloqueador|2|0.5|0|Até o fim da cena, corta 5 de cada dano emocional
Adrenalina|3|0.5|0|Uma ação: quem está com 0 PV acorda com 1
Antídoto|2|0.5|0|Tira um veneno comum
Energético|1|0.5|0|Uma vez por missão: mais [4] em um teste de Vigor`,
    true,
    false,
  ),
  ...L(
    'Cura',
    `Emplastro|1|0.5|2|Uma ação e Medicina (DT 7): recupera [6] PV
Poção amarga|2|0.5|10|Uma ação: recupera [8] PV
Vinho forte|1|1|1|Uma ação: recupera [4] PD, e um passo a menos no próximo teste mental`,
    false,
    true,
  ),
  ...L(
    'Geral',
    `Corda|1|1|2|15 metros. Um passo a mais para escalar
Mochila|1|1|3|Leva 4 espaços a mais
Fósforos|0|0.5|1|Acende uma chama
Cadeado|1|0.5|3|Crime (DT 8) para abrir
Giz|0|0.5|1|Marca o caminho, ou desenha um símbolo
Pá|1|2|2|Cava. Também bate: arma corpo a corpo, dano RA+1`,
    true,
    true,
  ),
  ...L(
    'Geral',
    `Lanterna|1|1|0|Ilumina um cone de 15 metros
Celular|2|0.5|0|Liga, filma e mostra o mapa. Isso quando pega sinal
Rádio comunicador|1|1|0|Par. Fala a 5 quilômetros
Gazuas|1|0.5|0|Um passo a mais para abrir fechaduras
Kit de ferramentas|2|2|0|Um passo a mais em Máquinas
Notebook|2|1|0|Um passo a mais em Tecnologia para pesquisar
Algemas|1|0.5|0|Escapar exige Acrobacia (DT 13)
Fita adesiva|0|0.5|0|Conserta, prende e cala
Binóculo|2|1|0|Um passo a mais em Percepção de longe
Carro usado|3|0|0|Leva cinco pessoas
Carro novo|4|0|0|Leva cinco pessoas, com conforto`,
    true,
    false,
  ),
  ...L(
    'Geral',
    `Tocha|0|1|1|Ilumina 9 metros por uma cena
Lampião a óleo|1|1|4|Ilumina 9 metros, e o vento não apaga
Odre|0|1|1|Água para um dia
Ração de viagem|1|0.5|2|Comida para três dias
Ferramentas de ofício|2|2|12|Um passo a mais em Ofício
Barraca|2|2|9|Abriga quatro pessoas
Mula|3|0|25|Carrega 20 espaços
Cavalo|4|0|75|Dobra o quanto se anda num dia`,
    false,
    true,
  ),
  ...L(
    'Investigação',
    `Câmera|2|1|0|Fotografa a cena. Revê um ponto de interesse depois
Gravador|1|0.5|0|Grava conversas. Às vezes grava mais do que isso
Lanterna ultravioleta|1|0.5|0|Mostra sangue e digitais
Pó revelador|1|0.5|0|Revela digitais e pegadas. Três usos
Luvas e sacos de prova|1|0.5|0|Guarda uma prova sem estragar
Kit de disfarce|2|1|0|Um passo a mais em Enganação para se passar por outra pessoa`,
    true,
    false,
  ),
  ...L(
    'Investigação',
    `Lupa|1|0.5|5|Um passo a mais para examinar algo pequeno
Caderno e lápis|0|0.5|2|Recapitular fica um passo mais fácil`,
    true,
    true,
  ),
  ...L(
    'Paranormal',
    `Amuleto|3|0.5|20|Uma vez por missão, ignore um dado de Pavor
Vela negra|2|0.5|8|Acesa, apaga sozinha quando algo do Outro Lado chega perto
Sal grosso|1|0.5|2|Um círculo segura uma criatura fraca por 1 rodada
Diário de um ocultista|3|1|25|Um passo a mais em Ocultismo sobre um elemento
Lâmina de prata|4|1|40|arma corpo a corpo, dano RA+3, corte. Conta como paranormal`,
    true,
    true,
  ),
  ...L(
    'Paranormal',
    `Medidor de campo|3|1|0|Apita quando há paranormal no mesmo cômodo
Máscara espelhada|4|1|0|Um passo a mais contra quem ataca pelo olhar
Fio espiralado|3|1|0|Prende uma criatura que falhar em Físico (DT 10) por 1 rodada`,
    true,
    false,
  ),
  ...L(
    'Serviço',
    `Suborno|2|0|10|Um passo a mais em Carisma ou Persuasão com uma pessoa
Noite de descanso|1|0|3|Cama, banho e comida quente`,
    true,
    true,
  ),
  ...L(
    'Serviço',
    `Passagem de ônibus|1|0|0|Leva a outra cidade
Passagem de avião|2|0|0|Leva a outro estado no mesmo dia
Consulta com um especialista|2|0|0|Responde uma pergunta de Aptidão que você não tem`,
    true,
    false,
  ),
];
/** Quantos espaços de compra ainda sobram, contando que um item barato pode usar um espaço caro. */
export function sobra(f: F): number[] {
  const t = [...RIQ[f.riq - 1][2]];
  const g = f.it
    .map((q) => q.p ?? 0)
    .filter(Boolean)
    .sort((a, b) => b - a);
  for (const p of g) {
    let i = p - 1;
    while (i < 6 && t[i] <= 0) i++;
    if (i < 6) t[i]--;
  }
  return t;
}
export const pode = (f: F, p: number) => p === 0 || sobra(f).some((n, i) => i >= p - 1 && n > 0);
export const doBanco = (q: Ib): It => ({
  id: uid(),
  n: q.n,
  e: Math.ceil(q.e),
  x: q.x,
  ...(q.p ? { p: q.p } : {}),
  ...(q.d ? { d: q.d } : {}),
  ...(q.ar ? { ar: q.ar } : {}),
});
const K = 'op2:itens';
export const meus = (): Ib[] => {
  try {
    const l = JSON.parse(loja.getItem(K) ?? '[]');
    return Array.isArray(l)
      ? l
          .filter((q) => q && typeof q.n === 'string')
          .map((q) => ({
            n: q.n.slice(0, 80),
            c: CATS.includes(q.c) ? q.c : 'Geral',
            p: Math.max(0, Math.min(6, Number(q.p) || 0)),
            e: Math.max(0, Math.min(99, Number(q.e) || 0)),
            x: String(q.x ?? '').slice(0, 240),
            ...(typeof q.d === 'string' ? { d: q.d.slice(0, 900) } : {}),
            m: true,
            v: true,
            $: Math.max(0, Number(q.$) || 0),
            ...(Number(q.ar) ? { ar: Math.min(9, Number(q.ar)) } : {}),
          }))
      : [];
  } catch {
    return [];
  }
};
export const gravaMeus = (l: Ib[]) => {
  try {
    loja.setItem(K, JSON.stringify(l.slice(0, 200)));
  } catch {
    /**/
  }
};
