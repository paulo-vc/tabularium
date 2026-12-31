/* PV e PD: a barra de arrastar, a janela de dano e cura, e o que gasta PD. */
import { useState, type CSSProperties } from 'react';
import { temC } from './dados-cond';
import { custoH, ehImp, etiq, nBar, type F } from './tipos';
import { perde } from './teste';
import { Mod, Ric, Tg, useApp } from './ui';
import { Impeto, Rolar, Zerou } from './Rolar';
import { Conjura } from './Rit';
import { Ih } from './Simb';

export type Vk = 'pv' | 'pd';
const maxDe = (f: F, k: Vk) => (k === 'pv' ? f.pvM : f.pdM);

/** Põe o valor na ficha e abre o teste de quem chegou a zero. */
const usePoe = () => {
  const { f, up, open } = useApp();
  return (k: Vk, n: number, extra?: (x: F) => F) => {
    if (!f) return;
    const v = Math.max(0, Math.min(maxDe(f, k), n));
    if (v === f[k] && !extra) return;
    up(k, (x) => ({ ...(extra ? extra(x) : x), [k]: v }) as F);
    if (!v && f[k] > 0) open(<Zerou k={k} />);
  };
};

export function Vital({ k }: { k: Vk }) {
  const { f: f0, open } = useApp(),
    f = f0!,
    poe = usePoe(),
    M = maxDe(f, k),
    v = f[k],
    n = nBar(f, k),
    [puxa, setPuxa] = useState<number | null>(null),
    [ant, setAnt] = useState({ v, d: 0, i: 0 });
  /* o quanto mudou aparece por um instante, também quando foi o mestre que mexeu */
  if (ant.v !== v) setAnt({ v, d: v - ant.v, i: ant.i + 1 });
  if (!M) return null;
  const mostra = puxa ?? v,
    p = mostra / M,
    solta = () => {
      if (puxa === null) return;
      setPuxa(null);
      poe(k, puxa);
    },
    meio = k === 'pv' && mostra > 0 && mostra <= M / 2;
  return (
    <div
      className={`vt ${k}${p <= 0.25 ? ' mal' : ''}`}
      role="group"
      aria-label={n}
      style={{ '--p': `${p * 100}%` } as CSSProperties}
    >
      <div className="vtc">
        <b className="vtl">{n}</b>
        <span className="vtn">
          {mostra}
          <small>/{M}</small>
        </span>
        {ant.d !== 0 && puxa === null && (
          <em key={ant.i} className={ant.d < 0 ? 'mn' : 'mx'} aria-hidden="true">
            {ant.d < 0 ? `−${-ant.d}` : `+${ant.d}`}
          </em>
        )}
        {k === 'pv' && f.pa > 0 && f.t === 'a' && <span className="vts">Armadura {f.pa}</span>}
        {meio && <span className="vts at">Metade</span>}
        {mostra === 0 && <span className="vts at">Zerou</span>}
        <span className="vta">
          <button type="button" disabled={!v} onClick={() => open(<Muda k={k} />)}>
            {k === 'pv' ? 'Dano' : 'Gastar'}
          </button>
          <button type="button" disabled={v >= M} onClick={() => open(<Muda k={k} mais />)}>
            {k === 'pv' ? 'Curar' : 'Recuperar'}
          </button>
        </span>
      </div>
      <div className="vtb">
        <button
          type="button"
          aria-label={`${n}: menos 1`}
          disabled={!v}
          onClick={() => poe(k, v - 1)}
        >
          −
        </button>
        <div className="vtr">
          <u />
          <s />
          <input
            type="range"
            min={0}
            max={M}
            value={mostra}
            aria-label={`${n}: arraste para mudar`}
            onChange={(e) => setPuxa(Number(e.target.value))}
            onPointerUp={solta}
            onPointerCancel={() => setPuxa(null)}
            onKeyUp={solta}
            onBlur={solta}
          />
        </div>
        <button
          type="button"
          aria-label={`${n}: mais 1`}
          disabled={v >= M}
          onClick={() => poe(k, v + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

const RAPIDO = [1, 2, 3, 5, 10];
/** Dano, cura, gasto ou recuperação, com a conta à vista antes de confirmar. */
export function Muda({ k, mais = false }: { k: Vk; mais?: boolean }) {
  const { f: f0, close } = useApp(),
    f = f0!,
    poe = usePoe(),
    [soma, setSoma] = useState(mais),
    [q, setQ] = useState(0),
    [ar, setAr] = useState(false),
    [rd, setRd] = useState(true),
    M = maxDe(f, k),
    v = f[k],
    n = nBar(f, k),
    pv = k === 'pv',
    red = pv && !soma && f.t === 'c' ? f.rd : 0,
    temPa = pv && !soma && f.t === 'a' && f.pa > 0,
    extra = !pv && !soma && q > 0 && temC(f, 'alquebrado') ? 1 : 0,
    vale = soma ? q : Math.max(0, q + extra - (rd ? red : 0) - (ar && temPa ? 10 : 0)),
    fim = soma ? Math.min(M, v + vale) : Math.max(0, v - vale),
    falta = !pv && !soma && q + extra > v,
    nome = pv ? (soma ? 'Curar' : 'Levar') : soma ? 'Recuperar' : 'Gastar';
  return (
    <Mod t={pv ? 'Dano e cura' : 'Gastar e recuperar'} w={460}>
      <form
        className="vtm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!q || falta) return;
          close();
          poe(k, fim, ar && temPa ? (x) => ({ ...x, pa: Math.max(0, x.pa - 1) }) as F : undefined);
        }}
      >
        <div className="vto" role="group" aria-label="O que fazer">
          {([false, true] as const).map((z) => (
            <button
              key={String(z)}
              type="button"
              aria-pressed={soma === z}
              onClick={() => setSoma(z)}
            >
              {pv ? (z ? 'Cura' : 'Dano') : z ? 'Recuperar' : 'Gastar'}
            </button>
          ))}
        </div>
        <input
          className="vtq"
          autoFocus
          inputMode="numeric"
          aria-label="Quanto"
          placeholder="0"
          value={q || ''}
          onChange={(e) => setQ(Math.min(999, Number(e.target.value.replace(/\D/g, '')) || 0))}
        />
        <div className="vtk">
          {RAPIDO.map((z) => (
            <button key={z} type="button" onClick={() => setQ(Math.min(999, q + z))}>
              +{z}
            </button>
          ))}
          <button type="button" disabled={!q} onClick={() => setQ(0)}>
            Limpar
          </button>
        </div>
        {temPa && (
          <Tg l="Gastar 1 de armadura" x={`Tira 10 do dano. Tem ${f.pa}`} v={ar} on={setAr} />
        )}
        {red > 0 && <Tg l={`Descontar a redução ${red}`} v={rd} on={setRd} />}
        {extra > 0 && <p className="di">Alquebrado: gasta 1 a mais.</p>}
        <p className={`vtz${falta || (!soma && q > 0 && fim === 0) ? ' at' : ''}`} role="status">
          {n} {v} <span aria-label="vai para">→</span> <b>{fim}</b>
          {falta ? <small>Não tem {n} suficiente</small> : null}
          {!falta && !soma && q > 0 && fim === 0 ? <small>Chega a zero</small> : null}
        </p>
        <button className="b p gr" type="submit" disabled={!q || falta}>
          {nome} {vale} {pv ? (soma ? 'de PV' : 'de dano') : n}
        </button>
      </form>
    </Mod>
  );
}

const custo = (h: F['hab'][number]) => parseInt(custoH(h), 10) || 0;
export const temUso = (f: F) => f.rit.length > 0 || f.hab.some((h) => custo(h) > 0 || ehImp(h));
/** Tudo o que gasta PD ou ímpeto, num lugar só. */
export function Usar() {
  const { f: f0, up, open, close, toast } = useApp(),
    f = f0!,
    l = f.hab.filter((h) => custo(h) > 0 || ehImp(h)),
    a = temC(f, 'alquebrado') ? 1 : 0;
  return (
    <Mod t="Usar habilidade" w={620}>
      <div className="grid gap-4">
        <p>
          Você tem{' '}
          <b className="ca">
            {f.pd} {nBar(f, 'pd')}
          </b>
          .{a ? ' Alquebrado: cada uso gasta 1 a mais.' : ''}
        </p>
        {l.map((h) => {
          const c = custo(h),
            teste = !!h.uso && (!!h.uso.d || !!h.uso.ps?.length);
          return (
            <div key={h.id} className="hb">
              <h3>
                <Ih n={h.n} s={26} />
                {h.n}
                {etiq(h) && <small>{etiq(h)}</small>}
              </h3>
              <div className="ric">
                <Ric t={h.x} />
              </div>
              <div className="lin">
                {ehImp(h) ? (
                  <button className="b s p" onClick={() => open(<Impeto />)}>
                    Gastar ímpeto ({f.imp})
                  </button>
                ) : (
                  <button
                    className="b s p"
                    disabled={c + a > f.pd}
                    onClick={() => {
                      up(h.n, (x) => perde(x, 'pd', c));
                      if (f.pd - c - a <= 0) open(<Zerou k="pd" />);
                      else close();
                      toast(`${h.n}: −${c + a} ${nBar(f, 'pd')}`);
                    }}
                  >
                    Gastar {c + a} {nBar(f, 'pd')}
                  </button>
                )}
                {teste && (
                  <button
                    className="b s"
                    onClick={() =>
                      open(
                        <Rolar
                          p={
                            h.uso!.ps?.[0] ??
                            (h.uso!.at === 'f' ? 'atle' : h.uso!.at === 'e' ? 'pers' : 'perc')
                          }
                        />,
                      )
                    }
                  >
                    Usar num teste
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {f.rit.map((r) => (
          <button key={r.id} className="b" onClick={() => open(<Conjura id={r.id} />)}>
            {r.n || 'Ritual'}, {r.pd} PD
          </button>
        ))}
      </div>
    </Mod>
  );
}
