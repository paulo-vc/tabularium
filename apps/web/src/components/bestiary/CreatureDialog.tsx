import {
  ABILITY_TEXT_LIMIT,
  ABILITY_TYPES,
  ABILITY_USES_MAX,
  CREATURE_ATTACK_LIMIT,
  CREATURE_HP_MAX,
  CREATURE_RESOURCE_LIMIT,
  CREATURE_RESOURCE_MAX,
  CREATURE_STAT_LIMIT,
  CreatureSchema,
  creatureProblems,
  type Creature,
  type CreatureAttack,
  type CustomDie,
} from '@tabula/domain';
import { ImagePlusIcon, PlusIcon, SkullIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { ABILITY_LABELS, abilityType } from './ability-types';
import { usePortraitUrl } from './CreaturePortrait';

const ACCEPT = 'image/png,image/jpeg,image/webp';

/** Número inteiro de 1 a `max`, ou `null`. */
const parseCount = (text: string, max: number): number | null => {
  const value = Number(text.trim());
  return Number.isInteger(value) && value >= 1 && value <= max ? value : null;
};

/**
 * Criar ou editar uma criatura (do bestiário do sistema, no editor, ou do da campanha). A
 * criatura só sai daqui válida: formato, iniciativa e rolagens dos ataques com os dados do
 * sistema. `onSave` pode recusar (devolve a mensagem). O retrato só existe na campanha, que
 * guarda a imagem; o bestiário de um sistema vai num arquivo só de texto.
 */
export function CreatureDialog({
  creature,
  title,
  checkDice,
  dice,
  campaignId,
  onSave,
  onClose,
}: {
  /** A criatura a editar (uma nova já vem em branco); `null` fecha a janela. */
  creature: Creature | null;
  title: string;
  checkDice?: string | undefined;
  dice?: readonly CustomDie[] | undefined;
  /** A campanha que guarda o retrato. Sem ela, a criatura não tem retrato. */
  campaignId?: string | undefined;
  /** `portrait`: o arquivo escolhido agora. */
  onSave: (creature: Creature, portrait?: File) => Promise<string | null> | string | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={creature !== null} onOpenChange={(open) => !open && onClose()}>
      {creature && (
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          {/* Remonta para cada criatura: o formulário começa com os valores dela. */}
          <CreatureForm
            key={creature.id}
            creature={creature}
            title={title}
            checkDice={checkDice}
            dice={dice}
            campaignId={campaignId}
            onSave={onSave}
            onClose={onClose}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}

function CreatureForm({
  creature,
  title,
  checkDice,
  dice,
  campaignId,
  onSave,
  onClose,
}: {
  creature: Creature;
  title: string;
  checkDice?: string | undefined;
  dice?: readonly CustomDie[] | undefined;
  campaignId: string | undefined;
  onSave: (creature: Creature, portrait?: File) => Promise<string | null> | string | null;
  onClose: () => void;
}) {
  const base = useId();
  const [draft, setDraft] = useState(creature);
  const [hp, setHp] = useState(String(creature.hp));
  // Os números ficam como texto até salvar, para dar para apagar e digitar de novo.
  const [uses, setUses] = useState<Record<string, string>>(() =>
    Object.fromEntries(creature.attacks.map(({ id, uses }) => [id, uses ? String(uses) : ''])),
  );
  const [resources, setResources] = useState(() =>
    (creature.resources ?? []).map((item) => ({ ...item, max: String(item.max) })),
  );
  const [file, setFile] = useState<File>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (changes: Partial<Creature>) => setDraft((current) => ({ ...current, ...changes }));
  const setAttack = (id: string, changes: Partial<CreatureAttack>) =>
    set({
      attacks: draft.attacks.map((attack) =>
        attack.id === id ? { ...attack, ...changes } : attack,
      ),
    });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const hpValue = Number(hp);
    if (!Number.isInteger(hpValue) || hpValue < 1 || hpValue > CREATURE_HP_MAX) {
      setError(`PV: um número inteiro de 1 a ${CREATURE_HP_MAX}.`);
      return;
    }
    const usesOf = (attack: CreatureAttack) => uses[attack.id]?.trim() ?? '';
    const wrongUses = draft.attacks.find(
      (attack) => usesOf(attack) && parseCount(usesOf(attack), ABILITY_USES_MAX) === null,
    );
    if (wrongUses) {
      return setError(
        `Usos de ${wrongUses.name || 'uma habilidade'}: um número de 1 a ${ABILITY_USES_MAX}, ou vazio. Para mais que isso, crie um recurso.`,
      );
    }
    if (resources.some((item) => !item.name.trim())) return setError('Dê um nome a cada recurso.');
    const wrongMax = resources.find((item) => parseCount(item.max, CREATURE_RESOURCE_MAX) === null);
    if (wrongMax) {
      return setError(
        `Máximo de ${wrongMax.name.trim()}: um número inteiro de 1 a ${CREATURE_RESOURCE_MAX}.`,
      );
    }
    // Campos vazios saem do arquivo, em vez de irem como texto em branco.
    const cleaned: Creature = {
      id: draft.id,
      name: draft.name.trim(),
      hp: hpValue,
      stats: draft.stats.filter((stat) => stat.label.trim()),
      attacks: draft.attacks.map((attack) => ({
        id: attack.id,
        name: attack.name.trim(),
        ...(abilityType(attack) === 'acao' ? {} : { type: abilityType(attack) }),
        ...(usesOf(attack) ? { uses: Number(usesOf(attack)) } : {}),
        ...(attack.roll?.trim() ? { roll: attack.roll.trim() } : {}),
        ...(attack.damage?.trim() ? { damage: attack.damage.trim() } : {}),
        ...(attack.notes?.trim() ? { notes: attack.notes.trim() } : {}),
      })),
      ...(resources.length > 0
        ? {
            resources: resources.map((item) => ({
              id: item.id,
              name: item.name.trim(),
              max: Number(item.max),
            })),
          }
        : {}),
      ...(draft.portrait ? { portrait: draft.portrait } : {}),
      ...(draft.kind?.trim() ? { kind: draft.kind.trim() } : {}),
      ...(draft.initiative?.trim() ? { initiative: draft.initiative.trim() } : {}),
      ...(draft.text?.trim() ? { text: draft.text } : {}),
    };
    if (!cleaned.name) return setError('Dê um nome à criatura.');
    if (cleaned.attacks.some((attack) => !attack.name))
      return setError('Dê um nome a cada habilidade.');
    const parsed = CreatureSchema.safeParse(cleaned);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Criatura inválida.');
    const [problem] = creatureProblems(parsed.data, checkDice, dice);
    if (problem) return setError(problem.message);
    setSaving(true);
    try {
      const refused = await onSave(parsed.data, file);
      if (refused) setError(refused);
      else onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          Iniciativa: um número (15), um modificador (+2, rola {checkDice ?? '1d20'}+2) ou uma
          rolagem.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 sm:flex-row">
        {campaignId && (
          <PortraitField
            campaignId={campaignId}
            hash={draft.portrait}
            file={file}
            onChange={(next) => {
              setFile(next);
              if (!next) set({ portrait: undefined });
            }}
          />
        )}
        <div className="grid min-w-0 flex-1 grid-cols-2 content-start gap-3">
          <div className="col-span-2 space-y-1">
            <Label htmlFor={`${base}-nome`}>Nome</Label>
            <Input
              id={`${base}-nome`}
              value={draft.name}
              maxLength={100}
              onChange={(event) => set({ name: event.target.value })}
            />
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor={`${base}-tipo`}>Tipo</Label>
            <Input
              id={`${base}-tipo`}
              value={draft.kind ?? ''}
              maxLength={60}
              placeholder="ex.: Fera média, ND 1/4"
              onChange={(event) => set({ kind: event.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${base}-pv`}>PV</Label>
            <Input
              id={`${base}-pv`}
              inputMode="numeric"
              value={hp}
              className="tabular-nums"
              onChange={(event) => setHp(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${base}-ini`}>Iniciativa</Label>
            <Input
              id={`${base}-ini`}
              value={draft.initiative ?? ''}
              maxLength={20}
              placeholder="+2"
              className="font-mono"
              onChange={(event) => set({ initiative: event.target.value })}
            />
          </div>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Características</legend>
        <ul className="grid gap-2 sm:grid-cols-2">
          {draft.stats.map((stat, index) => (
            <li key={index} className="flex items-center gap-1.5">
              <Input
                aria-label={`Nome da característica ${index + 1}`}
                value={stat.label}
                maxLength={40}
                placeholder="ex.: CA"
                className="w-28 shrink-0"
                onChange={(event) =>
                  set({
                    stats: draft.stats.map((item, i) =>
                      i === index ? { ...item, label: event.target.value } : item,
                    ),
                  })
                }
              />
              <Input
                aria-label={`${stat.label || 'Característica'}: valor`}
                value={stat.value}
                maxLength={60}
                onChange={(event) =>
                  set({
                    stats: draft.stats.map((item, i) =>
                      i === index ? { ...item, value: event.target.value } : item,
                    ),
                  })
                }
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Tirar ${stat.label || 'a característica'}`}
                onClick={() => set({ stats: draft.stats.filter((_, i) => i !== index) })}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={draft.stats.length >= CREATURE_STAT_LIMIT}
          onClick={() => set({ stats: [...draft.stats, { label: '', value: '' }] })}
        >
          <PlusIcon /> Característica
        </Button>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Recursos</legend>
        {resources.length > 0 && (
          <ul className="space-y-2">
            {resources.map((resource, index) => {
              const change = (changes: Partial<typeof resource>) =>
                setResources((current) =>
                  current.map((item) => (item.id === resource.id ? { ...item, ...changes } : item)),
                );
              return (
                <li key={resource.id} className="flex items-center gap-1.5">
                  <Input
                    aria-label={`Nome do recurso ${index + 1}`}
                    value={resource.name}
                    maxLength={40}
                    placeholder="ex.: Mana"
                    onChange={(event) => change({ name: event.target.value })}
                  />
                  <Input
                    aria-label={`${resource.name || 'Recurso'}: máximo`}
                    inputMode="numeric"
                    value={resource.max}
                    maxLength={4}
                    placeholder="Máx."
                    className="w-20 shrink-0 tabular-nums"
                    onChange={(event) => change({ max: event.target.value })}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Tirar ${resource.name || 'o recurso'}`}
                    onClick={() =>
                      setResources((current) => current.filter((item) => item.id !== resource.id))
                    }
                  >
                    <Trash2Icon />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={resources.length >= CREATURE_RESOURCE_LIMIT}
          onClick={() =>
            setResources((current) => [...current, { id: crypto.randomUUID(), name: '', max: '' }])
          }
        >
          <PlusIcon /> Recurso
        </Button>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Habilidades</legend>
        {draft.attacks.length > 0 && (
          <ul className="space-y-2">
            {draft.attacks.map((attack, index) => {
              const field = `${base}-hab-${attack.id}`;
              const label = attack.name || 'Habilidade';
              return (
                <li
                  key={attack.id}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 rounded-md border p-2.5 sm:grid-cols-[minmax(0,1fr)_8.5rem_4.5rem_auto]"
                >
                  <div className="col-span-3 space-y-1 sm:col-span-1">
                    <Label htmlFor={`${field}-nome`} className="text-xs">
                      Nome
                    </Label>
                    <Input
                      id={`${field}-nome`}
                      aria-label={`Nome da habilidade ${index + 1}`}
                      value={attack.name}
                      maxLength={100}
                      onChange={(event) => setAttack(attack.id, { name: event.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label htmlFor={`${field}-tipo`} className="text-xs">
                      Tipo
                    </Label>
                    <Select
                      value={abilityType(attack)}
                      onValueChange={(value) =>
                        setAttack(attack.id, { type: ABILITY_TYPES.find((type) => type === value) })
                      }
                    >
                      <SelectTrigger
                        id={`${field}-tipo`}
                        aria-label={`${label}: tipo`}
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ABILITY_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {ABILITY_LABELS[type].one}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${field}-usos`} className="text-xs">
                      Usos
                    </Label>
                    <Input
                      id={`${field}-usos`}
                      aria-label={`${label}: usos`}
                      inputMode="numeric"
                      value={uses[attack.id] ?? ''}
                      maxLength={2}
                      placeholder="—"
                      title="Quantas vezes por combate; vazio, à vontade"
                      className="tabular-nums"
                      onChange={(event) =>
                        setUses((current) => ({ ...current, [attack.id]: event.target.value }))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Tirar ${attack.name || 'a habilidade'}`}
                    onClick={() =>
                      set({ attacks: draft.attacks.filter((item) => item.id !== attack.id) })
                    }
                  >
                    <Trash2Icon />
                  </Button>
                  <Textarea
                    aria-label={`${label}: descrição`}
                    value={attack.notes ?? ''}
                    rows={2}
                    maxLength={ABILITY_TEXT_LIMIT}
                    placeholder="O que faz, alcance, tipo de dano"
                    className="col-span-full min-h-0"
                    onChange={(event) => setAttack(attack.id, { notes: event.target.value })}
                  />
                  <div className="col-span-full grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor={`${field}-acerto`} className="text-xs">
                        Acerto
                      </Label>
                      <Input
                        id={`${field}-acerto`}
                        aria-label={`${label}: acerto`}
                        value={attack.roll ?? ''}
                        maxLength={60}
                        placeholder="1d20+4"
                        className="font-mono"
                        onChange={(event) => setAttack(attack.id, { roll: event.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${field}-dano`} className="text-xs">
                        Dano
                      </Label>
                      <Input
                        id={`${field}-dano`}
                        aria-label={`${label}: dano`}
                        value={attack.damage ?? ''}
                        maxLength={60}
                        placeholder="1d6+2"
                        className="font-mono"
                        onChange={(event) => setAttack(attack.id, { damage: event.target.value })}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={draft.attacks.length >= CREATURE_ATTACK_LIMIT}
          onClick={() =>
            set({ attacks: [...draft.attacks, { id: crypto.randomUUID(), name: '' }] })
          }
        >
          <PlusIcon /> Habilidade
        </Button>
      </fieldset>

      <div className="space-y-1">
        <Label htmlFor={`${base}-texto`}>Notas</Label>
        <Textarea
          id={`${base}-texto`}
          value={draft.text ?? ''}
          rows={4}
          onChange={(event) => set({ text: event.target.value })}
        />
        <p className="text-muted-foreground text-xs">
          Aceita a formatação do códice: **negrito**, *itálico*, listas com "-" e tabelas.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          Salvar criatura
        </Button>
      </DialogFooter>
    </form>
  );
}

/** O retrato da criatura no formulário: escolher, trocar ou tirar. */
function PortraitField({
  campaignId,
  hash,
  file,
  onChange,
}: {
  campaignId: string;
  hash: string | undefined;
  file: File | undefined;
  /** Sem arquivo: tirar o retrato. */
  onChange: (file: File | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const saved = usePortraitUrl(campaignId, hash);
  const chosen = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => (chosen ? URL.revokeObjectURL(chosen) : undefined), [chosen]);
  const url = chosen ?? saved;
  const has = file !== undefined || hash !== undefined;
  return (
    <div className="flex shrink-0 items-end gap-3 sm:w-36 sm:flex-col sm:items-stretch sm:gap-2">
      <div className="bg-muted grid aspect-4/5 w-28 place-items-center overflow-hidden rounded-md sm:w-full">
        {url ? (
          <img src={url} alt="Retrato" className="size-full object-cover object-top" />
        ) : (
          <SkullIcon className="text-muted-foreground size-8" aria-hidden />
        )}
      </div>
      <div className="flex gap-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={() => input.current?.click()}
        >
          <ImagePlusIcon /> {has ? 'Trocar' : 'Retrato'}
        </Button>
        {has && (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Tirar o retrato"
            onClick={() => onChange(undefined)}
          >
            <Trash2Icon />
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="hidden"
        aria-label="Escolher o retrato"
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (next) onChange(next);
          event.target.value = '';
        }}
      />
    </div>
  );
}
