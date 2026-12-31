/*
 * As imagens da ficha. Os fundos e as molduras vêm com o app; as artes de personagem e de criatura
 * não são distribuídas: entram pelo arquivo de imagens que cada pessoa carrega no aparelho dela.
 */
const daCasa = import.meta.glob<string>('./arte/*.webp', { eager: true, import: 'default' });
let pacote: Readonly<Record<string, string>> = {};
let nomes = new Map<string, string>();

/** Precisa vir antes de abrir a ficha: as fichas prontas leem as imagens ao carregar. */
export const poePacote = (imagens: Readonly<Record<string, string>>) => {
  pacote = imagens;
  nomes = new Map(Object.entries(imagens).map(([nome, u]) => [u, nome]));
};
/** O nome de uma arte do pacote, a partir da imagem. */
export const nomeDaArte = (u: string) => nomes.get(u);
export const temPacote = () => Object.keys(pacote).length > 0;
export const arte = (nome: string): string => pacote[nome] ?? daCasa[`./arte/${nome}.webp`] ?? '';

const IMAGEM = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** Lê o arquivo de imagens. Devolve `null` se for outra coisa. */
export function lePacote(texto: string): Record<string, string> | null {
  try {
    const lido: unknown = JSON.parse(texto);
    if (!lido || typeof lido !== 'object' || !('arte' in lido)) return null;
    const { app, arte: imagens } = lido as { app?: unknown; arte: unknown };
    if (app !== 'segunda-ordem' || !imagens || typeof imagens !== 'object') return null;
    const certas = Object.entries(imagens).filter(
      (par): par is [string, string] =>
        /^[a-z0-9-]{1,40}$/.test(par[0]) && typeof par[1] === 'string' && IMAGEM.test(par[1]),
    );
    return certas.length > 0 ? Object.fromEntries(certas) : null;
  } catch {
    return null;
  }
}
