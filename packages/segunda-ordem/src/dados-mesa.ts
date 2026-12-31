/* Os dados: sorteio e aviso para a mesa do app, que mostra a rolagem no registro. */
export interface Rolagem {
  titulo: string;
  /** Os dados que contaram, e o que caiu em cada um. */
  dados: { faces: number; valor: number }[];
  soma: number;
}
let envia: ((r: Rolagem) => void) | null = null;
/** Quem recebe as rolagens da ficha. `null` desliga. */
export const ligaMesa = (g: ((r: Rolagem) => void) | null) => {
  envia = g;
};
export const avisaMesa = (r: Rolagem) => envia?.(r);
const cx = new Uint32Array(1);
/** Um dado justo, com o sorteio do navegador. */
export const sorteia = (faces: number): number => {
  const teto = Math.floor(0x100000000 / faces) * faces;
  do crypto.getRandomValues(cx);
  while (cx[0] >= teto);
  return (cx[0] % faces) + 1;
};
