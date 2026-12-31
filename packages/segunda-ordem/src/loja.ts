/*
 * Onde a ficha guarda as criações, as criaturas e a mesa do Mestre. Fica na memória, e quem usa o
 * pacote diz de onde vem e para onde vai (no app, o banco do aparelho).
 */
export type Grava = (chave: string, valor: string | null) => void;

let dados = new Map<string, string>();
let grava: Grava = () => undefined;
let vez = 0;

/** Troca tudo o que está guardado, antes de abrir uma tela. */
export const abreLoja = (tudo: Iterable<readonly [string, string]>, aoMudar: Grava) => {
  dados = new Map(tudo);
  vez++;
  grava = aoMudar;
};
/** Muda a cada troca. Quem guarda uma cópia do que leu sabe por aqui que precisa ler de novo. */
export const vezDaLoja = () => vez;
/** O mesmo jeito de usar do `localStorage`. */
export const loja = {
  get length() {
    return dados.size;
  },
  key: (i: number) => [...dados.keys()][i] ?? null,
  getItem: (chave: string) => dados.get(chave) ?? null,
  setItem: (chave: string, valor: string) => {
    dados.set(chave, valor);
    grava(chave, valor);
  },
  removeItem: (chave: string) => {
    dados.delete(chave);
    grava(chave, null);
  },
};
