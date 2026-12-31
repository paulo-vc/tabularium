import { useState } from 'react';
import { AT } from './base';
import { atT, corU, nomeEl, type F, type S } from './tipos';
import { vultoDe } from './vulto';
import { Dado, Etq, IB, Ln, cvar } from './ui';
/** Cartão da biblioteca. */
import { veste } from './mini';
export function Carta({
  f,
  on,
  fav,
  apaga,
  dup,
  salva,
  esc,
  camp,
  sel,
  fixoN,
}: {
  f: F;
  /** Modo de seleção: marcada ou não */ sel?: boolean;
  on: () => void;
  fav?: () => void;
  apaga?: () => void;
  dup?: () => void;
  salva?: () => void;
  esc?: () => void;
  camp?: () => void;
  /** já é da pessoa, só não mostra as opções */ fixoN?: boolean;
}) {
  const s = f.t === 'a' ? (f as S) : null,
    n = f.nome || 'Sem nome',
    w = veste(f),
    [mn, setMn] = useState(false),
    faz = (g?: () => void) => () => {
      setMn(false);
      g?.();
    };
  return (
    <article
      className={`ct tm ${f.t === 'c' ? 'crt ' : ''}v${w.l} ${w.fu ? 'cfu ' : ''}${w.meu ? ' meu' : ''}${sel ? ' mrc' : ''}`}
      style={{
        ...cvar(corU(f)),
        ['--kc' as string]: w.k,
        ['--tc' as string]: w.t,
        ['--ku' as string]: `url(${w.u})`,
        ['--nf' as string]: `'${w.nf[0]}'`,
        ['--nw' as string]: w.nf[1],
        ['--ns' as string]: `${(Math.min(1.7, 27 / Math.max(9, n.length), 14 / Math.max(4, ...n.split(' ').map((q) => q.length))) / (w.nf[0] === 'Ultra' ? 1.22 : w.nf[0] === 'Krona One' ? 1.4 : 1)).toFixed(2)}rem`,
      }}
    >
      <button className="ctb" aria-pressed={sel} onClick={on}>
        {sel !== undefined && (
          <i className="ctm" aria-hidden="true">
            {sel ? <Ln n="ok" s={20} /> : null}
          </i>
        )}
        {f.img.u ? (
          <img src={f.img.u} alt="" style={f.img.es ? { transform: 'scaleX(-1)' } : undefined} />
        ) : (
          <img className="sil" src={vultoDe(f.img.r)[0]} alt="" />
        )}
        <span className="ctx">
          <span className="ctp">
            <Etq v={2}>{s ? s.perf : f.t === 'c' ? nomeEl(f) : ''}</Etq>
          </span>
          <b>{n}</b>
          <small>
            {f.ocu ? 'Escondida. ' : ''}
            {s ? s.voc || s.ocup : f.t === 'c' ? f.cat : ''}
            {f.t === 'c' && f.nv > 0 && <b className="cnv">Nível {f.nv}</b>}
          </small>
          <span className="ctd">
            {AT.map(([k]) => (
              <Dado key={k} d={atT(f, k)} s={28} />
            ))}
          </span>
          <span className="ctv">
            {s && s.nv > 0 && (
              <i>
                Nível <b>{s.nv}</b>
              </i>
            )}
            {f.pvM === 999 ? (
              <i>Não dá para ferir</i>
            ) : (
              <i>
                <b>{f.pvM}</b> PV
              </i>
            )}
            {f.pdM > 0 && (
              <i>
                <b>{f.pdM}</b> PD
              </i>
            )}
          </span>
        </span>
      </button>
      {!apaga && !fixoN && <span className="ori">Exemplo</span>}
      {apaga && sel === undefined && (
        <div className="cto">
          <IB n="fav" t={f.fav ? 'Tirar dos favoritos' : 'Favorito'} a={f.fav} s={18} on={fav!} />
          <button
            type="button"
            className="ib ctn"
            aria-label={`Mais opções de ${n}`}
            aria-expanded={mn}
            onClick={() => setMn(!mn)}
          >
            <span aria-hidden="true">⋮</span>
          </button>
        </div>
      )}
      {mn && (
        <div className="ctq">
          <button type="button" className="b s" onClick={faz(salva)}>
            Salvar
          </button>
          <button type="button" className="b s" onClick={faz(dup)}>
            Duplicar
          </button>
          {esc && (
            <button type="button" className="b s" onClick={faz(esc)}>
              {f.ocu ? 'Mostrar' : 'Esconder'}
            </button>
          )}
          {camp && (
            <button type="button" className="b s" onClick={faz(camp)}>
              Pôr em pasta
            </button>
          )}
          <button type="button" className="b s apg" onClick={faz(apaga)}>
            Apagar
          </button>
          <button type="button" className="lk" onClick={() => setMn(false)}>
            Fechar
          </button>
        </div>
      )}
    </article>
  );
}
