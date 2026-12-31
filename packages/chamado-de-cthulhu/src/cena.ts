/* A ordem da cena: por quem tem mais DES, ou por um teste de DES e o nível de sucesso. */
import { nivelDeSucesso, rolaD100 } from './dados';
import type { Mesa, NaCena } from './tipos';

type Ordena = 'des' | 'teste';

/** O nível do teste de iniciativa, de falha crítica (0) a extremo (4). `null` sem teste. */
export const nivelNaCena = ({ tirou, des }: NaCena): number | null =>
  tirou ? Math.min(4, nivelDeSucesso(tirou, des)) : null;

/** Quem age antes: no teste, o melhor nível, e no empate mais DES. Sem teste, fica no fim. */
export const emOrdem = (lista: readonly NaCena[], ordena: Ordena = 'des'): NaCena[] =>
  [...lista].sort(
    (a, b) =>
      (ordena === 'teste' ? (nivelNaCena(b) ?? -1) - (nivelNaCena(a) ?? -1) : 0) || b.des - a.des,
  );

export const ordemDaMesa = (mesa: Mesa) => emOrdem(mesa.ps, mesa.ini);

const comTeste = (pessoa: NaCena): NaCena => ({ ...pessoa, tirou: rolaD100(pessoa.des).r });

/** Rola a iniciativa de quem falta, ou de todos. */
export const rolaIniciativa = (mesa: Mesa, todos = false): Mesa =>
  mudaCena(mesa, (ps) => ps.map((um) => (todos || !um.tirou ? comTeste(um) : um)));

/** Muda quem está na cena sem trocar de quem é a vez. */
export function mudaCena(
  mesa: Mesa,
  muda: (ps: NaCena[]) => NaCena[],
  ini: Ordena | undefined = mesa.ini,
): Mesa {
  const daVez = ordemDaMesa(mesa)[mesa.vez]?.id;
  const nova = { ...mesa, ini, ps: muda(mesa.ps) };
  const vez = ordemDaMesa(nova).findIndex(({ id }) => id === daVez);
  return { ...nova, vez: vez < 0 ? Math.max(0, Math.min(mesa.vez, nova.ps.length - 1)) : vez };
}

/** Quem chega no meio da cena já entra com o teste feito, se a ordem for por teste. */
export const entraNaCena = (mesa: Mesa, pessoa: NaCena): Mesa =>
  mudaCena(mesa, (ps) => [...ps, mesa.ini === 'teste' && mesa.rod > 0 ? comTeste(pessoa) : pessoa]);

/** Passa a vez para quem está de pé. Começar a cena rola a iniciativa de quem falta. */
export function passaVez(antes: Mesa, dePe: (pessoa: NaCena) => boolean): Mesa {
  if (!antes.ps.some(dePe)) return antes;
  const mesa = !antes.rod && antes.ini === 'teste' ? rolaIniciativa(antes) : antes;
  const ordem = ordemDaMesa(mesa);
  if (!mesa.rod) return { ...mesa, rod: 1, vez: ordem.findIndex(dePe) };
  let { vez, rod } = mesa;
  do {
    vez++;
    if (vez >= ordem.length) {
      vez = 0;
      rod++;
    }
  } while (!dePe(ordem[vez]));
  return { ...mesa, vez, rod };
}
