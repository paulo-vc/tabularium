import {
  CalendarDaysIcon,
  ClapperboardIcon,
  FileTextIcon,
  FlagIcon,
  GemIcon,
  KeyRoundIcon,
  MapPinIcon,
  SearchIcon,
  UserIcon,
  type LucideIcon,
} from 'lucide-react';

export interface StoryKind {
  name: string;
  icon: LucideIcon;
  /** Cor da faixa do cartão no canvas. */
  color: string;
  /** Título provisório de um cartão novo. */
  fresh: string;
}

/** Tipos sugeridos; o Mestre pode escrever outros. */
export const STORY_KINDS: readonly StoryKind[] = [
  { name: 'Cena', icon: ClapperboardIcon, color: '#8a6d2f', fresh: 'Nova cena' },
  { name: 'Pista', icon: SearchIcon, color: '#a3312a', fresh: 'Nova pista' },
  { name: 'Pessoa', icon: UserIcon, color: '#2f5f8a', fresh: 'Nova pessoa' },
  { name: 'Lugar', icon: MapPinIcon, color: '#3d7048', fresh: 'Novo lugar' },
  { name: 'Facção', icon: FlagIcon, color: '#6b4590', fresh: 'Nova facção' },
  { name: 'Item', icon: GemIcon, color: '#27706f', fresh: 'Novo item' },
  { name: 'Segredo', icon: KeyRoundIcon, color: '#4a4540', fresh: 'Novo segredo' },
  { name: 'Sessão', icon: CalendarDaysIcon, color: '#8a4a2f', fresh: 'Nova sessão' },
];

const OTHER = { icon: FileTextIcon, color: '#756a5c' };

/** Ícone e cor do tipo de uma nota (um tipo escrito pelo Mestre usa os neutros). */
export const storyKind = (category: string | undefined): Pick<StoryKind, 'icon' | 'color'> =>
  STORY_KINDS.find((kind) => kind.name.toLowerCase() === category?.toLowerCase()) ?? OTHER;

const headings = (...titles: string[]) => titles.map((title) => `## ${title}\n`).join('\n');

/** Perguntas para não começar de uma página em branco. */
export const STORY_TEMPLATES: readonly { kind: string; text: string }[] = [
  {
    kind: 'Cena',
    text: headings(
      'O que acontece',
      'Quem está lá',
      'O que dá para descobrir',
      'Para onde isto leva',
    ),
  },
  {
    kind: 'Pessoa',
    text: headings('Aparência e jeito', 'O que quer', 'O que esconde', 'Quem conhece'),
  },
  {
    kind: 'Lugar',
    text: headings('Primeira impressão', 'O que há aqui', 'Perigos', 'O que está escondido'),
  },
  {
    kind: 'Facção',
    text: headings('O que quer', 'Quem manda', 'Com o que conta', 'Próximo passo'),
  },
  {
    kind: 'Pista',
    text: headings('O que é', 'Onde está', 'O que revela', 'Para onde aponta'),
  },
  {
    kind: 'Sessão',
    text: `## Preparar\n- [ ] \n\n${headings('O que aconteceu', 'Pontas soltas')}`,
  },
];
