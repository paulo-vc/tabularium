import { publicView, type RollEntry, type Tracker } from '@tabula/domain';

/**
 * Cores de fundo que o filtro Chroma Key do OBS tira sem ajuste nenhum. Azul fica de fora de
 * propósito: com os valores padrão, o azul dele apaga também o cinza dos cartões.
 */
export const OBS_BACKGROUNDS = [
  { value: '#00b140', label: 'Verde' },
  { value: '#ff00ff', label: 'Magenta' },
] as const;

export interface ObsSettings {
  group: boolean;
  turns: boolean;
  roll: boolean;
  background: string;
}

const DEFAULTS: ObsSettings = {
  group: true,
  turns: true,
  roll: true,
  background: OBS_BACKGROUNDS[0].value,
};

export interface ObsCharacter {
  id: string;
  name: string;
  portrait?: string | undefined;
  /** Vida que resta, de 0 a 1; ausente se a ficha não tem um máximo. */
  life?: number | undefined;
}

export interface ObsTurn {
  id: string;
  name: string;
  initiative: number;
  card?: string | undefined;
  active: boolean;
}

export interface ObsRoll {
  id: string;
  title: string;
  total: number;
  expression: string;
}

/** Tudo o que a janela do OBS desenha. Ela não lê o banco nem se liga à mesa. */
export interface ObsScene {
  background: string;
  group: ObsCharacter[];
  turns: ObsTurn[];
  roll: ObsRoll | null;
}

/** Quantos participantes do combate cabem na janela. */
const TURNS_SHOWN = 8;

/** A ordem do combate como os jogadores a veem, com quem está na vez sempre à vista. */
export function obsTurns(tracker: Tracker | null): ObsTurn[] {
  if (tracker?.phase !== 'combate') return [];
  const { combatants, activeId } = publicView(tracker);
  const active = combatants.findIndex((combatant) => combatant.id === activeId);
  const start = Math.max(0, Math.min(active - 2, combatants.length - TURNS_SHOWN));
  return combatants.slice(start, start + TURNS_SHOWN).map(({ id, name, initiative, card }) => ({
    id,
    name,
    initiative,
    ...(card && { card }),
    active: id === activeId,
  }));
}

/** A rolagem para mostrar; `null` se a mesa não a vê (secreta ou ainda lacrada). */
export function obsRoll(entry: RollEntry, character?: string): ObsRoll | null {
  if (entry.secret || entry.sealed === 'lacrada') return null;
  return {
    id: entry.id,
    title: [character ?? entry.authorName, entry.label].filter(Boolean).join(', '),
    total: entry.result.total,
    expression: entry.result.expression,
  };
}

/** Tira da cena o que o Mestre desligou. */
export const chosenScene = (
  scene: Omit<ObsScene, 'background'>,
  chosen: ObsSettings,
): ObsScene => ({
  background: chosen.background,
  group: chosen.group ? scene.group : [],
  turns: chosen.turns ? scene.turns : [],
  roll: chosen.roll ? scene.roll : null,
});

const KEY = 'tabula:obs';
const listeners = new Set<() => void>();
let current: ObsSettings | undefined;

function stored(): ObsSettings {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ObsSettings>;
    return {
      group: value.group !== false,
      turns: value.turns !== false,
      roll: value.roll !== false,
      background:
        OBS_BACKGROUNDS.find((option) => option.value === value.background)?.value ??
        DEFAULTS.background,
    };
  } catch {
    return DEFAULTS;
  }
}

/** O que aparece na janela do OBS, neste aparelho. */
export const obsSettings = (): ObsSettings => (current ??= stored());

export function setObsSettings(change: Partial<ObsSettings>): void {
  current = { ...obsSettings(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Sem armazenamento: a escolha vale até fechar o app.
  }
  for (const listener of listeners) listener();
}

export function onObsSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A conversa entre as duas janelas do app, que nunca sai deste computador. */
export type ObsMessage =
  /** Da janela do OBS: abriu (ou responde a um `ola`) e fechou. */
  | { type: 'pronta' }
  | { type: 'fechada' }
  /** Do app: pergunta se há uma janela aberta e manda o que desenhar. */
  | { type: 'ola' }
  | { type: 'cena'; scene: ObsScene };

const CHANNEL = 'tabularium-obs';

export function openObsChannel(receive: (message: ObsMessage) => void): {
  send: (message: ObsMessage) => void;
  close: () => void;
} {
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event: MessageEvent<ObsMessage>) => receive(event.data);
  return {
    send: (message) => channel.postMessage(message),
    close: () => channel.close(),
  };
}

/** Abre a janela do OBS ou, se já está aberta, a traz para a frente. Só no computador. */
export async function openObsWindow(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('open_obs_window');
}
