import type { ResourceValue } from '@tabula/domain';
import { useState, type CSSProperties } from 'react';
import { formatNumber } from '../format';
import { applyToResource } from '../SheetVitals';
import type { VitalId } from './rules';

const COLORS: Record<VitalId, string> = { pv: '#b8321f', pe: '#9a6b10', pu: '#6a55a0' };
const LABELS: Record<VitalId, string> = {
  pv: 'Pontos de vida',
  pe: 'Pontos de energia',
  pu: 'Pontos de usuário',
};

/** PV, PE ou PU como um tanque: o nível desce, e tocar nele abre a janela da quantidade. */
export function Vital({
  id,
  value,
  max,
  onChange,
  onOpen,
}: {
  id: VitalId;
  value: ResourceValue;
  max: number;
  onChange: (value: ResourceValue) => void;
  onOpen: () => void;
}) {
  // Quanto mudou desde o último valor, venha daqui, de uma técnica ou do Mestre.
  const total = value.current + (value.temp ?? 0);
  const [shown, setShown] = useState({ total, change: 0, turn: 0 });
  if (shown.total !== total) setShown({ total, change: total - shown.total, turn: shown.turn + 1 });

  const percent = max > 0 ? Math.max(0, Math.min(100, (value.current / max) * 100)) : 0;
  const unit = id.toUpperCase();
  const lower = () => {
    const next = applyToResource(value, 1, 'dano', max);
    onChange({ ...next, current: Math.max(0, next.current) });
  };
  return (
    <div
      className="op-vital"
      style={{ '--op-barra': COLORS[id], '--op-nivel': `${percent}%` } as CSSProperties}
      data-parcial={percent > 0 && percent < 100}
      // Alterna entre duas animações iguais, para o tremor recomeçar a cada golpe.
      data-golpe={shown.change < 0 && id === 'pv' ? shown.turn % 2 : undefined}
    >
      <span aria-hidden className="op-agua" />
      <button
        type="button"
        className="op-vital-abrir"
        aria-label={`${LABELS[id]}: ${value.current} de ${max}. Alterar`}
        onClick={onOpen}
      >
        <span className="op-sub">{LABELS[id]}</span>
        <span className="op-vital-valor">
          <b>{formatNumber(value.current)}</b> / {formatNumber(max)}
          {value.temp ? ` e ${formatNumber(value.temp)} temp.` : ''}
        </span>
      </button>
      {shown.change !== 0 && (
        <span key={shown.turn} aria-hidden className="op-salto op-n">
          {formatNumber(shown.change, true)}
        </span>
      )}
      <button
        type="button"
        className="op-passo"
        aria-label={`Tirar 1 ${unit}`}
        disabled={total <= 0}
        onClick={lower}
      >
        −
      </button>
      <button
        type="button"
        className="op-passo"
        aria-label={`Somar 1 ${unit}`}
        disabled={value.current >= max}
        onClick={() => onChange({ ...value, current: value.current + 1 })}
      >
        +
      </button>
    </div>
  );
}
