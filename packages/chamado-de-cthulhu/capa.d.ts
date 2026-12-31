export interface Capa {
  cor: string;
  letra: string;
  matiz: string;
  forca: string;
  fundo: string;
  opacidade: string;
}
export declare function capaDe(texto: string): Capa | null;
