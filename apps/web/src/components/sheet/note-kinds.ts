import {
  CalendarDaysIcon,
  FileTextIcon,
  MapPinIcon,
  SearchIcon,
  TargetIcon,
  UserIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NoteKind {
  name: string;
  icon: LucideIcon;
  /** Título provisório de uma anotação nova. */
  fresh: string;
}

/** Os tipos de anotação da ficha. */
export const NOTE_KINDS: readonly NoteKind[] = [
  { name: 'Pista', icon: SearchIcon, fresh: 'Nova pista' },
  { name: 'Pessoa', icon: UserIcon, fresh: 'Nova pessoa' },
  { name: 'Lugar', icon: MapPinIcon, fresh: 'Novo lugar' },
  { name: 'Missão', icon: TargetIcon, fresh: 'Nova missão' },
  { name: 'Sessão', icon: CalendarDaysIcon, fresh: 'Nova sessão' },
];

/** O ícone de uma anotação sem tipo. */
export const OTHER_NOTE: LucideIcon = FileTextIcon;
