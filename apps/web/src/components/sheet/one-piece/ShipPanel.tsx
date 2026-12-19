import {
  appointCaptain,
  buildShip,
  changeHull,
  changeVault,
  checkExpression,
  commandsShip,
  dismissMate,
  hullOf,
  postLimitOf,
  removeShipItem,
  saveShipItem,
  setRecruits,
  setRoom,
  SHIP_POSTS,
  SHIP_ROOMS,
  shipItems,
  shipMates,
  togglePost,
  vaultOf,
  type Ship,
  type ShipActor,
  type ShipItem,
  type ShipLog,
  type ShipRoom,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { cn } from '@/lib/utils';
import { formatNumber } from '../format';
import type { Roller } from '../roll-context';
import { BellySign } from './OnePieceArt';
import { AmountDialog, ItemDialog, Shell } from './OnePieceDialogs';
import { Mark, Section } from './parts';
import { ShipPlan } from './ShipPlan';
import {
  BUILD_FIELD,
  fromBuild,
  ITEM_FIELD,
  NEW_SHIP_FIELD,
  RECRUITS_FIELD,
  toBuild,
  withModel,
} from './ship-forms';
import {
  aboardOf,
  armorOf,
  CANNONS,
  capacityOf,
  GUNNER_BONUS,
  HARPOON,
  MASTS,
  metersOf,
  POSTS,
  postStatus,
  roomCount,
  ROOMS,
  roomSpace,
  RUDDERS,
  SAILS,
  SIZES,
  usedSpace,
  WOODS,
} from './ship-rules';

type OpenDialog =
  | { kind: 'casco' }
  | { kind: 'cofre' }
  | { kind: 'navio' }
  | { kind: 'tripulantes' }
  | { kind: 'item'; item: ShipItem | null }
  | { kind: 'comodo'; room: ShipRoom }
  | { kind: 'pessoa'; id: string };

/** O personagem de quem abriu o navio. O Mestre não tem. */
export interface ShipCharacter {
  dexterity: number;
  money: number;
  onMoney: (money: number) => void;
}

const LOG_PREVIEW = 4;
const list = new Intl.ListFormat('pt-BR', { type: 'conjunction' });
const firstName = (name: string) => name.split(' ')[0] ?? name;

/** Quem está na sessão agora, ou `null` fora dela. */
function useOnline(campaignId: string): Set<string> | null {
  const live = useLiveSession();
  if (live.kind === 'nenhuma' || live.campaignId !== campaignId) return null;
  if (live.kind === 'mestre') {
    return new Set(live.players.filter((player) => player.online).map((player) => player.userId));
  }
  return live.status.state === 'conectado'
    ? new Set([live.userId, ...live.peers.map((peer) => peer.userId)])
    : null;
}

function LogText({ line }: { line: ShipLog }) {
  const amount = formatNumber(line.n ?? 0);
  const money = (
    <span className="op-valor">
      <BellySign /> {amount}
    </span>
  );
  switch (line.act) {
    case 'dano':
      return <>tirou {amount} PV do navio</>;
    case 'reparo':
      return <>reparou {amount} PV do navio</>;
    case 'guardou':
      return <>guardou {money} no cofre</>;
    case 'retirou':
      return <>retirou {money} do cofre</>;
    case 'assumiu':
    case 'saiu': {
      const post = POSTS[line.what as keyof typeof POSTS] ?? 'um posto';
      return line.act === 'assumiu' ? <>assumiu {post}</> : <>saiu de {post}</>;
    }
    case 'comodo': {
      const room = ROOMS[line.what as ShipRoom]?.label ?? 'um cômodo';
      if (!line.n) return <>tirou {room}</>;
      return (
        <>
          deixou o navio com {room}
          {line.n > 1 && ` ×${line.n}`}
        </>
      );
    }
    case 'tripulantes':
      return <>mudou os tripulantes contratados: {amount}</>;
    case 'pos-item':
      return <>pôs {line.what} no cofre</>;
    case 'mudou-item':
      return <>mudou {line.what} no cofre</>;
    case 'tirou-item':
      return <>tirou {line.what} do cofre</>;
    case 'navio':
      return <>mudou a construção do navio</>;
    case 'capitao':
      return line.what ? <>deu o comando a {line.what}</> : <>deixou o navio sem capitão</>;
  }
}

/** O navio do bando, um por campanha: todos a bordo veem e mudam o mesmo. */
export function ShipPanel({
  campaignId,
  gmId,
  userId,
  theme,
  roller,
  character,
}: {
  campaignId: string;
  gmId: string;
  userId: string;
  theme: string;
  roller: Roller | null;
  character?: ShipCharacter;
}) {
  const services = useServices();
  const ship = useLiveQuery(() => services.ship.get(campaignId), [services, campaignId]);
  const online = useOnline(campaignId);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [wholeLog, setWholeLog] = useState(false);
  if (!ship) return null;

  const gm = userId === gmId;
  const commands = commandsShip(ship, { id: userId, gm });
  const mates = shipMates(ship);
  const build = ship.build;
  const close = () => setDialog(null);
  const failed = (error: unknown) =>
    toast.error('Não foi possível mudar o navio', { description: String(error) });
  const change = (apply: (ship: Ship, actor: ShipActor) => Ship) =>
    void services.ship.change(campaignId, apply).catch(failed);

  const renderBuildDialog = () => (
    <ItemDialog
      theme={theme}
      title={build ? 'Navio' : 'Novo navio'}
      field={build ? BUILD_FIELD : NEW_SHIP_FIELD}
      item={build ? { id: 'navio', values: fromBuild(build) } : null}
      // Outro tamanho traz o navio pronto daquele tamanho.
      adjust={(values, changed) => (build && changed === 'tamanho' ? withModel(values) : values)}
      onSave={(values) => {
        const next = toBuild(build ? values : withModel(values));
        change((current, actor) => buildShip(current, actor, next));
        close();
      }}
      onClose={close}
    />
  );

  if (!build) {
    return (
      <div className="op-sem-navio">
        <p className="op-nome">O bando ainda não tem navio</p>
        {gm ? (
          <button
            type="button"
            className="op-bt op-forte"
            onClick={() => setDialog({ kind: 'navio' })}
          >
            Criar navio
          </button>
        ) : (
          <p className="op-mudo">O Mestre cria o navio na campanha.</p>
        )}
        {dialog?.kind === 'navio' && renderBuildDialog()}
      </div>
    );
  }

  const me = mates.find((mate) => mate.id === userId);
  const captain = mates.find((mate) => mate.id === ship.captain?.id);
  const hull = hullOf(ship);
  const money = vaultOf(ship);
  const space = usedSpace(ship);
  const cannon = CANNONS[build.cannon];
  const mastLabel = `${build.masts} ${MASTS[build.mast][build.masts === 1 ? 0 : 1]}`;
  const specs = {
    sails: SAILS[build.sail],
    masts: mastLabel,
    rudder: RUDDERS[build.rudder],
    decks: String(build.decks),
    wood: WOODS[build.wood].label,
    cannons: `${build.cannons} ${cannon.label}`,
  };

  // No acerto vale o maior: Espírito do capitão ou Destreza de quem atira.
  const aims = [captain?.spirit, character?.dexterity].filter((value) => value !== undefined);
  const aim = aims.length > 0 ? Math.max(...aims) : 0;
  const cannonBonus = cannon.bonus + aim + (me?.posts.includes('artilharia') ? GUNNER_BONUS : 0);
  const attack = (label: string, bonus: number) => {
    if (!roller) return;
    roller.roll(label, checkExpression(roller.checkDice, bonus, roller.mode));
    roller.setMode('normal');
  };

  const nameOf = (id: string) =>
    id === gmId ? 'Mestre' : firstName(ship.mates.find((mate) => mate.id === id)?.name ?? 'Alguém');
  const peopleAt = (post: (typeof SHIP_POSTS)[number]) => {
    const names = mates
      .filter((mate) => mate.posts.includes(post))
      .map((mate) => (mate.id === userId ? 'você' : firstName(mate.name)));
    const hired = ship.recruits?.posts[post] ?? 0;
    if (hired > 0) names.push(`${hired} ${hired === 1 ? 'tripulante' : 'tripulantes'}`);
    return names.length > 0 ? list.format(names) : 'Ninguém';
  };

  const weapon = (label: string, details: string, bonus: number, damage?: string) => (
    <div className="op-arma">
      <div>
        <b>{label}</b>
        <small>{details}</small>
      </div>
      <button
        type="button"
        className="op-bt op-forte op-rotulado"
        aria-label={`Atacar com ${label}`}
        onClick={() => attack(label, bonus)}
      >
        <small>Acerto</small>
        <span className="op-n">{formatNumber(bonus, true)}</span>
      </button>
      {damage && (
        <button
          type="button"
          className="op-bt op-rotulado"
          aria-label={`Rolar dano de ${label}`}
          onClick={() => roller?.roll(`${label}: dano`, damage)}
        >
          <small>Dano</small>
          <span className="op-n">{damage}</span>
        </button>
      )}
    </div>
  );

  const renderDialog = () => {
    switch (dialog?.kind) {
      case undefined:
        return null;
      case 'navio':
        return renderBuildDialog();
      case 'casco': {
        const apply = (amount: number) => {
          change((current, actor) => changeHull(current, actor, amount));
          close();
        };
        return (
          <AmountDialog
            theme={theme}
            title="Pontos de vida do navio"
            aside={`${formatNumber(hull)} de ${formatNumber(build.hull)}. A madeira já tira ${WOODS[build.wood].absorbs} de cada dano: digite o que sobrar.`}
            initial={10}
            first={{ label: 'Dano', run: (amount) => apply(-amount) }}
            second={{ label: 'Reparar', run: apply }}
            onClose={close}
          />
        );
      }
      case 'cofre': {
        const move = (amount: number) => {
          close();
          void services.ship
            .moveMoney(campaignId, (current, actor) => changeVault(current, actor, amount))
            // Sai do bolso só o que entrou no cofre, e vice-versa.
            .then((moved) => moved !== 0 && character?.onMoney(character.money - moved))
            .catch(failed);
        };
        return (
          <AmountDialog
            theme={theme}
            title="Cofre do bando"
            aside={character && `Você tem ${formatNumber(character.money)} Bellys`}
            initial={10_000}
            step={10_000}
            first={{
              label: 'Guardar',
              run: (amount) => move(character ? Math.min(amount, character.money) : amount),
              disabled: character !== undefined && character.money <= 0,
            }}
            second={{ label: 'Retirar', run: (amount) => move(-amount), disabled: money === 0 }}
            onClose={close}
          />
        );
      }
      case 'tripulantes':
        return (
          <ItemDialog
            theme={theme}
            title="Tripulantes contratados"
            field={RECRUITS_FIELD}
            item={{
              id: 'tripulantes',
              values: { total: ship.recruits?.total ?? 0, ...ship.recruits?.posts },
            }}
            onSave={(values) => {
              const count = (id: string) =>
                Math.max(0, Math.min(1000, Math.trunc(Number(values[id]) || 0)));
              const total = count('total');
              const at = (id: string) => Math.min(total, count(id));
              change((current, actor) =>
                setRecruits(current, actor, {
                  total,
                  posts: {
                    navegacao: at('navegacao'),
                    limpeza: at('limpeza'),
                    vigilancia: at('vigilancia'),
                    artilharia: at('artilharia'),
                    alimentacao: at('alimentacao'),
                  },
                }),
              );
              close();
            }}
            onClose={close}
          />
        );
      case 'item': {
        const { item } = dialog;
        return (
          <ItemDialog
            theme={theme}
            title="Item do cofre"
            field={ITEM_FIELD}
            item={item && { id: item.id, values: { nome: item.name, quantidade: item.amount } }}
            onSave={(values) => {
              const id = item?.id ?? crypto.randomUUID();
              const name = String(values.nome).trim().slice(0, 100);
              const amount = String(values.quantidade ?? '')
                .trim()
                .slice(0, 60);
              change((current, actor) => saveShipItem(current, actor, { id, name, amount }));
              close();
            }}
            onDelete={() => {
              if (item) change((current, actor) => removeShipItem(current, actor, item.id));
              close();
            }}
            onClose={close}
          />
        );
      }
      case 'comodo': {
        const { room } = dialog;
        const { label, benefit } = ROOMS[room];
        const amount = roomCount(ship, room);
        const fits = space + roomSpace(room) <= build.space;
        const set = (next: number) =>
          change((current, actor) => setRoom(current, actor, room, next));
        return (
          <Shell theme={theme} title={label} aside={benefit} onClose={close}>
            {commands && (
              <>
                <p className={cn(!fits && 'op-alerta')}>
                  O navio tem {amount}. Espaço usado: {space} de {build.space}.
                </p>
                <div className="op-dupla">
                  <button
                    type="button"
                    className="op-bt op-forte"
                    disabled={!fits}
                    onClick={() => set(amount + 1)}
                  >
                    Construir
                  </button>
                  <button
                    type="button"
                    className="op-bt"
                    disabled={amount === 0}
                    onClick={() => set(amount - 1)}
                  >
                    Tirar
                  </button>
                </div>
              </>
            )}
          </Shell>
        );
      }
      case 'pessoa': {
        const mate = mates.find(({ id }) => id === dialog.id);
        if (!mate) return null;
        const leads = mate.id === captain?.id;
        return (
          <Shell
            theme={theme}
            title={mate.name}
            aside="Só o capitão e o Mestre mudam a construção e os cômodos."
            onClose={close}
          >
            <div className="op-dupla">
              <button
                type="button"
                className="op-bt op-forte"
                onClick={() => {
                  change((current, actor) => appointCaptain(current, actor, leads ? null : mate));
                  close();
                }}
              >
                {leads ? 'Tirar do comando' : 'Tornar capitão'}
              </button>
              <button
                type="button"
                className="op-bt"
                onClick={() => {
                  change((current, actor) => dismissMate(current, actor, mate.id));
                  close();
                }}
              >
                Tirar do navio
              </button>
            </div>
          </Shell>
        );
      }
    }
  };

  const posts = SHIP_POSTS.filter((post) => post !== 'artilharia' || build.cannons > 0);
  const log = wholeLog ? ship.log : ship.log.slice(0, LOG_PREVIEW);
  return (
    <>
      <div className="op-navio-topo">
        <div>
          <h1 className="op-nome">{build.name}</h1>
          <p className="op-mudo">
            {build.crew ? `Navio do bando ${build.crew}` : 'Navio do bando'}, {aboardOf(ship)} de{' '}
            {capacityOf(ship, build)} a bordo
          </p>
          {!online && <p className="op-mudo">Sessão fechada: a mesa vê as mudanças na próxima.</p>}
        </div>
        {mates.length > 0 ? (
          <ul className="op-bordo" aria-label="A bordo">
            {mates.map((mate) => {
              const here = online?.has(mate.id);
              const text = (
                <>
                  <b>
                    {online && (
                      <i className={cn(here && 'op-online')} aria-hidden title="Na sessão" />
                    )}
                    {mate.name}
                    {here && <span className="sr-only"> (na sessão)</span>}
                  </b>
                  <small>
                    {[mate === captain && 'Capitão', mate.role, mate === me && 'você']
                      .filter(Boolean)
                      .join(', ')}
                  </small>
                </>
              );
              return (
                <li key={mate.id}>
                  {gm ? (
                    <button
                      type="button"
                      className="op-item"
                      onClick={() => setDialog({ kind: 'pessoa', id: mate.id })}
                    >
                      {text}
                    </button>
                  ) : (
                    text
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="op-mudo op-bordo-vazio">
            Cada personagem sobe a bordo quando o jogador abre a própria ficha.
          </p>
        )}
      </div>

      <div className="op-planta">
        <ShipPlan build={build} specs={specs} />
      </div>
      <dl className="op-specs">
        {(
          [
            ['Madeira', specs.wood],
            ['Mastros', specs.masts],
            ['Velas', specs.sails],
            ['Leme', specs.rudder],
            ['Deques', specs.decks],
            ['Canhões', specs.cannons],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="op-navio-grade">
        <Section
          title="Postos"
          action="Tripulantes contratados"
          onAction={() => setDialog({ kind: 'tripulantes' })}
        >
          <ul className="op-lista">
            {posts.map((post) => {
              const { people, needed, effect } = postStatus(ship, build, post);
              const mine = me?.posts.includes(post) ?? false;
              const full = !mine && (me?.posts.length ?? 0) >= postLimitOf(ship, userId);
              return (
                <li key={post} className={cn('op-posto', gm && 'op-posto-lido')}>
                  <div className="op-posto-nome">
                    <b>{POSTS[post]}</b>
                    <small>{peopleAt(post)}</small>
                  </div>
                  <span className={effect ? 'op-alerta' : 'op-mudo'}>{effect ?? 'Completo'}</span>
                  <span className="op-n">
                    {people} de {needed}
                  </span>
                  {!gm && (
                    <button
                      type="button"
                      className="op-bt"
                      aria-label={`${mine ? 'Sair de' : 'Assumir'} ${POSTS[post]}`}
                      disabled={full}
                      title={full ? 'Você já está em todas as funções que pode ter' : undefined}
                      onClick={() => change((current, actor) => togglePost(current, actor, post))}
                    >
                      {mine ? 'Sair' : 'Assumir'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>

        <Section
          title="Casco"
          aside={SIZES[build.size].label}
          action={commands ? 'Editar navio' : undefined}
          onAction={() => setDialog({ kind: 'navio' })}
        >
          <button
            type="button"
            className="op-vital op-casco"
            style={{ '--op-barra': '#a8703f' } as CSSProperties}
            aria-label={`Pontos de vida do navio: ${hull} de ${build.hull}. Alterar`}
            onClick={() => setDialog({ kind: 'casco' })}
          >
            <span className="op-sub">Pontos de vida</span>
            <span className="op-vital-valor">
              <b>{formatNumber(hull)}</b>
              <span>/ {formatNumber(build.hull)}</span>
              <i>Alterar</i>
            </span>
            <span className="op-trilho">
              <span style={{ width: `${(hull / build.hull) * 100}%` }} />
            </span>
          </button>
          <dl className="op-casco-numeros">
            {(
              [
                ['CR', armorOf(build)],
                ['Reduz do dano', WOODS[build.wood].absorbs],
                ['Nós', formatNumber(build.speed)],
                ['Por turno', `${formatNumber(metersOf(build))} m`],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className="op-n">{value}</dd>
              </div>
            ))}
          </dl>
          {build.cannons > 0 &&
            weapon(
              `Canhão ${cannon.label}`,
              `Alcance de ${cannon.range} m, ${cannon.powder} ${cannon.powder === 1 ? 'pacote' : 'pacotes'} de pólvora por tiro`,
              cannonBonus,
            )}
          {build.harpoons > 0 &&
            weapon(
              'Lançador de arpão',
              `${build.harpoons} a bordo, alcance de ${HARPOON.range} m`,
              HARPOON.bonus + aim,
              HARPOON.damage,
            )}
        </Section>

        <Section title="Cômodos" aside={`${space} de ${build.space}`}>
          <ul className="op-comodos">
            {SHIP_ROOMS.map((room) => {
              const amount = roomCount(ship, room);
              return (
                <li key={room}>
                  <button
                    type="button"
                    className={cn(amount > 0 && 'op-construido')}
                    aria-label={`${ROOMS[room].label}: ${amount || 'nenhum'}`}
                    onClick={() => setDialog({ kind: 'comodo', room })}
                  >
                    <Mark on={amount > 0} />
                    {ROOMS[room].label}
                    {amount > 1 && ` ×${amount}`}
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section
          title="Cofre do bando"
          action="Adicionar item ao cofre"
          onAction={() => setDialog({ kind: 'item', item: null })}
        >
          <div className="op-linha op-cofre">
            <span className="op-n">
              <BellySign />
              {formatNumber(money)}
            </span>
            <button type="button" className="op-bt" onClick={() => setDialog({ kind: 'cofre' })}>
              Movimentar
            </button>
          </div>
          <ul className="op-lista">
            {shipItems(ship).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="op-item op-linha"
                  onClick={() => setDialog({ kind: 'item', item })}
                >
                  <b>{item.name}</b>
                  {item.amount && <span>{item.amount}</span>}
                </button>
              </li>
            ))}
          </ul>
        </Section>

        {ship.log.length > 0 && (
          <Section title="Registro" className="op-todo">
            <ul className="op-lista">
              {log.map((line) => (
                <li key={line.id}>
                  <b>{nameOf(line.by)}</b>{' '}
                  <span className="op-mudo">
                    <LogText line={line} />
                  </span>
                </li>
              ))}
            </ul>
            {ship.log.length > LOG_PREVIEW && (
              <button type="button" className="op-link" onClick={() => setWholeLog(!wholeLog)}>
                {wholeLog ? 'Mostrar menos' : 'Mostrar mais'}
              </button>
            )}
          </Section>
        )}
      </div>
      {renderDialog()}
    </>
  );
}
