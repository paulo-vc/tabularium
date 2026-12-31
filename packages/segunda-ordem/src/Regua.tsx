/* A média das habilidades oficiais, para comparar o que a pessoa cria. Contas feitas em cima de 48 habilidades dos playtests e do RPG da Vigília. */
import type { Dd, Uso } from './base';
import { Dado, Pn } from './ui';
const E = [0, 4, 6, 8, 10, 12],
  PAT = ['1 e 2', '3 a 5', '6 a 8', '9 e 10'];
/** Dado que a média paga: num atributo inteiro, e em uma ou duas perícias. */
const AMP: Dd[] = [4, 6, 8, 10],
  EST: Dd[] = [6, 8, 10, 12];
/** Compara com a média do patamar. Zero é igual, positivo é forte. */
export function mede(
  u: Uso | undefined,
  p: number,
  est?: boolean,
): { n: number; x: string } | null {
  if (!u || u.mud) return null;
  const pd = u.pd ?? 0;
  if (u.re)
    return pd === 2
      ? { n: 0, x: 'Rolar um dado de novo custa 2 PD nas oficiais. Está igual.' }
      : pd < 2
        ? { n: 1, x: 'Rolar um dado de novo custa 2 PD nas oficiais. Aqui está mais barato.' }
        : { n: -1, x: 'Rolar um dado de novo custa 2 PD nas oficiais. Aqui está mais caro.' };
  if (!u.d) return null;
  const pouco = est ?? (!!u.ps?.length && u.ps.length <= 2);
  if (!pd)
    return pouco && u.d <= 8
      ? {
          n: 0,
          x: 'Dado de graça só aparece nas oficiais em situação bem fechada, como teste de trauma. Confira se a sua também é.',
        }
      : { n: 2, x: 'Soma dado de graça em muita coisa. Nas oficiais, isso custa PD.' };
  const T = pouco ? EST : AMP,
    i = Math.max(0, Math.min(3, pd - 2)),
    dif = E.indexOf(u.d) - E.indexOf(T[i]) + (pd < 2 ? 1 : 0) - Math.max(0, pd - 5),
    cedo = pd > p + 2;
  const on = pouco ? 'uma ou duas perícias' : 'um atributo inteiro',
    base = `Por ${pd} PD, a média é d${T[i]} em ${on}.`;
  return {
    n: dif,
    x: `${base} ${dif === 0 ? 'Está igual.' : dif > 0 ? `Está ${dif} ${dif > 1 ? 'passos' : 'passo'} acima.` : `Está ${-dif} ${dif < -1 ? 'passos' : 'passo'} abaixo.`}${cedo ? ` No nível ${PAT[p]}, o custo normal é ${p + 2} PD.` : ''}`,
  };
}
export function Medidor({ u, p, est }: { u?: Uso; p: number; est?: boolean }) {
  const r = mede(u, p, est);
  return r ? (
    <p className={`cta med${r.n > 0 ? ' ru' : r.n === 0 ? ' ok' : ''}`}>
      <b>{r.n > 1 ? 'Bem forte' : r.n > 0 ? 'Forte' : r.n < 0 ? 'Fraca' : 'Na média'}</b> {r.x}
    </p>
  ) : null;
}
const L: [string, string][] = [
  ['Rolar um dado de novo', '2 PD, uma vez por rodada'],
  ['Agir antes de todos', '2 ou 3 PD, no começo do combate'],
  ['Levar o golpe no lugar de alguém', '2 PD, uma vez por rodada'],
  ['Tirar 5 do dano físico', '3 PD'],
  ['Mais uma ação', '5 PV, uma vez por conflito'],
  ['Curar', 'Uma ação e 2 PD. Devolve o maior dado, uma vez por cena em cada um'],
  ['Melhorar cura', '+2 no começo, e +1 a cada patamar'],
  ['Mais dano com uma arma', '+2, sem custo'],
  ['Mais PV ou PD', '+3 por patamar'],
  ['Subir uma perícia', 'Um passo, mesmo passando do limite'],
  ['Resistir a lesão ou trauma', 'd6 ou d8, sem custo'],
];
export const Regua = () => (
  <Pn t="Média das habilidades oficiais" v={2}>
    <div className="grid gap-4">
      <p>
        Quase metade é passiva, um terço custa PD, e o resto tem outro limite, como ação ou uma vez
        por rodada. Quem custa PD cobra 2 ou 3 até o nível 3, e perto de 4 no nível 6.
      </p>
      <div className="qds tbr">
        <p>
          <b>Nível</b>
          <span>Custo</span>
          <span>Atributo inteiro</span>
          <span>Uma ou duas perícias</span>
        </p>
        {PAT.map((n, i) => (
          <p key={n}>
            <b>{n}</b>
            <span>{i + 2} PD</span>
            <span>
              <Dado d={AMP[i]} s={30} />
            </span>
            <span>
              <Dado d={EST[i]} s={30} />
            </span>
          </p>
        ))}
      </div>
      <div className="rgs">
        {L.map(([a, b]) => (
          <div key={a}>
            <h3>{a}</h3>
            <p>{b}</p>
          </div>
        ))}
      </div>
      <p className="di">
        Conta feita em cima de 48 habilidades: Ídolo de Pedra, A Vigília, A Noite do Krampus e as
        fichas do RPG da Vigília. O livro final pode mudar.
      </p>
    </div>
  </Pn>
);
