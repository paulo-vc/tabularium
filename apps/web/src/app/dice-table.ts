import {
  asDiceFinish,
  diceInHand,
  diceToShow,
  MAX_VISUAL_DICE,
  parseDice,
  plainDice,
  printDice,
  rollRange,
  type CustomDie,
  type DiceFinish,
  type DieShape,
  type Issue,
  type Result,
  type RollEntry,
  type SystemAccent,
  type VisualDie,
} from '@tabula/domain';
import type { DiceLook } from '@/lib/dice3d/look';
import type { DiceStage, DiceStageOptions, HandSpeed } from '@/lib/dice3d/stage';
import type { LiveSessionManager } from './live-session';

/** Uma jogada seguida da outra (ataque e dano): tempo para ler a primeira (ms). */
const READ_MS = 700;
/** Rolagens com menos que isto entre elas são do mesmo lance: os resultados ficam juntos (ms). */
const SAME_PLAY_MS = 1500;
/** Aberta por uma rolagem e sem ninguém mexer, a mesa fecha sozinha depois disto (ms). */
const CLOSE_MS = 6000;
/** Quanto um resultado fica à vista com a mesa fechada, e os anteriores com ela aberta (ms). */
const RESULT_MS = 7000;
/** Quantos resultados aparecem (os mais antigos saem). */
const MAX_RESULTS = 3;
/** Jogou e nenhum resultado chegou (a rolagem falhou): os dados voltam para a mesa (ms). */
const LOST_MS = 2500;
/** Se o 3D demorar a abrir (primeira vez, aparelho lento), o resultado não espera por ele (ms). */
const LOAD_MS = 5000;

/** As preferências deste aparelho que valem para a mesa. */
export interface DiceTableSettings extends DiceLook {
  /** Dados 3D ligados. */
  enabled: boolean;
  motion: boolean;
  /** Os dados da ficha esperam a pessoa jogar. */
  byHand: boolean;
}

/** O que está na mesa: a rolagem feita, a que espera a mão ou os dados postos um a um. */
export interface OnTable {
  label: string;
  /** Sem os "kh1" da notação: "2d20 + 7". */
  text: string;
  range: { min: number; max: number };
  dice: VisualDie[];
  /** Dados postos um a um na rolagem livre. */
  pool?: DieShape[] | undefined;
  /** Para rolar de novo; sem isto, é a rolagem de outra pessoa. */
  again?: { expression: string; custom: CustomDie[]; secret: boolean } | undefined;
}

/**
 * - `parada`: os dados estão no feltro (ou não há dados).
 * - `esperando`: uma rolagem da ficha espera a pessoa jogar.
 * - `na-mao`: a pessoa pegou os dados.
 * - `rolando`: os dados estão caindo.
 */
export type DiceTablePhase = 'parada' | 'esperando' | 'na-mao' | 'rolando';

export interface DiceTableState {
  open: boolean;
  phase: DiceTablePhase;
  table: OnTable | null;
  /** Do mais recente para o mais antigo. */
  results: RollEntry[];
  /** Sem 3D neste aparelho (ou ainda não se sabe): só os resultados escritos. */
  flat: boolean;
  /** A cor do sistema da ficha ou da campanha aberta. */
  accent: SystemAccent | undefined;
}

/** Onde a mesa é desenhada, e como carregar a biblioteca 3D (só na primeira vez que abre). */
export interface DiceTableView {
  canvas: HTMLCanvasElement;
  accent: () => string;
  load: (canvas: HTMLCanvasElement, options: DiceStageOptions) => Promise<DiceStage | null>;
}

interface Request {
  table: OnTable;
  done: (throwIt: boolean) => void;
}

const OFF: DiceTableSettings = {
  enabled: false,
  motion: true,
  byHand: false,
  color: '#ffffff',
  finish: 'liso',
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A mesa de dados: mostra em 3D as rolagens deste aparelho (e as da mesa, se estiver aberta),
 * guarda os dados postos para a rolagem livre e segura os da ficha até a pessoa jogar. O
 * resultado vem sempre de `session.roll`: a mesa só mostra onde os dados param.
 */
export class DiceTable {
  private state: DiceTableState = {
    open: false,
    phase: 'parada',
    table: null,
    results: [],
    flat: false,
    accent: undefined,
  };
  private readonly listeners = new Set<() => void>();
  private settings = OFF;
  private view: DiceTableView | null = null;
  private stage: Promise<DiceStage | null> | null = null;
  private readonly queue: { entry: RollEntry; own: boolean }[] = [];
  private request: Request | null = null;
  private running = false;
  /** A força da mão, à espera do resultado. */
  private speed: HandSpeed | null = null;
  /** A última rolagem mostrada, e se outra já vinha junto. */
  private previous: { at: number; paired: boolean } | null = null;
  private lost: ReturnType<typeof setTimeout> | undefined;
  /** Abriu por causa de uma rolagem, e ninguém mexeu nela. */
  private passing = false;
  private hovered = false;
  private closing: ReturnType<typeof setTimeout> | undefined;
  private readonly expiring = new Map<string, ReturnType<typeof setTimeout>>();
  /** As próprias rolagens já mostradas (a lacrada volta quando o Mestre revela). */
  private readonly seen = new Set<string>();

  constructor(private readonly session: Pick<LiveSessionManager, 'roll'>) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  readonly snapshot = (): DiceTableState => this.state;

  private set(changes: Partial<DiceTableState>): void {
    this.state = { ...this.state, ...changes };
    for (const listener of this.listeners) listener();
  }

  configure(settings: DiceTableSettings): void {
    const before = this.settings;
    this.settings = settings;
    const changed = before.color !== settings.color || before.finish !== settings.finish;
    // Trocou a cor com os dados na mesa: eles mudam na hora.
    if (changed && this.state.phase === 'parada' && this.state.table?.again) this.lay();
    if (!settings.enabled && this.state.open) this.close();
  }

  /** Liga a mesa à tela. Devolve como desligar. */
  attach(view: DiceTableView): () => void {
    this.view = view;
    return () => {
      const { stage } = this;
      this.view = null;
      this.stage = null;
      this.close();
      void stage?.then((ready) => ready?.dispose());
    };
  }

  /** O palco 3D, criado na primeira vez que a mesa abre. */
  private ready(): Promise<DiceStage | null> {
    if (this.stage) return this.stage;
    const { view } = this;
    if (!view) return Promise.resolve(null);
    const stage = view
      .load(view.canvas, {
        accent: view.accent(),
        canGrab: () => this.state.phase === 'parada' && this.state.table?.again !== undefined,
        onGrab: () => this.set({ phase: 'na-mao' }),
        onDrop: () => this.lay(),
        onThrow: (speed) => this.release(speed),
      })
      // Sem a biblioteca 3D (ex.: sem rede na primeira vez), valem só os resultados escritos.
      .catch(() => null);
    this.stage = stage;
    void stage.then((ready) => this.set({ flat: ready === null }));
    return stage;
  }

  /** A cor do sistema aberto mudou (`undefined`: fora de ficha e campanha). */
  setAccent(accent: SystemAccent | undefined): void {
    if (this.state.accent !== accent) this.set({ accent });
  }

  /** Repinta o friso e o feltro com a cor que vale agora na tela. */
  repaint(): void {
    void this.stage?.then((stage) => this.view && stage?.setAccent(this.view.accent()));
  }

  /** A pessoa abriu a mesa: ela fica até ser fechada. */
  open(): void {
    this.keep();
    if (this.state.open) return;
    // Começa limpa: a última rolagem da ficha não fica à espera de ser repetida sem querer.
    const { table } = this.state;
    this.set({ open: true, results: [], table: table?.pool ? table : null });
    void this.ready();
    this.lay();
  }

  close(): void {
    clearTimeout(this.closing);
    this.cancelRequest();
    for (const timer of this.expiring.values()) clearTimeout(timer);
    this.expiring.clear();
    this.hovered = false;
    this.set({ open: false, results: [] });
  }

  /** Alguém mexeu na mesa: ela não fecha mais sozinha. */
  keep(): void {
    this.passing = false;
    clearTimeout(this.closing);
  }

  /** O mouse está em cima: não fecha enquanto isso. */
  hover(on: boolean): void {
    this.hovered = on;
    this.closeSoon();
  }

  private closeSoon(): void {
    clearTimeout(this.closing);
    const { open, phase } = this.state;
    if (!this.passing || !open || this.hovered || phase !== 'parada') return;
    this.closing = setTimeout(() => this.close(), CLOSE_MS);
  }

  /** Põe mais um dado na mesa, para a rolagem livre. */
  add(shape: DieShape): void {
    if (this.state.phase !== 'parada') return;
    const pool = [...(this.state.table?.pool ?? []), shape];
    if (pool.length > MAX_VISUAL_DICE) return;
    this.set({ table: poolTable(pool), results: [] });
    this.lay();
  }

  /** Tira os dados da mesa (e desiste da rolagem que esperava). */
  clear(): void {
    if (this.state.phase === 'rolando') return;
    this.cancelRequest();
    this.set({ table: null, results: [] });
    this.lay();
  }

  /** Rola o que está na mesa, com a força da mão ou sozinho. */
  async roll(speed: HandSpeed | null = null): Promise<Result<RollEntry, Issue> | null> {
    if (this.request) {
      this.throwRequest(speed);
      return null;
    }
    const { table, phase } = this.state;
    if (!table?.again || (phase !== 'parada' && phase !== 'na-mao')) return null;
    this.expect(speed);
    const result = await this.session.roll({
      label: table.label,
      expression: table.again.expression,
      dice: table.again.custom,
      secret: table.again.secret,
    });
    if (!result.ok) this.lay();
    return result;
  }

  /**
   * Com "Jogar com a mão", os dados de uma rolagem da ficha esperam a pessoa jogar.
   * @returns `false` se ela desistiu (fechou ou limpou a mesa): não é para rolar.
   */
  async askThrow(input: {
    label: string;
    expression: string;
    dice?: readonly CustomDie[] | undefined;
  }): Promise<boolean> {
    if (!this.settings.enabled || !this.settings.byHand) return true;
    const table = describeTable(input.label, input.expression, [...(input.dice ?? [])]);
    if (!table || table.dice.length === 0) return true;
    this.cancelRequest();
    return new Promise((done) => {
      this.request = { table, done };
      this.show();
      void this.run();
    });
  }

  /** A rolagem foi feita neste aparelho? */
  isOwn(entry: RollEntry): boolean {
    return this.seen.has(entry.id);
  }

  /** Uma rolagem chegou: deste aparelho (`own`) ou de outra pessoa da mesa. */
  receive(entry: RollEntry, own: boolean): void {
    if (!this.settings.enabled) return;
    const again = own && this.seen.has(entry.id);
    if (own) this.seen.add(entry.id);
    // A de outra pessoa não abre a mesa nem passa por cima do que se está fazendo nela.
    const { open, phase, table, results } = this.state;
    const busy = phase !== 'parada' || (table?.pool !== undefined && results.length === 0);
    if (again || (!own && (!open || (busy && !this.running)))) {
      this.addResult(entry);
      return;
    }
    if (own) this.show();
    this.queue.push({ entry, own });
    void this.run();
  }

  /** Abre por causa de uma rolagem (se já não estiver aberta). */
  private show(): void {
    clearTimeout(this.closing);
    if (this.state.open) return;
    this.passing = true;
    this.set({ open: true, results: [] });
    void this.ready();
  }

  private async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        // Muitas de uma vez: só as duas últimas caem; as outras vão direto para a lista.
        if (this.queue.length > 1) this.addResult(next.entry);
        else await this.play(next.entry, next.own);
      }
      if (this.request && this.state.open) await this.holdRequest(this.request);
    } finally {
      this.running = false;
    }
    // Chegou outra enquanto a mão era preparada.
    if (this.queue.length > 0) void this.run();
    else this.closeSoon();
  }

  private async play(entry: RollEntry, own: boolean): Promise<void> {
    clearTimeout(this.lost);
    const speed = own ? this.speed : null;
    this.speed = null;
    const table = entryTable(entry, own);
    // Um lance novo tira da mesa os próprios resultados de antes (ataque e dano ficam juntos).
    const { previous } = this;
    const together = previous && (previous.paired || entry.at - previous.at < SAME_PLAY_MS);
    const results = this.state.results.filter((old) => together || !this.isOwn(old));
    this.set({ table, phase: 'rolando', results });
    const stage = await Promise.race([this.ready(), pause(LOAD_MS).then(() => null)]);
    if (stage && this.state.open && table.dice.length > 0) {
      await stage.play(table.dice, this.lookOf(entry), {
        speed,
        still: !this.settings.motion,
        // Com outra esperando (ataque e dano), anda mais depressa.
        pace: this.queue.length > 0 ? 1.4 : 1,
      });
    }
    this.set({ phase: 'parada' });
    this.addResult(entry);
    const paired = this.queue.length > 0 || this.request !== null;
    this.previous = { at: entry.at, paired };
    if (stage && paired) await pause(READ_MS);
  }

  /** Cada um rola com a própria cor; sem ela (versão antiga ou nunca escolhida), a deste aparelho. */
  private lookOf(entry: RollEntry): DiceLook {
    const finish: DiceFinish = asDiceFinish(entry.diceFinish);
    return { color: entry.diceColor ?? this.settings.color, finish };
  }

  private async holdRequest(request: Request): Promise<void> {
    const stage = await this.ready();
    if (this.request !== request) return;
    if (!stage) {
      // Sem 3D não há o que jogar com a mão.
      this.throwRequest(null);
      return;
    }
    this.set({ table: request.table, phase: 'esperando' });
    stage.hold(request.table.dice, this.settings);
  }

  private release(speed: HandSpeed): void {
    if (this.request) this.throwRequest(speed);
    else void this.roll(speed);
  }

  private throwRequest(speed: HandSpeed | null): void {
    const { request } = this;
    this.request = null;
    this.expect(speed);
    request?.done(true);
  }

  private cancelRequest(): void {
    const { request } = this;
    if (!request) return;
    this.request = null;
    this.set({ phase: 'parada', table: null });
    this.lay();
    request.done(false);
  }

  /** Os dados saíram da mão: o resultado chega em `receive`. */
  private expect(speed: HandSpeed | null): void {
    this.speed = speed;
    this.set({ phase: 'rolando' });
    clearTimeout(this.lost);
    this.lost = setTimeout(() => {
      if (!this.running) this.lay();
    }, LOST_MS);
  }

  /** Os dados da mesa, parados no feltro. */
  private lay(): void {
    clearTimeout(this.lost);
    this.speed = null;
    this.set({ phase: 'parada' });
    const dice = this.state.table?.dice ?? [];
    void this.stage?.then((stage) => {
      if (this.state.phase === 'parada') stage?.lay(dice, this.settings);
    });
  }

  private addResult(entry: RollEntry): void {
    const results = [entry, ...this.state.results.filter((other) => other.id !== entry.id)];
    for (const old of results.splice(MAX_RESULTS)) this.forget(old.id);
    this.set({ results });
    clearTimeout(this.expiring.get(entry.id));
    this.expiring.set(
      entry.id,
      setTimeout(() => this.expire(entry.id), RESULT_MS),
    );
  }

  /** Com a mesa aberta, o resultado mais recente fica: é o dos dados que estão nela. */
  private expire(id: string): void {
    if (this.state.open && this.state.results[0]?.id === id) return;
    this.forget(id);
    this.set({ results: this.state.results.filter((entry) => entry.id !== id) });
  }

  private forget(id: string): void {
    clearTimeout(this.expiring.get(id));
    this.expiring.delete(id);
  }
}

/** "2d20kh1 + 1d6 + 7" → "2d20 + d6 + 7": quais ficam, o resultado mostra. */
const plainText = (expression: string) => expression.replace(/k[hl]\d+/g, '').replace(/\b1d/g, 'd');

function describeTable(label: string, source: string, custom: CustomDie[]): OnTable | null {
  const parsed = parseDice(source, custom);
  if (!parsed.ok) return null;
  const expression = printDice(parsed.value);
  return {
    label,
    text: plainText(expression),
    range: rollRange(parsed.value),
    dice: diceInHand(parsed.value),
    again: { expression, custom, secret: false },
  };
}

const ORDER: readonly DieShape[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];

/** Dados postos um a um: "3d20 + 1d6". */
function poolTable(pool: DieShape[]): OnTable | null {
  const groups = ORDER.map((shape) => ({
    shape,
    count: pool.filter((other) => other === shape).length,
  }))
    .filter(({ count }) => count > 0)
    .reverse();
  const table = describeTable('', groups.map((g) => `${g.count}${g.shape}`).join('+'), []);
  return table && { ...table, pool };
}

/** A rolagem feita, com os dados parando no resultado dela. */
function entryTable(entry: RollEntry, own: boolean): OnTable {
  const { result, label } = entry;
  const custom = result.terms.flatMap((term) =>
    term.kind === 'dados' && term.custom ? [term.custom] : [],
  );
  const pool = own && label === '' && !entry.secret ? plainDice(result) : null;
  return {
    label,
    text: plainText(result.expression),
    range: rollRange(result.terms),
    dice: diceToShow(result).dice,
    ...(pool && pool.length <= MAX_VISUAL_DICE && pool.length > 0 && { pool }),
    ...(own && { again: { expression: result.expression, custom, secret: entry.secret } }),
  };
}
