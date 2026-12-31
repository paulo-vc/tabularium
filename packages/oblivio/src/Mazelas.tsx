import { useState } from 'react';
import { comMazelas, feridasDe, imuneA } from './automacao';
import { dado } from './dados';
import { FARDOS, MAZELAS, MENOS_REGIOES, PROTESE } from './textos';
import { Area, Conta, Desenho, useFicha } from './ui';

export function Mazelas() {
  const { s, up } = useFicha();
  const [sorteado, setSorteado] = useState(0);
  const marca = (onde: 'maz' | 'fardos', k: string) =>
    up(onde, (antes) => ({ ...antes, [onde]: { ...antes[onde], [k]: !antes[onde][k] } }));
  return (
    <>
      <div className="sub comBotao">
        Fardos (1d6, permanentes)
        <button className="espb largo" onClick={() => setSorteado(dado(6))}>
          Rolar 1d6
        </button>
      </div>
      {sorteado > 0 && (
        <div className="opt" role="status">
          Caiu <b>{sorteado}</b>: {FARDOS[sorteado - 1].n}.{' '}
          {!s.fardos[FARDOS[sorteado - 1].k] && (
            <button className="espb largo" onClick={() => marca('fardos', FARDOS[sorteado - 1].k)}>
              Marcar
            </button>
          )}
        </div>
      )}
      <div className="fardos">
        {FARDOS.map(({ k, n, x }, i) => (
          <details key={k} data-on={s.fardos[k] ? '' : undefined}>
            <summary>
              <button
                className="mk"
                role="checkbox"
                aria-checked={!!s.fardos[k]}
                aria-label={`Fardo: ${n}`}
                onClick={(evento) => {
                  evento.preventDefault();
                  marca('fardos', k);
                }}
              />
              <Desenho n={`far_${k}`} className="mzic" />
              <span className="nm">
                {i + 1} · {n}
              </span>
              <span className="ar">▾</span>
            </summary>
            <div className="body-t">{x}</div>
          </details>
        ))}
      </div>
      <div className="sub">Mazelas</div>
      {MAZELAS.map(({ k, n, x }) => {
        const imune = imuneA(s, k);
        return (
          <div key={k} className={`mzrow${s.maz[k] ? ' on' : ''}`}>
            <button
              className="mzhead"
              role="checkbox"
              aria-checked={!!s.maz[k]}
              disabled={imune && !s.maz[k]}
              onClick={() =>
                s.maz[k]
                  ? up('maz', ({ feridas: _, ...antes }) => ({
                      ...antes,
                      ...(k !== 'ferida' && _ ? { feridas: _ } : {}),
                      maz: { ...antes.maz, [k]: false },
                    }))
                  : up('maz', (antes) => comMazelas(antes, [k]))
              }
            >
              <Desenho n={`maz_${k}`} className="mzic" />
              <span className="ck" />
              <span className="nm">
                {n}
                {imune && <span className="badge"> · imune</span>}
              </span>
            </button>
            {k === 'ferida' && s.maz[k] && (
              <Conta
                l="Quantas Feridas"
                v={feridasDe(s)}
                min={1}
                on={(feridas) => up('maz', (antes) => ({ ...antes, feridas }))}
              />
            )}
            <div className="mzdesc">{x}</div>
          </div>
        );
      })}
      <Area
        placeholder="outras mazelas..."
        aria-label="Outras mazelas"
        v={s.mazoutras}
        on={(mazoutras) => up('campo maz', (antes) => ({ ...antes, mazoutras }))}
      />
      <div className="sub">Com menos regiões (escolha 1 habilidade)</div>
      {MENOS_REGIOES.map(([nome, texto]) => (
        <div key={nome} className="opt">
          <b>{nome}</b> — {texto}
        </div>
      ))}
      <div className="sub">Prótese</div>
      <div className="opt">{PROTESE}</div>
      <Area
        placeholder="minha escolha..."
        aria-label="Minha escolha com menos regiões"
        v={s.menosreg}
        on={(menosreg) => up('campo menos', (antes) => ({ ...antes, menosreg }))}
      />
    </>
  );
}
