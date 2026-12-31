import iconsFile from './livro/icones-classes.json';

const ICONS: Record<string, string> = iconsFile;
/** O desenho de uma classe, também no cartão da ficha (game-icons.net, CC BY 3.0). */
export function ClassIcon({ id, size = 24 }: { id: string; size?: number }) {
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden className="flex-none">
      <path fill="currentColor" d={ICONS[id] ?? ICONS.guerreiro} />
    </svg>
  );
}
/** "Feiticeiro 3, Bárbaro 1" → `feiticeiro`: o id é o nome sem acento. */
export const classIdOf = (line: string) =>
  (line.split(' ')[0] ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
