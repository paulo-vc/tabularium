export interface Capa {
  cor: string;
  letra: string;
  peso: number;
  fundo: string;
  tinge: boolean;
}
export function capaDe(texto: string): Capa;
