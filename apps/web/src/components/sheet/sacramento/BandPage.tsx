import {
  changeVault,
  removeShipItem,
  type Creature,
  type Ship,
  type ShipActor,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { toast } from 'sonner';
import { useDeviceId } from '@/components/use-device';
import { useServices } from '@/app/services-context';
import {
  boonOfAlly,
  BOONS,
  campChange,
  chargeBand,
  COSTS,
  freeService,
  giveHelp,
  helperSays,
  LEVEL_MAX,
  NEW_HELPER,
  PEOPLE_MAX,
  placeForHelper,
  readBand,
  removeHelper,
  saveArsenal,
  saveHelper,
  setBand,
  setStock,
  stockName,
  STOCKS,
  whyNot,
  type Band,
  type Helper,
} from './band';
import { useSac } from './context';
import { readNpc } from './npc';
import { Block, Labeled, NumberInput, Paper, Pick, Stepper, TextInput, Window } from './parts';
import { ALLY_GIVES } from './rules';

type Change = (ship: Ship, actor: ShipActor) => Ship;

/** O bando de uma campanha, ao vivo, e como mudá-lo. */
export function useBand(campaignId: string) {
  const { ship: ships } = useServices();
  const ship = useLiveQuery(() => ships.get(campaignId), [ships, campaignId]);
  return {
    ship,
    band: ship && readBand(ship),
    change: (next: Change) => {
      void ships.change(campaignId, next).catch((error: unknown) => {
        console.error('Falha ao mudar o bando', error);
        toast.error('Não deu para guardar a mudança do bando.');
      });
    },
  };
}

/** O bando dentro da ficha de quem joga: usar os serviços muda a própria ficha. */
export function BandPage() {
  const { campaignId, character, update, newId, say, rename } = useSac();
  const me = useDeviceId();
  if (!campaignId)
    return (
      <div className="tela">
        <Paper label="Bando">
          <h2>Bando</h2>
          <p>
            O bando é da campanha: a base, os estoques e a gente que ajuda. Entre em uma campanha
            com esta ficha para ver o seu.
          </p>
        </Paper>
      </div>
    );
  return (
    <BandBoard
      campaignId={campaignId}
      {...(rename &&
        me && {
          mine: {
            userId: me,
            pocket: character.money,
            pay: (amount) =>
              update('Dinheiro do bando', (now) => {
                now.money = Math.max(0, now.money - amount);
              }),
            why: (helper, band) =>
              whyNot(helper, band, character, band.mates.find(({ id }) => id === me)?.used ?? ''),
            has: (helper) => character.allies.some(({ id }) => id === `bando-${helper.id}`),
            take: (helper) => {
              update(`Ajuda de ${helper.name}`, (now) => giveHelp(helper, now, newId));
              say(`${helper.name}: ${helperSays(helper) || 'combinado com o Juiz'}.`);
            },
          },
        })}
    />
  );
}

interface Mine {
  userId: string;
  /** Réis no bolso da ficha. */
  pocket: number;
  pay: (amount: number) => void;
  why: (helper: Helper, band: Band) => string;
  /** A ajuda já está somando na ficha. */
  has: (helper: Helper) => boolean;
  take: (helper: Helper) => void;
}

export function BandBoard({
  campaignId,
  mine,
  npcs = [],
}: {
  campaignId: string;
  /** Sem ele (o Juiz), ninguém usa serviços daqui. */
  mine?: Mine;
  /** Fichas de NPC que podem entrar no bando. */
  npcs?: readonly Creature[];
}) {
  const { ship, band, change } = useBand(campaignId);
  const [editing, setEditing] = useState<Helper | null>(null);
  if (!ship || !band) return null;
  const camp = (
    <button
      type="button"
      className={`bt ${band.resting ? '' : 'cmp'}`}
      onClick={() => change(campChange)}
    >
      {band.resting ? 'Voltar para a estrada' : 'Montar acampamento'}
    </button>
  );
  return (
    <>
      <div className="mont">
        <div className="col">
          <Paper dark label="O bando">
            <TextInput
              className="letra bnd"
              aria-label="Nome do bando"
              placeholder="Nome do bando"
              maxLength={80}
              value={band.name}
              onChange={(nome) => change(setBand({ nome }))}
            />
            <TextInput
              aria-label="Onde está a base"
              placeholder="Onde fica a base"
              maxLength={120}
              value={band.place}
              onChange={(lugar) => change(setBand({ lugar }))}
            />
            <div className="nvb">
              <b>Nv {band.level}</b>
              <Stepper
                label="nível do bando"
                value={band.level}
                min={1}
                max={LEVEL_MAX}
                onChange={(nivel) => change(setBand({ nivel }))}
              />
            </div>
            <Block title={band.resting ? 'Fase de Bando' : 'Na estrada'} end={camp}>
              <p role="status">
                {band.resting
                  ? 'O bando descansa. Cada pessoa escolhe um serviço da gente do bando.'
                  : 'Monte acampamento para descansar e usar os serviços.'}
              </p>
              <ul className="gte">
                {band.mates.map((mate) => (
                  <li key={mate.id}>
                    <span>
                      <b>{mate.name}</b> {mate.role}
                    </span>
                    {band.resting &&
                      (mate.used ? (
                        <button
                          type="button"
                          className="lk"
                          aria-label={`Devolver o serviço de ${mate.name}`}
                          onClick={() => change(freeService(mate.id))}
                        >
                          Usou {mate.used}
                        </button>
                      ) : (
                        <span>Falta escolher</span>
                      ))}
                  </li>
                ))}
              </ul>
              {band.mates.length === 0 && (
                <p>Quem abrir a ficha nesta campanha aparece aqui sozinho.</p>
              )}
            </Block>
          </Paper>
          <Money band={band} mine={mine} change={change} />
        </div>
        <Paper label="Gente e melhorias">
          <div className="sub">
            <h2>Gente e melhorias</h2>
            <button
              type="button"
              className="bt cmp"
              disabled={band.helpers.length >= PEOPLE_MAX}
              onClick={() =>
                setEditing({
                  ...NEW_HELPER,
                  id: placeForHelper(ship, () => crypto.randomUUID()),
                })
              }
            >
              Somar alguém
            </button>
          </div>
          {band.helpers.length === 0 && (
            <p>
              Cozinheiro, médico, quem faz dinamite: cada pessoa ajuda de um jeito e pode cobrar por
              isso. Uma melhoria da base também entra aqui.
            </p>
          )}
          {band.helpers.map((helper) => {
            const why = mine?.why(helper, band) ?? '';
            const on = mine?.has(helper) === true;
            const says = helperSays(helper);
            return (
              <article key={helper.id} className="ajd" aria-label={helper.name}>
                <div>
                  <h3>{helper.name}</h3>
                  <span>
                    {[helper.role, helper.always && 'vale sempre'].filter(Boolean).join(', ')}
                  </span>
                </div>
                {says && <p className="faz">{says}.</p>}
                {helper.text && <p>{helper.text}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  {mine && !(helper.always && helper.boon === 'livre') && (
                    <button
                      type="button"
                      className="bt cmp"
                      disabled={why !== '' || (helper.always && on)}
                      onClick={() => {
                        change(chargeBand(helper));
                        mine.take(helper);
                      }}
                    >
                      {on && helper.always
                        ? 'Já soma na sua ficha'
                        : why || (helper.always ? 'Somar na minha ficha' : `Usar ${helper.name}`)}
                    </button>
                  )}
                  <button
                    type="button"
                    className="lk"
                    aria-label={`Editar ${helper.name}`}
                    onClick={() => setEditing(helper)}
                  >
                    Editar
                  </button>
                </div>
              </article>
            );
          })}
        </Paper>
        <Supplies band={band} change={change} />
      </div>
      {editing && (
        <HelperEditor
          from={editing}
          npcs={npcs}
          onClose={() => setEditing(null)}
          onSave={(helper) => change(saveHelper(helper))}
          onRemove={
            band.helpers.some(({ id }) => id === editing.id)
              ? () => change(removeHelper(editing.id))
              : undefined
          }
        />
      )}
    </>
  );
}

function Money({
  band,
  mine,
  change,
}: {
  band: Band;
  mine: Mine | undefined;
  change: (next: Change) => void;
}) {
  const [amount, setAmount] = useState(10);
  const move = (sign: 1 | -1) => {
    change((ship, actor) => changeVault(ship, actor, sign * amount));
    mine?.pay(sign * amount);
  };
  return (
    <Paper label="Dinheiro do bando">
      <h2>Dinheiro</h2>
      <p className="cxa">R$ {band.money.toLocaleString('pt-BR')}</p>
      {mine && <p>No seu bolso: R$ {mine.pocket.toLocaleString('pt-BR')}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <NumberInput
          label="Quanto dinheiro"
          className="!w-24"
          value={amount}
          max={999_999}
          onChange={(next) => setAmount(Math.trunc(next))}
        />
        <button
          type="button"
          className="bt cmp"
          disabled={amount === 0 || (mine !== undefined && mine.pocket < amount)}
          onClick={() => move(1)}
        >
          Guardar
        </button>
        <button
          type="button"
          className="bt"
          disabled={amount === 0 || band.money < amount}
          onClick={() => move(-1)}
        >
          Retirar
        </button>
      </div>
    </Paper>
  );
}

function Supplies({ band, change }: { band: Band; change: (next: Change) => void }) {
  const [name, setName] = useState('');
  return (
    <Paper label="Estoque e arsenal">
      <h2>Estoque</h2>
      {STOCKS.map(([id, label]) => {
        const amount = band.stocks[id];
        const level = stockName(amount, band.room);
        return (
          <div key={id} className="etq" data-nivel={level}>
            <h3>{label}</h3>
            <Stepper
              label={label}
              value={amount}
              max={Math.max(band.room, amount)}
              onChange={(next) => change(setStock(id, next))}
            />
            <div
              className="brr"
              role="meter"
              aria-label={`Estoque de ${label}`}
              aria-valuemin={0}
              aria-valuemax={band.room}
              aria-valuenow={Math.min(amount, band.room)}
              aria-valuetext={`${level}, ${amount} de ${band.room}`}
            >
              <i style={{ width: `${Math.min(100, (amount / band.room) * 100)}%` }} />
            </div>
            <span>
              {level} ({amount}/{band.room})
            </span>
          </div>
        );
      })}
      <div className="flex items-center justify-between gap-3">
        <span>Quanto cabe em cada um</span>
        <NumberInput
          label="Quanto cabe em cada estoque"
          className="!w-20"
          value={band.room}
          min={1}
          max={999}
          onChange={(espaco) => change(setBand({ espaco: Math.trunc(espaco) }))}
        />
      </div>
      <Block title="Arsenal do bando">
        {band.arsenal.map((item) => (
          <div key={item.id} className="ars">
            <TextInput
              className="!w-14 text-center"
              aria-label={`Quantidade de ${item.name}`}
              maxLength={20}
              value={item.amount}
              onChange={(amount) => change(saveArsenal({ ...item, amount }))}
            />
            <b>{item.name}</b>
            <button
              type="button"
              className="x"
              aria-label={`Tirar ${item.name} do arsenal`}
              onClick={() => change((ship, actor) => removeShipItem(ship, actor, item.id))}
            >
              ×
            </button>
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            // "3 dinamites": o número da frente é a quantidade.
            const [, amount = '1', what = ''] = /^(?:(\d+)[x×]?\s+)?(.+)$/i.exec(name.trim()) ?? [];
            if (!what) return;
            change(saveArsenal({ id: crypto.randomUUID(), name: what.slice(0, 100), amount }));
            setName('');
          }}
        >
          <input
            type="text"
            aria-label="Novo item do arsenal"
            placeholder="3 dinamites"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="bt" disabled={!name.trim()}>
            Pôr
          </button>
        </form>
      </Block>
    </Paper>
  );
}

function HelperEditor({
  from,
  npcs,
  onClose,
  onSave,
  onRemove,
}: {
  from: Helper;
  npcs: readonly Creature[];
  onClose: () => void;
  onSave: (helper: Helper) => void;
  onRemove: (() => void) | undefined;
}) {
  const [helper, setHelper] = useState(from);
  const set = (next: Partial<Helper>) => setHelper((now) => ({ ...now, ...next }));
  const { boon, cost } = helper;
  return (
    <Window
      title={onRemove ? helper.name || from.name : 'Alguém para o bando'}
      width={620}
      onClose={onClose}
      footer={
        <>
          {onRemove && (
            <button
              type="button"
              className="bt"
              onClick={() => {
                onRemove();
                onClose();
              }}
            >
              Tirar do bando
            </button>
          )}
          <button
            type="button"
            className="bt cmp"
            disabled={!helper.name.trim()}
            onClick={() => {
              onSave({ ...helper, name: helper.name.trim() });
              onClose();
            }}
          >
            Salvar
          </button>
        </>
      }
    >
      <div className="grid gap-3">
        {!onRemove && npcs.length > 0 && (
          <Labeled label="Começar de um NPC">
            <Pick
              label="Começar de um NPC"
              value=""
              options={[
                ['', 'Escolha uma ficha'],
                ...npcs.map((one) => [one.id, one.name] as const),
              ]}
              onChange={(id) => {
                const found = npcs.find((one) => one.id === id);
                if (!found) return;
                const npc = readNpc(found);
                set({
                  name: npc.name,
                  text: [npc.ally, npc.wants && `Quer: ${npc.wants}`].filter(Boolean).join('\n'),
                  ...boonOfAlly(npc.ally),
                });
              }}
            />
          </Labeled>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Labeled label="Nome">
            <input
              type="text"
              maxLength={80}
              placeholder="Mirília"
              value={helper.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          </Labeled>
          <Labeled label="O que faz no bando">
            <input
              type="text"
              maxLength={80}
              placeholder="Cozinheira"
              value={helper.role}
              onChange={(event) => set({ role: event.target.value })}
            />
          </Labeled>
        </div>
        <Labeled label="Como ajuda">
          <Pick
            label="Como ajuda"
            value={boon}
            options={BOONS}
            onChange={(next) => set({ boon: next })}
          />
        </Labeled>
        {boon !== 'livre' && (
          <div className="flex flex-wrap items-center gap-3">
            <Stepper
              label="quanto ajuda"
              value={helper.amount}
              min={1}
              max={9}
              onChange={(amount) => set({ amount })}
            />
            {boon === 'soma' && (
              <Pick
                label="Onde soma"
                value={helper.gives}
                options={ALLY_GIVES}
                onChange={(gives) => set({ gives })}
              />
            )}
            {boon === 'item' && (
              <input
                type="text"
                aria-label="Item que dá"
                placeholder="Banana de dinamite"
                className="!w-auto flex-1"
                maxLength={80}
                value={helper.gift}
                onChange={(event) => set({ gift: event.target.value })}
              />
            )}
          </div>
        )}
        <Labeled label="Quanto custa">
          <Pick
            label="Quanto custa"
            value={cost}
            options={COSTS}
            onChange={(next) => set({ cost: next })}
          />
        </Labeled>
        {cost === 'item' ? (
          <input
            type="text"
            aria-label="Item que cobra"
            placeholder="Unguento"
            maxLength={80}
            value={helper.fee}
            onChange={(event) => set({ fee: event.target.value })}
          />
        ) : (
          cost !== '' && (
            <NumberInput
              label="Preço"
              className="!w-28"
              value={helper.price}
              min={1}
              max={99_999}
              onChange={(price) => set({ price: Math.trunc(price) })}
            />
          )
        )}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={helper.always}
            onChange={(event) => set({ always: event.target.checked })}
          />
          Vale sempre, sem gastar o serviço da fase
        </label>
        <Labeled label="Anotações">
          <textarea
            rows={3}
            maxLength={600}
            value={helper.text}
            onChange={(event) => set({ text: event.target.value })}
          />
        </Labeled>
      </div>
    </Window>
  );
}
