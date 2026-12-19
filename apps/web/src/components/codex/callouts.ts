import {
  EyeOffIcon,
  InfoIcon,
  MegaphoneIcon,
  SearchIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react';

export interface Callout {
  /** Como se escreve no texto: `> [!leia]`. */
  type: string;
  label: string;
  icon: LucideIcon;
  /** `forte`: pede atenção. */
  tone: 'normal' | 'forte';
}

/** Os quadros (`> [!tipo]`) que uma mesa usa. Outros tipos aparecem com o próprio nome. */
export const CALLOUTS: readonly Callout[] = [
  { type: 'leia', label: 'Leia em voz alta', icon: MegaphoneIcon, tone: 'normal' },
  { type: 'segredo', label: 'Segredo', icon: EyeOffIcon, tone: 'normal' },
  { type: 'pista', label: 'Pista', icon: SearchIcon, tone: 'normal' },
  { type: 'perigo', label: 'Perigo', icon: TriangleAlertIcon, tone: 'forte' },
  { type: 'nota', label: 'Nota', icon: InfoIcon, tone: 'normal' },
];

export const callout = (type: string): Callout =>
  CALLOUTS.find((known) => known.type === type.toLowerCase()) ?? {
    type,
    label: type.charAt(0).toUpperCase() + type.slice(1),
    icon: InfoIcon,
    tone: 'normal',
  };
