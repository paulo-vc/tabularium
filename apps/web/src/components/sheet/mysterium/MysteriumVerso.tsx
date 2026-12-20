import type { FieldValue, ListItem, SheetValues } from '@tabula/domain';
import { PencilIcon, PlusIcon, ShieldIcon, Trash2Icon } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { sheetImagesChars } from '@/lib/image-processing';
import { cn } from '@/lib/utils';
import { BandTag, UmbralSigil } from './MysteriumGlyphs';
import { MysteriumImagePicker, MysteriumLightbox, MysteriumThumb } from './MysteriumMedia';
import {
  isUmbralElement,
  RELATION_BY_GRADE,
  RELATION_BY_VALUE,
  RELATION_TIERS,
  UMBRAL_ELEMENTS,
} from './themes';

const listOf = (values: SheetValues, id: string): ListItem[] =>
  Array.isArray(values[id]) ? (values[id] as ListItem[]) : [];

const strOf = (item: ListItem, key: string, fallback = '') =>
  typeof item.values[key] === 'string' ? (item.values[key] as string) : fallback;

const numOf = (item: ListItem, key: string, fallback = 0) =>
  typeof item.values[key] === 'number' ? (item.values[key] as number) : fallback;

type EditTarget =
  | { kind: 'relacao'; fieldId: 'relacoes' | 'vinculos'; item: ListItem | null }
  | { kind: 'equip'; item: ListItem | null }
  | { kind: 'ritual'; item: ListItem | null };

const NEUTRAL_TIER = {
  value: 'neutro',
  grade: 0,
  title: 'Neutro',
  bonus: 'Sem modificador',
  polarity: 'neu' as const,
};

/** O sistema publicado não declara o máximo: ele vai junto no item, que aceita campos a mais. */
const CHARGES_MAX = 'cargas_max';
/** Acima disso, só o número: as marcas não caberiam na linha. */
const MAX_MARKS = 20;

export function MysteriumVerso({
  values,
  onChange,
  newItemId,
}: {
  values: SheetValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
}) {
  const [editing, setEditing] = useState<EditTarget | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const relacoes = listOf(values, 'relacoes');
  const vinculos = listOf(values, 'vinculos');
  const equipamentos = listOf(values, 'equipamentos');
  const rituais = listOf(values, 'rituais');
  const historia = typeof values.historia === 'string' ? values.historia : '';
  const armadura = typeof values.armadura === 'number' ? values.armadura : 0;

  const upsert = (fieldId: string, id: string | null, nextValues: Record<string, unknown>) => {
    const current = listOf(values, fieldId);
    const cleaned = nextValues as ListItem['values'];
    if (id === null) {
      onChange(fieldId, [...current, { id: newItemId(), values: cleaned }]);
    } else {
      onChange(
        fieldId,
        current.map((item) => (item.id === id ? { ...item, values: cleaned } : item)),
      );
    }
  };

  const remove = (fieldId: string, id: string) => {
    onChange(
      fieldId,
      listOf(values, fieldId).filter((item) => item.id !== id),
    );
  };

  const shiftRelation = (fieldId: 'relacoes' | 'vinculos', item: ListItem, delta: -1 | 1) => {
    const tier = RELATION_BY_VALUE.get(strOf(item, 'grau', 'neutro')) ?? NEUTRAL_TIER;
    const nextGrade = Math.max(-3, Math.min(3, tier.grade + delta));
    const nextTier = RELATION_BY_GRADE.get(nextGrade);
    if (!nextTier) return;
    upsert(fieldId, item.id, { ...item.values, grau: nextTier.value });
  };

  // Sem máximo, o item que zerou agora mantém os botões: dá para desfazer o toque.
  const [spent, setSpent] = useState<ReadonlySet<string>>(new Set());
  const setCharges = (item: ListItem, cargas: number) => {
    if (cargas === 0) setSpent((ids) => new Set(ids).add(item.id));
    upsert('equipamentos', item.id, { ...item.values, cargas });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Coluna esquerda: Relações, Vínculos e História */}
      <div className="space-y-5">
        <RelationSection
          title="Pontos de Relação"
          subtitle="o que você pensa de outros"
          items={relacoes}
          onAdd={() => setEditing({ kind: 'relacao', fieldId: 'relacoes', item: null })}
          onEdit={(item) => setEditing({ kind: 'relacao', fieldId: 'relacoes', item })}
          onShift={(item, delta) => shiftRelation('relacoes', item, delta)}
          onRemove={(id) => remove('relacoes', id)}
          onZoom={(src, title) => setLightbox({ src, title })}
        />

        <RelationSection
          title="Vínculos Conquistados"
          subtitle="o que outros pensam de você"
          items={vinculos}
          onAdd={() => setEditing({ kind: 'relacao', fieldId: 'vinculos', item: null })}
          onEdit={(item) => setEditing({ kind: 'relacao', fieldId: 'vinculos', item })}
          onShift={(item, delta) => shiftRelation('vinculos', item, delta)}
          onRemove={(id) => remove('vinculos', id)}
          onZoom={(src, title) => setLightbox({ src, title })}
        />

        <section className="space-y-2">
          <BandTag>História</BandTag>
          <div className="m-vhist">
            <Textarea
              aria-label="História do agente"
              placeholder="Origem, eventos marcantes, cicatrizes e objetivos do agente..."
              value={historia}
              onChange={(event) => onChange('historia', event.target.value)}
              rows={5}
              className="border-none bg-transparent p-0 text-sm leading-relaxed shadow-none focus-visible:ring-0"
            />
          </div>
        </section>
      </div>

      {/* Coluna direita: Equipamentos, regra de Armadura e Rituais & Itens Anômalos */}
      <div className="space-y-5">
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <BandTag className="mb-0">Equipamentos</BandTag>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => setEditing({ kind: 'equip', item: null })}
            >
              <PlusIcon className="size-3.5" /> Item
            </Button>
          </div>
          {equipamentos.length === 0 ? (
            <p className="text-muted-foreground text-xs italic">Nenhum item listado.</p>
          ) : (
            <div className="m-p5">
              {equipamentos.map((item) => {
                const nome = strOf(item, 'nome') || 'Sem nome';
                const cat = strOf(item, 'categoria');
                const alcance = strOf(item, 'alcance');
                const cargas = numOf(item, 'cargas', 0);
                const maximo = numOf(item, CHARGES_MAX, 0);
                const counts = cargas > 0 || maximo > 0 || spent.has(item.id);
                const foto = strOf(item, 'foto');
                const desc = strOf(item, 'descricao');
                return (
                  <article key={item.id} className="m-p5c">
                    <div className="m-p5h">
                      <span className="m-p5t">{nome}</span>
                      <span className="flex items-center gap-1.5">
                        {cat && <span className="m-p5cst">{cat}</span>}
                        <button
                          type="button"
                          aria-label={`Editar ${nome}`}
                          onClick={() => setEditing({ kind: 'equip', item })}
                          className="rounded p-0.5 opacity-75 hover:opacity-100"
                        >
                          <PencilIcon className="size-3" />
                        </button>
                      </span>
                    </div>
                    {(alcance || counts) && (
                      <div className="m-cargas">
                        {alcance && <span>{alcance}</span>}
                        {counts && (
                          <div role="group" aria-label={`Cargas de ${nome}`}>
                            {maximo > 0 && maximo <= MAX_MARKS && (
                              <span aria-hidden className="m-marcas">
                                {Array.from({ length: maximo }, (_, i) => (
                                  <i key={i} data-cheia={i < cargas || undefined} />
                                ))}
                              </span>
                            )}
                            <div className="m-cargas-botoes">
                              <button
                                type="button"
                                className="m-bt m-bt-q"
                                aria-label={`Gastar carga de ${nome}`}
                                disabled={cargas <= 0}
                                onClick={() => setCharges(item, cargas - 1)}
                              >
                                −
                              </button>
                              <strong className="m-num">
                                {cargas}
                                {maximo > 0 && <small>/{maximo}</small>}
                              </strong>
                              <button
                                type="button"
                                className="m-bt m-bt-q"
                                aria-label={`Repor carga de ${nome}`}
                                disabled={maximo > 0 && cargas >= maximo}
                                onClick={() => setCharges(item, cargas + 1)}
                              >
                                +
                              </button>
                              {maximo > 0 && (
                                <button
                                  type="button"
                                  className="m-bt"
                                  aria-label={`Recarregar ${nome}`}
                                  disabled={cargas >= maximo}
                                  onClick={() => setCharges(item, maximo)}
                                >
                                  Recarregar
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="m-p5b flex items-start gap-2.5">
                      <MysteriumThumb
                        src={foto}
                        alt={nome}
                        variant="item"
                        onZoom={(src, title) => setLightbox({ src, title })}
                      />
                      <div className="min-w-0 flex-1">
                        {desc ? (
                          <p className="whitespace-pre-line">{desc}</p>
                        ) : (
                          <span className="opacity-45">— sem descrição —</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {armadura > 0 && (
          <div className="m-armorrule">
            <span className="m-arh">
              <ShieldIcon className="size-3" /> Armadura · RD {armadura}
            </span>
            A armadura é <strong>RD fixa</strong>: subtraia direto do <strong>dano físico</strong>.
            Não reduz <strong>dano mental (PD)</strong>, paranormal, veneno ou asfixia. Leve:{' '}
            <strong>RD 1–2</strong> · Pesada: <strong>RD 3–4</strong> (−1d6 em Acrobacia e
            Furtividade).
          </div>
        )}

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <BandTag className="mb-0">Rituais &amp; Itens Anômalos</BandTag>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => setEditing({ kind: 'ritual', item: null })}
            >
              <PlusIcon className="size-3.5" /> Ritual
            </Button>
          </div>
          {rituais.length === 0 ? (
            <p className="text-muted-foreground text-xs italic">Nenhum ritual ou item anômalo.</p>
          ) : (
            <div className="m-p5">
              {rituais.map((item) => {
                const nome = strOf(item, 'nome') || 'Sem nome';
                const tipo = strOf(item, 'tipo');
                const custo = strOf(item, 'custo');
                const foto = strOf(item, 'foto');
                const elemRaw = strOf(item, 'elemento', 'nenhum');
                const elem = isUmbralElement(elemRaw) ? elemRaw : null;
                const elemMeta = elem ? UMBRAL_ELEMENTS[elem] : null;
                const desc = strOf(item, 'descricao');
                return (
                  <article
                    key={item.id}
                    className={cn('m-p5c', elemMeta && 'm-p5c-elem')}
                    style={elemMeta ? ({ '--m-ec': elemMeta.color } as CSSProperties) : undefined}
                  >
                    <div className="m-p5h">
                      <span className="m-p5t inline-flex items-center gap-1.5">
                        {elem && <UmbralSigil element={elem} size={13} />}
                        {nome}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {custo && <span className="m-p5cst">{custo}</span>}
                        <button
                          type="button"
                          aria-label={`Editar ${nome}`}
                          onClick={() => setEditing({ kind: 'ritual', item })}
                          className="rounded p-0.5 opacity-75 hover:opacity-100"
                        >
                          <PencilIcon className="size-3" />
                        </button>
                      </span>
                    </div>
                    <div className="m-p5b flex items-start gap-2.5">
                      <MysteriumThumb
                        src={foto}
                        alt={nome}
                        variant="item"
                        onZoom={(src, title) => setLightbox({ src, title })}
                      />
                      <div className="min-w-0 flex-1">
                        {(tipo || elemMeta) && (
                          <div
                            className="mb-1 text-[10px] font-bold tracking-wider uppercase"
                            style={{ color: elemMeta?.color ?? 'var(--m-acc)' }}
                          >
                            {[elemMeta?.name, tipo].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        {desc ? (
                          <p className="whitespace-pre-line">{desc}</p>
                        ) : (
                          <span className="opacity-45">— sem descrição —</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <MysteriumLightbox image={lightbox} onClose={() => setLightbox(null)} />

      {editing && (
        <VersoEditDialog
          target={editing}
          imagesChars={sheetImagesChars(values)}
          onClose={() => setEditing(null)}
          onSave={(fieldId, id, next) => {
            upsert(fieldId, id, next);
            setEditing(null);
          }}
          onDelete={(fieldId, id) => {
            remove(fieldId, id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function RelationSection({
  title,
  subtitle,
  items,
  onAdd,
  onEdit,
  onShift,
  onRemove,
  onZoom,
}: {
  title: string;
  subtitle: string;
  items: readonly ListItem[];
  onAdd: () => void;
  onEdit: (item: ListItem) => void;
  onShift: (item: ListItem, delta: -1 | 1) => void;
  onRemove: (id: string) => void;
  onZoom: (src: string, title: string) => void;
}) {
  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <BandTag className="mb-0.5">{title}</BandTag>
          <p className="text-muted-foreground text-[11px] italic">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1 px-2 text-xs"
          onClick={onAdd}
        >
          <PlusIcon className="size-3.5" /> Novo
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-xs italic">— nenhum —</p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {items.map((item) => {
            const nome = strOf(item, 'nome') || 'Sem nome';
            const tier = RELATION_BY_VALUE.get(strOf(item, 'grau', 'neutro')) ?? NEUTRAL_TIER;
            const foto = strOf(item, 'foto');
            const nota = strOf(item, 'nota');
            const abs = Math.abs(tier.grade);
            return (
              <article key={item.id} className={cn('m-vcard', `m-vcard-${tier.polarity}`)}>
                <MysteriumThumb src={foto} alt={nome} variant="relation" onZoom={onZoom} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="m-vnome truncate">{nome}</h4>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Editar ${nome}`}
                        onClick={() => onEdit(item)}
                        className="text-muted-foreground hover:text-foreground pointer-coarse:size-8 grid size-6 place-items-center rounded"
                      >
                        <PencilIcon className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remover ${nome}`}
                        onClick={() => onRemove(item.id)}
                        className="text-muted-foreground hover:text-destructive pointer-coarse:size-8 grid size-6 place-items-center rounded"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Diminuir grau de ${nome}`}
                      disabled={tier.grade <= -3}
                      onClick={() => onShift(item, -1)}
                      className="border-border hover:border-foreground/50 pointer-coarse:size-8 pointer-coarse:text-sm grid size-5 place-items-center rounded border text-xs disabled:opacity-30"
                    >
                      −
                    </button>
                    <div className="m-vdots" aria-label={`${tier.title} (${tier.grade})`}>
                      {[1, 2, 3].map((dot) => (
                        <i
                          key={dot}
                          className={cn(dot <= abs && 'on', tier.polarity === 'neg' && 'neg')}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      aria-label={`Aumentar grau de ${nome}`}
                      disabled={tier.grade >= 3}
                      onClick={() => onShift(item, 1)}
                      className="border-border hover:border-foreground/50 pointer-coarse:size-8 pointer-coarse:text-sm grid size-5 place-items-center rounded border text-xs disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                  <div className={cn('m-vtier', tier.polarity === 'neg' && 'neg')}>
                    <strong>{tier.title}</strong> · {tier.bonus}
                  </div>
                  {nota && <p className="text-muted-foreground text-[11px] leading-snug">{nota}</p>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function VersoEditDialog({
  target,
  imagesChars,
  onClose,
  onSave,
  onDelete,
}: {
  target: EditTarget;
  /** Caracteres de todas as fotos da ficha. */
  imagesChars: number;
  onClose: () => void;
  onSave: (fieldId: string, id: string | null, next: Record<string, unknown>) => void;
  onDelete: (fieldId: string, id: string) => void;
}) {
  const existing = target.item;
  const [nome, setNome] = useState(existing ? strOf(existing, 'nome') : '');
  const [grau, setGrau] = useState(existing ? strOf(existing, 'grau', 'afinidade') : 'afinidade');
  const [nota, setNota] = useState(existing ? strOf(existing, 'nota') : '');
  const [categoria, setCategoria] = useState(existing ? strOf(existing, 'categoria') : '');
  const [alcance, setAlcance] = useState(existing ? strOf(existing, 'alcance') : '');
  const [cargas, setCargas] = useState(existing ? String(numOf(existing, 'cargas', 0)) : '0');
  const [maximo, setMaximo] = useState(
    existing ? String(numOf(existing, CHARGES_MAX, 0) || '') : '',
  );
  const [tipo, setTipo] = useState(existing ? strOf(existing, 'tipo') : '');
  const [custo, setCusto] = useState(existing ? strOf(existing, 'custo') : '');
  const [elemento, setElemento] = useState(
    existing ? strOf(existing, 'elemento', 'nenhum') : 'nenhum',
  );
  const [foto, setFoto] = useState(existing ? strOf(existing, 'foto') : '');
  const [descricao, setDescricao] = useState(existing ? strOf(existing, 'descricao') : '');

  const fieldId =
    target.kind === 'relacao'
      ? target.fieldId
      : target.kind === 'equip'
        ? 'equipamentos'
        : 'rituais';
  const title =
    target.kind === 'relacao'
      ? existing
        ? 'Editar relação'
        : 'Nova relação'
      : target.kind === 'equip'
        ? existing
          ? 'Editar equipamento'
          : 'Novo equipamento'
        : existing
          ? 'Editar ritual / item anômalo'
          : 'Novo ritual / item anômalo';

  const submit = () => {
    if (target.kind === 'relacao') {
      onSave(fieldId, existing?.id ?? null, { nome: nome.trim() || 'Sem nome', grau, foto, nota });
    } else if (target.kind === 'equip') {
      const max = Math.max(0, Number.parseInt(maximo, 10) || 0);
      const charges = Math.max(0, Number.parseInt(cargas, 10) || 0);
      onSave(fieldId, existing?.id ?? null, {
        nome: nome.trim() || 'Sem nome',
        categoria,
        alcance,
        cargas: max > 0 ? Math.min(charges, max) : charges,
        [CHARGES_MAX]: max,
        foto,
        descricao,
      });
    } else {
      onSave(fieldId, existing?.id ?? null, {
        nome: nome.trim() || 'Sem nome',
        tipo,
        custo,
        elemento,
        foto,
        descricao,
      });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="m-verso-nome">Nome</Label>
            <Input
              id="m-verso-nome"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              autoFocus
            />
          </div>
          <MysteriumImagePicker
            value={foto}
            usedByOthers={imagesChars - (existing ? strOf(existing, 'foto').length : 0)}
            label={
              target.kind === 'relacao'
                ? 'Retrato do personagem (opcional)'
                : target.kind === 'equip'
                  ? 'Imagem do item (opcional)'
                  : 'Imagem ou sigilo (opcional)'
            }
            onChange={setFoto}
          />
          {target.kind === 'relacao' && (
            <>
              <div className="space-y-1">
                <Label>Grau</Label>
                <Select value={grau} onValueChange={setGrau}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RELATION_TIERS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.grade > 0 ? `+${t.grade}` : t.grade} · {t.title} ({t.bonus})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-verso-nota">Nota</Label>
                <Textarea
                  id="m-verso-nota"
                  rows={3}
                  value={nota}
                  onChange={(event) => setNota(event.target.value)}
                />
              </div>
            </>
          )}
          {target.kind === 'equip' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="m-eq-cat">Categoria</Label>
                  <Input
                    id="m-eq-cat"
                    placeholder="Utensílio"
                    value={categoria}
                    onChange={(event) => setCategoria(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-eq-alc">Alcance / Doses</Label>
                  <Input
                    id="m-eq-alc"
                    placeholder="Curto"
                    value={alcance}
                    onChange={(event) => setAlcance(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-eq-chg">Cargas</Label>
                  <Input
                    id="m-eq-chg"
                    type="number"
                    min={0}
                    value={cargas}
                    onChange={(event) => setCargas(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-eq-max">Máximo de cargas</Label>
                  <Input
                    id="m-eq-max"
                    type="number"
                    min={0}
                    placeholder="Sem máximo"
                    value={maximo}
                    onChange={(event) => setMaximo(event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-eq-desc">Descrição</Label>
                <Textarea
                  id="m-eq-desc"
                  rows={3}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                />
              </div>
            </>
          )}
          {target.kind === 'ritual' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="m-rit-tipo">Tipo</Label>
                  <Input
                    id="m-rit-tipo"
                    placeholder="Ritual · 1 ação"
                    value={tipo}
                    onChange={(event) => setTipo(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-rit-custo">Custo</Label>
                  <Input
                    id="m-rit-custo"
                    placeholder="3 PD"
                    value={custo}
                    onChange={(event) => setCusto(event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Elemento do Umbral</Label>
                <Select value={elemento} onValueChange={setElemento}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum</SelectItem>
                    {Object.entries(UMBRAL_ELEMENTS).map(([id, meta]) => (
                      <SelectItem key={id} value={id}>
                        {meta.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-rit-desc">Descrição</Label>
                <Textarea
                  id="m-rit-desc"
                  rows={4}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                />
              </div>
            </>
          )}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {existing ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onDelete(fieldId, existing.id)}
            >
              <Trash2Icon className="size-3.5" /> Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="button" onClick={submit}>
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
