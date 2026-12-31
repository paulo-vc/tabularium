import type { Creature } from '@tabula/domain';
import { CameraIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { CreatureSheet, useFileUrl, usePhotoPicker } from './CreatureSheet';
import { Field, Glyph, Section, Select } from './parts';
import { MONSTER, type MonsterSystem } from './system';

/** Gera um monstro. O que fica vazio é sorteado. */
export function Creator({
  system,
  campaignId,
  startLevel,
  full,
  onKeep,
  onFight,
}: {
  system: MonsterSystem;
  campaignId: string;
  startLevel: number;
  /** O bestiário da campanha está no limite. */
  full: boolean;
  onKeep: (creature: Creature, portrait: File | undefined) => Promise<void>;
  /** Guarda e já põe na iniciativa. Só com a sessão aberta. */
  onFight?: ((creature: Creature, portrait: File | undefined) => Promise<void>) | undefined;
}) {
  const [level, setLevel] = useState(startLevel);
  const [kind, setKind] = useState('');
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [portrait, setPortrait] = useState<File>();
  const [drawn, setDrawn] = useState<Creature | null>(null);
  const [busy, setBusy] = useState(false);
  const picker = usePhotoPicker(setPortrait);
  const url = useFileUrl(portrait);
  const wish = () => ({ id: crypto.randomUUID(), level, kind, role, name });
  const run = async (creature: Creature, act: typeof onKeep) => {
    setBusy(true);
    try {
      await act(creature, portrait);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
      <Section title={`Gerador de ${system.label}`}>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label={system.levelLabel}
            value={level}
            options={system.levels}
            onChange={(value) => setLevel(Number(value))}
          />
          <Select
            label="Tipo"
            value={kind}
            options={[
              ['', 'Ao acaso'],
              ...system.kinds.map(([one]): [string, string] => [one, one]),
            ]}
            onChange={setKind}
          />
          <Select
            label="Papel na luta"
            className="col-span-2"
            value={role}
            options={[
              ['', 'Ao acaso'],
              ...system.roles.map((one): [string, string] => [
                one.id,
                `${one.name}: ${one.text.charAt(0).toLowerCase()}${one.text.slice(1).replace(/\.$/, '')}`,
              ]),
            ]}
            onChange={setRole}
          />
          <div className="col-span-2 flex items-end gap-2">
            <Field label="Nome" className="flex-1">
              <input
                value={name}
                maxLength={60}
                placeholder="Vazio, eu invento"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <button
              type="button"
              className="b"
              title="Sortear nome"
              aria-label="Sortear nome"
              onClick={() => setName(system.randomName(kind))}
            >
              <Glyph name="dado" />
            </button>
          </div>
          <div className="col-span-2 flex items-center gap-3">
            {picker.input}
            {url && (
              <img src={url} alt="A foto escolhida" className="size-16 rounded object-cover" />
            )}
            <button type="button" className="b flex-1" onClick={picker.open}>
              <CameraIcon size={16} /> {portrait ? 'Trocar a foto' : 'Pôr uma foto'}
            </button>
            {portrait && (
              <button
                type="button"
                className="ib"
                aria-label="Tirar a foto"
                onClick={() => setPortrait(undefined)}
              >
                <Trash2Icon size={20} />
              </button>
            )}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="b p flex-1"
            onClick={() => setDrawn(system.generate(wish()))}
          >
            <Glyph name="dado" /> {drawn ? 'Gerar outro' : 'Gerar'}
          </button>
          <button
            type="button"
            className="b"
            disabled={full || busy}
            onClick={() => void run(system.blank(wish()), onKeep)}
          >
            Começar em branco
          </button>
        </div>
        <p className="dim mt-4 text-[.93rem]">
          {full
            ? `O bestiário da campanha está cheio. Apague um ${(system.noun ?? MONSTER).one} para guardar outro.`
            : system.about}
        </p>
      </Section>
      {drawn ? (
        <div>
          <CreatureSheet
            system={system}
            campaignId={campaignId}
            creature={drawn}
            file={portrait}
            onPhoto={setPortrait}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="b p flex-[1_1_180px]"
              disabled={full || busy}
              onClick={() => void run(drawn, onKeep)}
            >
              Ficar com este
            </button>
            {onFight && (
              <button
                type="button"
                className="b flex-[1_1_180px]"
                disabled={full || busy}
                onClick={() => void run(drawn, onFight)}
              >
                <Glyph name="espadas" size={18} /> Pôr no combate
              </button>
            )}
          </div>
          <p className="dim mt-2 text-[.93rem]">
            {onFight
              ? 'No combate ele entra com a iniciativa já tirada, e fica guardado na galeria.'
              : 'Com a sessão aberta, dá para mandar direto para a iniciativa.'}
          </p>
        </div>
      ) : (
        <div className="pan grid justify-items-center gap-4 !py-16 text-center">
          <span className="ac opacity-80">
            <Glyph name="hidra" size={120} />
          </span>
          <p className="dim">Escolha e toque em Gerar. O que ficar vazio eu sorteio.</p>
        </div>
      )}
    </div>
  );
}
