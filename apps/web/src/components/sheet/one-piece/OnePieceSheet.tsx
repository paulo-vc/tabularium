import {
  boardShip,
  checkExpression,
  defaultValue,
  parseDice,
  PORTRAIT_LARGE_SIDE,
  type CompiledTemplate,
  type DerivedValues,
  type FieldOf,
  type FieldValue,
  type ListItem,
  type ListItemFieldDef,
  type Portrait,
  type PrimitiveValue,
  type SheetValues,
} from '@tabula/domain';
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { BonusesButton, type BonusEditor } from '../Bonuses';
import { formatNumber } from '../format';
import { RollContext } from '../roll-context';
import { useDraft } from '../use-draft';
import { BellySign, DevilFruit, Engraving } from './OnePieceArt';
import { FieldsDialog, ItemDialog, RestDialog, ThemeDialog, VitalDialog } from './OnePieceDialogs';
import { Folio, Mark, Section } from './parts';
import {
  ABILITIES,
  computedOf,
  energyFromLongRest,
  EXHAUSTION,
  exhaustionOf,
  HAKI,
  itemNumber,
  itemText,
  listOf,
  longRest,
  numberOf,
  PROFESSION_RANKS,
  resourceOf,
  SKILLS,
  speedOf,
  textOf,
  type HakiId,
  type VitalId,
} from './rules';
import { ShipPanel } from './ShipPanel';

type Side = 'ficha' | 'poderes' | 'pirata' | 'navio' | 'anotacoes';

type OpenDialog =
  | { kind: 'recurso'; id: VitalId }
  | { kind: 'descanso' }
  | { kind: 'tema' }
  | { kind: 'campos'; title: string; ids: readonly string[] }
  | {
      kind: 'item';
      title: string;
      list: string;
      item: ListItem | null;
      preset?: ListItem['values'];
    };

const VITAL_COLORS: Record<VitalId, string> = { pv: '#c8412d', pe: '#c79a3b', pu: '#8f78bf' };
const VITAL_LABELS: Record<VitalId, string> = {
  pv: 'Pontos de vida',
  pe: 'Pontos de energia',
  pu: 'Pontos de usuário',
};
const MODE_LABELS = { normal: 'Normal', vantagem: 'Vantagem', desvantagem: 'Desvantagem' } as const;
const ACCEPT = 'image/png,image/jpeg,image/webp';

function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  );
}

export function OnePieceSheet({
  sheetId,
  sheetName,
  onRename,
  portrait,
  compiled,
  values,
  derived,
  onChange,
  newItemId,
  bonusEditor,
  notes,
  table,
}: {
  sheetId: string;
  sheetName: string;
  onRename: (next: string) => void;
  portrait: Portrait | undefined;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
  bonusEditor: BonusEditor;
  notes: ReactNode;
  /** A campanha em que o personagem joga: com ela, a ficha mostra o navio do bando. */
  table?: { campaignId: string; gmId: string; userId: string } | undefined;
}) {
  const roller = useContext(RollContext);
  const { session, ship } = useServices();
  const [side, setSide] = useState<Side>('ficha');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const tabs = useRef<HTMLDivElement>(null);

  const theme = textOf(values, 'tema') || 'mar';
  const level = numberOf(values, 'nivel', 1);
  const exhaustion = exhaustionOf(values);
  const calc = (id: string) => computedOf(derived, id);
  const vitals = {
    pv: resourceOf(values, derived, 'pv'),
    pe: resourceOf(values, derived, 'pe'),
    pu: resourceOf(values, derived, 'pu'),
  };
  const hasFruit = !['', 'nenhuma'].includes(textOf(values, 'akuma_tipo')) || vitals.pu.max > 0;

  const optionLabel = (fieldId: string) => {
    const field = compiled.fieldsById.get(fieldId);
    if (field?.type !== 'select') return '';
    return field.options.find((option) => option.value === textOf(values, fieldId))?.label ?? '';
  };

  // O personagem sobe no navio da campanha, e o bando vê o nome e a profissão dele.
  const campaignId = table?.campaignId;
  const role = optionLabel('profissao');
  const spirit = calc('esp_mod');
  useEffect(() => {
    if (!campaignId) return;
    void ship
      .change(campaignId, (current, actor) =>
        boardShip(current, actor, { name: sheetName, role, spirit }),
      )
      .catch((error: unknown) => console.error('Falha ao subir no navio', error));
  }, [ship, campaignId, sheetName, role, spirit]);

  // ---------- Rolagens ----------

  const check = (label: string, modifier: number) => {
    if (!roller) return;
    roller.roll(label, checkExpression(roller.checkDice, modifier, roller.mode));
    roller.setMode('normal');
  };
  const validDice = (expression: string) =>
    expression.trim() !== '' && parseDice(expression, roller?.dice).ok;
  const diceButton = (label: string, expression: string, caption: string) =>
    validDice(expression) && (
      <button
        type="button"
        className="op-bt op-rotulado"
        aria-label={`Rolar ${caption.toLowerCase()} de ${label}`}
        onClick={() => roller?.roll(`${label}: ${caption.toLowerCase()}`, expression)}
      >
        <small>{caption}</small>
        <span className="op-n">{expression}</span>
      </button>
    );

  // ---------- Listas ----------

  const editItem = (
    title: string,
    list: string,
    item: ListItem | null,
    preset?: ListItem['values'],
  ) => setDialog({ kind: 'item', title, list, item, ...(preset && { preset }) });
  const editFields = (title: string, ids: readonly string[]) =>
    setDialog({ kind: 'campos', title, ids });

  /** Lista de nome e descrição: cada linha abre a edição. */
  const textList = (list: string, title: string) => {
    const items = listOf(values, list);
    return (
      <ul className="op-lista">
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" className="op-item" onClick={() => editItem(title, list, item)}>
              <b>{itemText(item, 'nome')}</b>
              {itemText(item, 'descricao') && <span>{itemText(item, 'descricao')}</span>}
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="op-mudo">Nada ainda</li>}
      </ul>
    );
  };

  // ---------- Partes ----------

  const vital = (id: VitalId) => {
    const { value, max } = vitals[id];
    const percent = max > 0 ? Math.max(0, Math.min(100, (value.current / max) * 100)) : 0;
    return (
      <button
        type="button"
        className="op-vital"
        style={{ '--op-barra': VITAL_COLORS[id] } as CSSProperties}
        aria-label={`${VITAL_LABELS[id]}: ${value.current} de ${max}. Alterar`}
        onClick={() => setDialog({ kind: 'recurso', id })}
      >
        <span className="op-sub">{VITAL_LABELS[id]}</span>
        <span className="op-vital-valor">
          <b>{formatNumber(value.current)}</b>
          <span>
            / {formatNumber(max)}
            {value.temp ? ` e ${formatNumber(value.temp)} temp.` : ''}
          </span>
          <i>Alterar</i>
        </span>
        <span className="op-trilho">
          <span style={{ width: `${percent}%` }} />
        </span>
      </button>
    );
  };

  const techniques = (source: 'estilo' | 'fruta') => {
    const id: VitalId = source === 'estilo' ? 'pe' : 'pu';
    const unit = id.toUpperCase();
    const attack = calc(source === 'estilo' ? 'ataque_tecnica' : 'ataque_usuario');
    const items = listOf(values, 'tecnicas')
      .filter((item) => (itemText(item, 'fonte') || 'estilo') === source)
      .sort((a, b) => gradeOf(a) - gradeOf(b));
    const use = (item: ListItem) => {
      const name = itemText(item, 'nome');
      const cost = itemNumber(item, 'custo');
      const { value } = vitals[id];
      const left = value.current - cost;
      if (cost > 0) onChange(id, { ...value, current: left });
      if (item.values.ataque === true) check(name, attack);
      else toast(`${name}: ${cost} ${unit}`, { description: `Restam ${left} ${unit}` });
    };
    return (
      <ul className="op-lista">
        {items.map((item) => {
          const name = itemText(item, 'nome');
          const cost = itemNumber(item, 'custo');
          const grade = gradeOf(item);
          return (
            <li key={item.id} className="op-tecnica">
              <span className={cn('op-n op-grau', grade === 0 && 'op-grau-aux')}>
                {grade === 0 ? 'Aux.' : `${grade}º`}
              </span>
              <button
                type="button"
                className="op-item"
                onClick={() => editItem('Técnica', 'tecnicas', item)}
              >
                <b>{name}</b>
                {itemText(item, 'descricao') && <span>{itemText(item, 'descricao')}</span>}
                {itemText(item, 'uso') && <small>{itemText(item, 'uso')}</small>}
              </button>
              <div className="op-acoes">
                <button
                  type="button"
                  className="op-bt op-forte op-rotulado"
                  aria-label={`Usar ${name}, ${cost} ${unit}`}
                  disabled={vitals[id].value.current < cost}
                  onClick={() => use(item)}
                >
                  <small>Usar</small>
                  <span className="op-n">
                    {cost} {unit}
                  </span>
                </button>
                {diceButton(name, itemText(item, 'dados'), 'Dados')}
              </div>
            </li>
          );
        })}
        {items.length === 0 && <li className="op-mudo">Nenhuma técnica ainda</li>}
      </ul>
    );
  };

  const haki = (id: HakiId) => {
    const { name, traits } = HAKI[id];
    const points = Math.max(0, Math.min(traits.length, numberOf(values, id)));
    const next = traits[points];
    return (
      <div>
        <div className="op-linha">
          <h3>{name}</h3>
          <span className="op-n">
            {points} de {traits.length}
          </span>
        </div>
        <div className="op-escala" role="group" aria-label={`Haki: ${name}`}>
          {traits.map((trait, index) => (
            <button
              key={trait}
              type="button"
              aria-pressed={index < points}
              aria-label={`Ponto ${index + 1}: ${trait}`}
              title={trait}
              onClick={() => onChange(id, points === index + 1 ? index : index + 1)}
            />
          ))}
        </div>
        <ul className="op-lista">
          {traits.slice(0, points).map((trait) => (
            <li key={trait}>{trait}</li>
          ))}
          {next && <li className="op-mudo">Próximo: {next}</li>}
        </ul>
      </div>
    );
  };

  const numbers = (pairs: readonly (readonly [string, number, boolean])[]) => (
    <div className="op-numeros">
      {pairs.map(([label, value, signed]) => (
        <span key={label}>
          {label} <b className="op-n">{formatNumber(value, signed)}</b>
        </span>
      ))}
    </div>
  );

  // ---------- Lados ----------

  const front = (
    <div className="op-frente">
      <div className="op-esquerda">
        <Poster
          sheetId={sheetId}
          name={sheetName}
          portrait={portrait}
          epithet={textOf(values, 'epiteto')}
          bounty={numberOf(values, 'recompensa')}
          role={textOf(values, 'funcao')}
          crew={textOf(values, 'bando')}
          onRename={onRename}
        />
        <div className="op-identidade">
          <dl className="op-pares">
            <Pair label="Estilo de combate">
              {[optionLabel('estilo'), `nível ${level}`].filter(Boolean).join(', ')}
            </Pair>
            <Pair label="Raça">{optionLabel('raca')}</Pair>
            <Pair label="Profissão">{optionLabel('profissao')}</Pair>
            <Pair label="Experiência">
              {formatNumber(numberOf(values, 'xp'))} de {formatNumber(calc('xp_proximo'))}
            </Pair>
          </dl>
          <button
            type="button"
            className="op-link"
            onClick={() =>
              editFields('Personagem', [
                'epiteto',
                'recompensa',
                'bando',
                'funcao',
                'estilo',
                'nivel',
                'xp',
                'raca',
                'profissao',
              ])
            }
          >
            Editar personagem
          </button>
        </div>
      </div>
      <div className="op-direita">
        <div className={cn('op-recursos', !hasFruit && 'op-sem-fruta')}>
          {vital('pv')}
          {vital('pe')}
          {hasFruit && vital('pu')}
        </div>
        <div className="op-estado">
          <div>
            <span className="op-rotulo">Resistência (CR)</span>
            <span className="op-n">{calc('cr')}</span>
          </div>
          <div>
            <span className="op-rotulo">Iniciativa</span>
            <button
              type="button"
              className="op-n"
              aria-label="Rolar Iniciativa"
              onClick={() => check('Iniciativa', calc('iniciativa'))}
            >
              {formatNumber(calc('iniciativa'), true)}
            </button>
          </div>
          <div>
            <span className="op-rotulo">Deslocamento</span>
            <span className="op-n">{formatNumber(speedOf(values))} m</span>
          </div>
          <div>
            <span className="op-rotulo">Proficiência</span>
            <span className="op-n">{formatNumber(calc('proficiencia'), true)}</span>
          </div>
          <div>
            <span className="op-rotulo">Exaustão</span>
            <div className="op-marcas" role="group" aria-label="Exaustão">
              {EXHAUSTION.slice(1).map((effect, index) => (
                <button
                  key={effect}
                  type="button"
                  aria-pressed={index < exhaustion}
                  aria-label={`Exaustão ${index + 1}: ${effect}`}
                  title={effect}
                  onClick={() => onChange('exaustao', exhaustion === index + 1 ? index : index + 1)}
                />
              ))}
            </div>
            <small>{EXHAUSTION[exhaustion]}</small>
          </div>
          <div className="op-estado-acoes">
            <button type="button" className="op-bt" onClick={() => setDialog({ kind: 'descanso' })}>
              Descansar
            </button>
            <button
              type="button"
              className="op-link"
              aria-label="Editar combate"
              onClick={() =>
                editFields('Combate', [
                  'cr_bonus',
                  'iniciativa_bonus',
                  'deslocamento',
                  'pe_bonus',
                  'pu_bonus',
                  'condicoes',
                ])
              }
            >
              Editar
            </button>
          </div>
          <Conditions compiled={compiled} values={values} />
        </div>
        <div className="op-habilidades">
          {ABILITIES.map(([id, label]) => (
            <div key={id}>
              <h3>
                {label} <span>{numberOf(values, id, 10)}</span>
              </h3>
              <button
                type="button"
                className="op-n op-mod"
                aria-label={`Rolar ${label}`}
                onClick={() => check(label, calc(`${id}_mod`))}
              >
                {formatNumber(calc(`${id}_mod`), true)}
              </button>
              <button
                type="button"
                className="op-resistencia"
                aria-label={`Rolar Resistência de ${label}`}
                onClick={() => check(`Resistência de ${label}`, calc(`res_${id}`))}
              >
                <Mark on={values[`prof_res_${id}`] === true} />
                Resistência <span className="op-n">{formatNumber(calc(`res_${id}`), true)}</span>
              </button>
            </div>
          ))}
          <button
            type="button"
            className="op-link"
            onClick={() =>
              editFields('Habilidades', [
                ...ABILITIES.map(([id]) => id),
                ...ABILITIES.map(([id]) => `prof_res_${id}`),
              ])
            }
          >
            Editar habilidades
          </button>
        </div>
        <div className="op-metades">
          <Section
            title="Ataques"
            className="op-ataques"
            action="Adicionar ataque"
            onAction={() => editItem('Ataque', 'ataques', null)}
          >
            <ul className="op-lista">
              {listOf(values, 'ataques').map((item) => {
                const name = itemText(item, 'nome');
                const bonus = itemNumber(item, 'bonus');
                return (
                  <li key={item.id} className="op-ataque">
                    <button
                      type="button"
                      className="op-item"
                      onClick={() => editItem('Ataque', 'ataques', item)}
                    >
                      <b>{name}</b>
                      <small>{itemText(item, 'detalhe')}</small>
                    </button>
                    <button
                      type="button"
                      className="op-bt op-forte op-rotulado"
                      aria-label={`Atacar com ${name}`}
                      onClick={() => check(name, bonus)}
                    >
                      <small>Acerto</small>
                      <span className="op-n">{formatNumber(bonus, true)}</span>
                    </button>
                    {diceButton(name, itemText(item, 'dano'), 'Dano')}
                  </li>
                );
              })}
              {listOf(values, 'ataques').length === 0 && (
                <li className="op-mudo">Nenhum ataque ainda</li>
              )}
            </ul>
          </Section>
          <Section
            title="Perícias"
            className="op-pericias-secao"
            aside={`Percepção passiva ${calc('percepcao_passiva')}`}
            action="Editar perícias"
            onAction={() =>
              editFields(
                'Perícias treinadas',
                SKILLS.map(([id]) => `prof_${id}`),
              )
            }
          >
            <div className="op-pericias">
              {SKILLS.map(([id, label]) => {
                const trained = values[`prof_${id}`] === true;
                return (
                  <button
                    key={id}
                    type="button"
                    className={cn(trained && 'op-treinada')}
                    aria-label={`Rolar ${label}`}
                    onClick={() => check(label, calc(id))}
                  >
                    <Mark on={trained} />
                    {label}
                    <span className="op-n">{formatNumber(calc(id), true)}</span>
                  </button>
                );
              })}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );

  const powers = (
    <div className="op-grade">
      <Section
        title="Estilo de combate"
        aside={optionLabel('estilo')}
        action="Editar estilo de combate"
        onAction={() => editFields('Estilo de combate', ['estilo', 'atributo_tecnica', 'pe_bonus'])}
      >
        {numbers([
          ['CD', calc('cd_tecnica'), false],
          ['Ataque', calc('ataque_tecnica'), true],
        ])}
        {vital('pe')}
        {techniques('estilo')}
        <button
          type="button"
          className="op-link"
          onClick={() => editItem('Técnica', 'tecnicas', null, { fonte: 'estilo' })}
        >
          Adicionar técnica de combate
        </button>
      </Section>
      <Section
        title="Akuma no Mi"
        aside={hasFruit ? optionLabel('akuma_tipo') : undefined}
        action="Editar Akuma no Mi"
        onAction={() =>
          editFields('Akuma no Mi', ['akuma_nome', 'akuma_tipo', 'pu_bonus', 'akuma_descricao'])
        }
      >
        {hasFruit ? (
          <>
            <div className="op-fruta">
              <DevilFruit />
              <div>
                <p className="op-nome">{textOf(values, 'akuma_nome') || 'Fruta sem nome'}</p>
                {textOf(values, 'akuma_descricao') && (
                  <p className="op-mudo">{textOf(values, 'akuma_descricao')}</p>
                )}
                {numbers([
                  ['CD', calc('cd_usuario'), false],
                  ['Ataque', calc('ataque_usuario'), true],
                ])}
              </div>
            </div>
            {vital('pu')}
            {techniques('fruta')}
            <button
              type="button"
              className="op-link"
              onClick={() => editItem('Técnica', 'tecnicas', null, { fonte: 'fruta' })}
            >
              Adicionar técnica da fruta
            </button>
          </>
        ) : (
          <p className="op-mudo op-vazio">Não comeu nenhuma fruta.</p>
        )}
      </Section>
      <Section
        title="Haki"
        className="op-todo"
        aside={`CD ${calc('cd_haki')}`}
        action="Editar Haki"
        onAction={() => editFields('Haki', ['haki_rei_desperto'])}
      >
        <div className="op-haki">
          {haki('haki_armamento')}
          {haki('haki_observacao')}
          {values.haki_rei_desperto === true ? (
            haki('haki_rei')
          ) : (
            <div className="op-mudo">
              <h3>Rei</h3>
              <p>Não despertou. Só o Mestre libera.</p>
            </div>
          )}
        </div>
      </Section>
      <Section
        title="Características de combate"
        className="op-todo"
        action="Adicionar característica"
        onAction={() => editItem('Característica', 'caracteristicas', null)}
      >
        {textList('caracteristicas', 'Característica')}
      </Section>
    </div>
  );

  const rank = PROFESSION_RANKS.findLastIndex(([, from]) => level >= from);
  const pirate = (
    <>
      <div className="op-sonho">
        <div>
          <span className="op-rotulo">Sonho</span>
          <p className="op-nome">{textOf(values, 'sonho') || 'Ainda sem um sonho'}</p>
        </div>
        <dl>
          <Pair label="Caminho">{textOf(values, 'caminho')}</Pair>
          <Pair label="Código de honra">{textOf(values, 'codigo_honra')}</Pair>
        </dl>
        <button
          type="button"
          className="op-link"
          onClick={() => editFields('Sonho e caminho', ['sonho', 'caminho', 'codigo_honra'])}
        >
          Editar sonho e caminho
        </button>
      </div>
      <div className="op-grade">
        <Section
          title="Profissão"
          aside={optionLabel('profissao')}
          action="Adicionar perícia da profissão"
          onAction={() => editItem('Perícia da profissão', 'pericias_especiais', null)}
        >
          <ol className="op-graus">
            {PROFESSION_RANKS.map(([name, from], index) => (
              <li
                key={name}
                className={cn(index <= rank && 'op-alcancado')}
                aria-current={index === rank ? 'step' : undefined}
              >
                {name} <small>Nível {from}</small>
              </li>
            ))}
          </ol>
          <ul className="op-lista">
            {listOf(values, 'pericias_especiais').map((item) => {
              const name = itemText(item, 'nome');
              // A proficiência entra a partir de Profissional (4º nível).
              const total =
                calc(`${itemText(item, 'habilidade') || 'sab'}_mod`) +
                itemNumber(item, 'bonus') +
                (rank >= 1 ? calc('proficiencia') : 0);
              return (
                <li key={item.id} className="op-linha">
                  <button
                    type="button"
                    className="op-item"
                    onClick={() => editItem('Perícia da profissão', 'pericias_especiais', item)}
                  >
                    <b>{name}</b>
                    {itemText(item, 'descricao') && <span>{itemText(item, 'descricao')}</span>}
                  </button>
                  <button
                    type="button"
                    className="op-bt op-forte op-n"
                    aria-label={`Rolar ${name}`}
                    onClick={() => check(name, total)}
                  >
                    {formatNumber(total, true)}
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section
          title="Equipamentos"
          aside={`${formatNumber(calc('carga'))} de ${formatNumber(calc('carga_maxima'))} kg`}
          action="Adicionar equipamento"
          onAction={() => editItem('Equipamento', 'equipamentos', null)}
        >
          <ul className="op-lista">
            <li>
              <button
                type="button"
                className="op-item op-linha"
                onClick={() => editFields('Dinheiro', ['dinheiro'])}
              >
                <b>Dinheiro</b>
                <span className="op-dinheiro">
                  <BellySign />
                  {formatNumber(numberOf(values, 'dinheiro'))}
                </span>
              </button>
            </li>
            {listOf(values, 'equipamentos').map((item) => {
              const amount = itemNumber(item, 'qtd', 1);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="op-item op-linha"
                    onClick={() => editItem('Equipamento', 'equipamentos', item)}
                  >
                    <b>
                      {itemText(item, 'nome')}
                      {amount !== 1 && ` ×${formatNumber(amount)}`}
                    </b>
                    <span>{formatNumber(itemNumber(item, 'peso') * amount)} kg</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section
          title="Individualidades"
          action="Adicionar individualidade"
          onAction={() => editItem('Individualidade', 'individualidades', null)}
        >
          {textList('individualidades', 'Individualidade')}
        </Section>
        <Section
          title="Defeitos"
          action="Adicionar defeito"
          onAction={() => editItem('Defeito', 'defeitos', null)}
        >
          {textList('defeitos', 'Defeito')}
        </Section>
        <Section
          title="Treinamentos"
          action="Adicionar treinamento"
          onAction={() => editItem('Treinamento', 'treinamentos', null)}
        >
          {textList('treinamentos', 'Treinamento')}
        </Section>
        <Section
          title="Maestria especial"
          action="Editar maestria especial"
          onAction={() => editFields('Maestria especial', ['maestria'])}
        >
          <p className={cn('op-vazio', !textOf(values, 'maestria') && 'op-mudo')}>
            {textOf(values, 'maestria') || 'Nenhuma'}
          </p>
        </Section>
      </div>
    </>
  );

  // ---------- Descanso ----------

  const dice = resourceOf(values, derived, 'dados_vida');
  const styleField = compiled.fieldsById.get('estilo');
  const sides =
    styleField?.type === 'select'
      ? styleField.options.find((option) => option.value === textOf(values, 'estilo'))?.number
      : undefined;
  const con = calc('con_mod');
  const lifeDie = sides
    ? `1d${sides}${con === 0 ? '' : con > 0 ? `+${con}` : `-${Math.abs(con)}`}`
    : null;
  const spendDie = async () => {
    if (!lifeDie) return;
    const rolled = await session.roll({ label: 'Dado de vida', expression: lifeDie });
    if (!rolled.ok) return;
    const { value, max } = vitals.pv;
    const healed = Math.max(0, rolled.value.result.total);
    onChange('pv', { ...value, current: Math.min(max, value.current + healed) });
    onChange('dados_vida', { ...dice.value, current: dice.value.current - 1 });
    toast(`Recuperou ${healed} PV`, { description: lifeDie });
  };

  // ---------- Janela aberta ----------

  const close = () => setDialog(null);
  const renderDialog = () => {
    if (!dialog) return null;
    switch (dialog.kind) {
      case 'recurso': {
        const field = compiled.fieldsById.get(dialog.id);
        if (field?.type !== 'resource') return null;
        return (
          <VitalDialog
            theme={theme}
            field={field}
            life={dialog.id === 'pv'}
            {...vitals[dialog.id]}
            onChange={(value) => onChange(dialog.id, value)}
            onClose={close}
          />
        );
      }
      case 'descanso':
        return (
          <RestDialog
            theme={theme}
            die={lifeDie}
            dice={dice.value.current}
            diceMax={dice.max}
            energy={energyFromLongRest(level, exhaustion)}
            canSpend={
              lifeDie !== null && dice.value.current > 0 && vitals.pv.value.current < vitals.pv.max
            }
            onSpend={() => void spendDie()}
            onLong={() => {
              for (const [id, value] of longRest(values, derived)) onChange(id, value);
              close();
            }}
            onClose={close}
          />
        );
      case 'tema':
        return (
          <ThemeDialog theme={theme} onPick={(next) => onChange('tema', next)} onClose={close} />
        );
      case 'campos':
        return (
          <FieldsDialog
            theme={theme}
            title={dialog.title}
            fields={dialog.ids.flatMap((id) => {
              const field = compiled.fieldsById.get(id);
              return field &&
                field.type !== 'list' &&
                field.type !== 'resource' &&
                field.type !== 'computed'
                ? // O título da janela já diz que são as treinadas.
                  [{ ...field, label: field.label.replace(/^Proficiente em (?!resist)/, '') }]
                : [];
            })}
            valueOf={(field: ListItemFieldDef) =>
              (values[field.id] ?? defaultValue(field) ?? '') as PrimitiveValue
            }
            onChange={onChange}
            onClose={close}
          />
        );
      case 'item': {
        const { list, item } = dialog;
        const field = compiled.fieldsById.get(list) as FieldOf<'list'> | undefined;
        if (!field) return null;
        const items = listOf(values, list);
        return (
          <ItemDialog
            theme={theme}
            title={dialog.title}
            field={field}
            item={item}
            preset={dialog.preset}
            onSave={(next) => {
              onChange(
                list,
                item
                  ? items.map((old) => (old.id === item.id ? { ...old, values: next } : old))
                  : [...items, { id: newItemId(), values: next }],
              );
              close();
            }}
            onDelete={() => {
              onChange(
                list,
                items.filter((old) => old.id !== item?.id),
              );
              close();
            }}
            onClose={close}
          />
        );
      }
    }
  };

  const sidesList: readonly (readonly [Side, string])[] = [
    ['ficha', 'Ficha'],
    ['poderes', 'Poderes'],
    ['pirata', 'Pirata'],
    ...(table ? ([['navio', 'Navio']] as const) : []),
    ['anotacoes', 'Anotações'],
  ];
  const onTabKey = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = sidesList.findIndex(([id]) => id === side);
    const next = (at + step + sidesList.length) % sidesList.length;
    setSide(sidesList[next]?.[0] ?? 'ficha');
    tabs.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };

  return (
    <div className="op-ficha">
      <div className="op-barra">
        <div
          ref={tabs}
          role="tablist"
          aria-label="Lados da ficha"
          className="op-seg"
          onKeyDown={onTabKey}
        >
          {sidesList.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={side === id}
              tabIndex={side === id ? 0 : -1}
              onClick={() => setSide(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {roller && (
          <div role="group" aria-label="Próximo teste ou ataque" className="op-seg op-modo">
            {(['normal', 'vantagem', 'desvantagem'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={roller.mode === mode}
                onClick={() => roller.setMode(mode)}
              >
                {MODE_LABELS[mode]}
              </button>
            ))}
          </div>
        )}
        <BonusesButton editor={bonusEditor} />
        <button type="button" className="op-tema" onClick={() => setDialog({ kind: 'tema' })}>
          Tema
        </button>
      </div>

      {side === 'anotacoes' ? (
        <div className="bg-card rounded border p-4">{notes}</div>
      ) : (
        <Folio theme={theme} role="tabpanel">
          {side === 'ficha' && front}
          {side === 'poderes' && powers}
          {side === 'pirata' && pirate}
          {side === 'navio' && table && (
            <ShipPanel
              {...table}
              theme={theme}
              roller={roller}
              character={{
                dexterity: calc('des_mod'),
                money: numberOf(values, 'dinheiro'),
                onMoney: (money) => onChange('dinheiro', money),
              }}
            />
          )}
        </Folio>
      )}

      {/* Barra do polegar no celular: os recursos e o modo da próxima rolagem. */}
      <div role="toolbar" aria-label="Ações rápidas" className="op-polegar">
        {(hasFruit ? (['pv', 'pe', 'pu'] as const) : (['pv', 'pe'] as const)).map((id) => (
          <button
            key={id}
            type="button"
            aria-label={`${id.toUpperCase()}: alterar`}
            onClick={() => setDialog({ kind: 'recurso', id })}
          >
            {id.toUpperCase()}
            <b>
              {formatNumber(vitals[id].value.current)}/{formatNumber(vitals[id].max)}
            </b>
          </button>
        ))}
        {roller && (
          <button
            type="button"
            aria-label={`Próxima rolagem: ${MODE_LABELS[roller.mode]}. Trocar`}
            onClick={() =>
              roller.setMode(
                roller.mode === 'normal'
                  ? 'vantagem'
                  : roller.mode === 'vantagem'
                    ? 'desvantagem'
                    : 'normal',
              )
            }
          >
            Rolagem
            <b>{MODE_LABELS[roller.mode]}</b>
          </button>
        )}
      </div>

      {renderDialog()}
    </div>
  );
}

/** O grau da técnica como número: 0 nas auxiliares. */
const gradeOf = (item: ListItem) => {
  const grade = itemText(item, 'grau');
  return grade === 'aux' ? 0 : Number(grade) || 1;
};

function Conditions({ compiled, values }: { compiled: CompiledTemplate; values: SheetValues }) {
  const field = compiled.fieldsById.get('condicoes');
  const active = values.condicoes;
  if (field?.type !== 'select' || !Array.isArray(active) || active.length === 0) return null;
  const labels = field.options
    .filter((option) => (active as string[]).includes(option.value))
    .map((option) => option.label);
  return <p className="op-condicoes">{labels.join(', ')}</p>;
}

/** Cartaz de procurado: retrato, nome, epíteto e recompensa. */
function Poster({
  sheetId,
  name,
  portrait,
  epithet,
  bounty,
  role,
  crew,
  onRename,
}: {
  sheetId: string;
  name: string;
  portrait: Portrait | undefined;
  epithet: string;
  bounty: number;
  role: string;
  crew: string;
  onRename: (next: string) => void;
}) {
  const { sheets } = useServices();
  const input = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const draft = useDraft(name, (next: string) => next.trim() && onRename(next.trim()), null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const result = await sheets.setPortrait(sheetId, file, PORTRAIT_LARGE_SIDE);
    if (!result.ok)
      toast.error('Não foi possível usar a imagem', { description: result.error.message });
    if (input.current) input.current.value = '';
  };

  return (
    <article className="op-cartaz">
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        aria-label="Arquivo do retrato"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void choose(event.target.files?.[0])}
      />
      <span className="op-prensa op-wanted" lang="en">
        Wanted
      </span>
      {portrait ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="op-foto" aria-label="Retrato do personagem">
              <img src={portrait.src} alt={`Retrato de ${name}`} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => input.current?.click()}>
              Trocar retrato
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => void sheets.removePortrait(sheetId)}
            >
              Remover retrato
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <button
          type="button"
          className="op-foto"
          aria-label="Escolher retrato"
          title="Escolher retrato"
          onClick={() => input.current?.click()}
        >
          <Engraving />
        </button>
      )}
      <span className="op-prensa op-vivo" lang="en">
        Dead or Alive
      </span>
      {editing ? (
        <Input
          aria-label="Nome do personagem"
          autoFocus
          value={draft.draft}
          maxLength={100}
          className="op-nome-campo"
          onChange={(event) => draft.change(event.target.value)}
          onBlur={() => {
            draft.blur();
            setEditing(false);
          }}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        />
      ) : (
        <h1 className="op-prensa">
          <button
            type="button"
            title="Editar o nome"
            onClick={() => {
              draft.setDraft(name);
              setEditing(true);
            }}
          >
            {name}
          </button>
        </h1>
      )}
      <p className="op-epiteto">{epithet}</p>
      <span className="op-prensa op-recompensa">
        <BellySign />
        {formatNumber(bounty)}
      </span>
      <div className="op-pe-cartaz">
        <span>
          {role}
          {role && crew && <br />}
          {crew}
        </span>
        <span className="op-prensa" lang="en">
          Marine
        </span>
      </div>
    </article>
  );
}
