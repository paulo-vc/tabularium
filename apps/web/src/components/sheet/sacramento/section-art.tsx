import { useId, type ReactNode } from 'react';
import { OWN_SECTION } from './book';
import { art } from './look';

/** Os desenhos das páginas da loja: gravuras em hachura e as figuras da ficha. */
function Engraving({ draw }: { draw: (hatch: string) => ReactNode }) {
  const hatch = useId();
  return (
    <svg viewBox="0 0 240 130" aria-hidden>
      <defs>
        <pattern
          id={hatch}
          width="5"
          height="5"
          patternTransform="rotate(38)"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0V5" stroke="#1c130c" strokeWidth="1.5" />
        </pattern>
      </defs>
      <g
        stroke="#1c130c"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="#eadcb9"
      >
        {draw(`url(#${hatch})`)}
      </g>
    </svg>
  );
}
const Shade = ({ hatch, d }: { hatch: string; d: string }) => (
  <path fill={hatch} stroke="none" d={d} />
);

const BULLETS = [
  [14, 60],
  [56, 36],
  [98, 14],
  [140, 14],
  [182, 36],
] as const;
const PICTURES: Readonly<Record<string, string>> = {
  Armas: 'g-violencia',
  'Montaria e transporte': 'montaria',
  Armazém: 'g-suor',
  Farmácia: 'g-medicina',
  Procurados: 'coragem',
};
export function SectionArt({ section }: { section: string }) {
  if (section === 'Raras') return <img src={art('a7')} alt="" className="esc2" />;
  if (section === 'Munição')
    return (
      <Engraving
        draw={(hatch) =>
          BULLETS.map(([x, top]) => (
            <g key={x}>
              <path
                d={`M${x} 118V${top + 26}Q${x} ${top + 6} ${x + 14} ${top}Q${x + 28} ${top + 6} ${x + 28} ${top + 26}V118Z`}
              />
              <Shade
                hatch={hatch}
                d={`M${x + 15} 116V${top + 3}Q${x + 26} ${top + 8} ${x + 26} ${top + 26}V116Z`}
              />
              <path d={`M${x} ${top + 30}H${x + 28}M${x - 3} 112H${x + 31}V121H${x - 3}Z`} />
            </g>
          ))
        }
      />
    );
  if (section === 'Proteção')
    return (
      <Engraving
        draw={(hatch) => (
          <>
            <path d="M78 14L104 8Q120 26 136 8L162 14Q160 44 176 56V122H64V56Q80 44 78 14Z" />
            <Shade hatch={hatch} d="M122 24Q130 20 136 10L160 16Q158 44 174 58V120H122Z" />
            <path
              fill="none"
              d="M120 24V122M108 44L132 52M132 44L108 52M108 66L132 74M132 66L108 74M108 88L132 96M132 88L108 96"
            />
            <path d="M76 84H104V108H76ZM136 84H164V108H136Z" />
          </>
        )}
      />
    );
  if (section === 'Mercearia')
    return (
      <Engraving
        draw={(hatch) => (
          <>
            <path d="M88 36H146L160 118H74Z" />
            <Shade hatch={hatch} d="M120 38H145L158 116H120Z" />
            <path d="M84 36Q117 10 150 36Z" />
            <circle cx="117" cy="16" r="7" />
            <path fill="none" strokeWidth="8" d="M152 52Q196 50 184 82Q178 100 158 100" />
            <path d="M80 78Q56 72 46 40L58 36Q66 58 84 58Z" />
            <path fill="none" d="M46 28Q36 18 46 8M58 26Q50 16 60 4" />
          </>
        )}
      />
    );
  if (section === 'Roupas')
    return (
      <Engraving
        draw={(hatch) => (
          <>
            <path d="M14 88Q60 108 82 92L90 38Q98 14 118 28Q138 12 150 36L160 92Q184 106 228 84Q212 122 120 122Q28 122 14 88Z" />
            <Shade hatch={hatch} d="M124 28Q140 18 148 38L158 94Q182 108 220 92Q200 118 124 120Z" />
            <path fill="#1c130c" d="M85 74Q120 88 157 74L160 91Q120 106 82 91Z" />
          </>
        )}
      />
    );
  return <img src={art(PICTURES[section] ?? 'g-negocios')} alt="" />;
}

export const MOTTOS: Readonly<Record<string, string>> = {
  Armas: 'Leve no máximo quatro no corpo, mais uma faca.',
  Raras: 'Direto do estrangeiro, para quem pode pagar.',
  Munição: 'Sem coldre ou bandoleira, apanhar bala custa 2 Ações.',
  Proteção: 'Segura tiro e pancada até quebrar. Não segura explosão.',
  'Montaria e transporte': 'A montaria leva 15 de espaço. A bolsa soma mais 10.',
  Mercearia: 'Café primeiro. O resto a gente vê.',
  Armazém: 'De corda a zabumba, tem de tudo.',
  Farmácia: 'Cada frasco ocupa meia linha.',
  Roupas: 'Vestida não ocupa espaço. Guardada, meia linha.',
  Procurados: 'Quanto vale a sua cabeça, crime por crime.',
  [OWN_SECTION]: 'O que só esta mesa vende.',
};
/** O reclame no fim de uma seção: o item e o que dizem dele. */
export const ADS: Readonly<Record<string, readonly [string, string]>> = {
  Armas: ['Revólver', 'Um para cada problema'],
  Raras: ['Mauser C69', 'Quinze tiros e nenhuma explicação'],
  'Montaria e transporte': ['Sela', 'Seu traseiro agradece'],
  Mercearia: ['Café (lata)', 'Não pode faltar'],
  Armazém: ['Lanterna', 'Veja quem vem lá'],
  Farmácia: ['Tônico milagroso (frasco)', 'Cura tudo, menos arrependimento'],
  Roupas: ['Chapéu', 'Sombra que anda com você'],
};
export const RULES = [
  'A mochila leva 10 linhas. Encheu, escolha o que fica no chão.',
  'Itens de meia linha: dois ocupam uma.',
  'Pegar arma ou bala na mochila no meio do combate custa 2 Ações de Combate.',
  'Cada coldre leva até 36 balas de revólver. Cada bandoleira, até 24 de arma longa.',
  'Alcance curto ou perto: 9 m. Médio: 30 m. Longo: 90 m.',
  'A carroça leva 30 de espaço. O carro, 20.',
  'Um réis vale uns 50 reais de hoje.',
];
