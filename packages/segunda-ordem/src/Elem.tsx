/* Escolher, criar e mudar elementos. */
import { useState, type ReactNode } from 'react';
import { pick } from './arq';
import { noUmb } from './dados-nivel';
import {
  acha,
  doJogo,
  doMyst,
  fixoE,
  grava,
  lista,
  oficial,
  soMeus,
  todosE,
  useElem,
  type El,
} from './dados-elem';
import { UMB, umb } from './dados-umbral';
import { SIMBS, selImg, selo } from './selos';
import { Etq, Fd, IB, Ln, Mod, Tx, cvar, useApp } from './ui';
export const Selo = ({ e, s = 46 }: { e: string; s?: number }) => {
  useElem();
  const u = selImg(e);
  return u ? (
    <img className="slr" src={u} alt="" width={s} height={s} />
  ) : (
    <svg viewBox="-50 -50 100 100" width={s} height={s} className="slr" aria-hidden="true">
      <path
        d={selo(e)}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.200"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
export const corDe = (e: string) => acha(e)?.c ?? '#cf9a26';
async function reduz(f: Blob): Promise<string> {
  const u = URL.createObjectURL(f);
  try {
    const im = await new Promise<HTMLImageElement>((ok, no) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => no(new Error('Não consegui abrir essa imagem.'));
        i.src = u;
      }),
      N = 200,
      c = document.createElement('canvas'),
      q = Math.min(N / im.width, N / im.height);
    c.width = c.height = N;
    c.getContext('2d')!.drawImage(
      im,
      (N - im.width * q) / 2,
      (N - im.height * q) / 2,
      im.width * q,
      im.height * q,
    );
    return c.toDataURL('image/webp', 0.85);
  } finally {
    URL.revokeObjectURL(u);
  }
}
function EdE({ e0, fim }: { e0: El | null; fim: (n?: string) => void }) {
  const { toast } = useApp(),
    [e, setE] = useState<El>(e0 ?? { n: '', c: '#3fa7a0', s: 'Estrela' }),
    M = (o: Partial<El>) => setE({ ...e, ...o }),
    img = e.s.startsWith('data:'),
    fx = !!e0 && fixoE(e0.n),
    dup = !!e.n.trim() && e.n.trim() !== e0?.n && !!acha(e.n.trim());
  const salva = () => {
    const n = { ...e, n: e.n.trim() },
      l = lista();
    if (
      !grava(e0 && l.some((q) => q.n === e0.n) ? l.map((q) => (q.n === e0.n ? n : q)) : [...l, n])
    )
      toast('A memória do navegador encheu');
    fim(n.n);
  };
  return (
    <div className="cx elx" style={cvar(e.c)}>
      <div className="rtc">
        {img ? (
          <img className="slr" src={e.s} alt="" width={96} height={96} />
        ) : (
          <svg viewBox="-50 -50 100 100" width={96} height={96} className="slr" aria-hidden="true">
            <path
              d={selo(e.s)}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <div className="grid gap-2 flex-1">
          <Etq v={3}>{e.n || 'Nome do elemento'}</Etq>
          <Fd l="Nome">
            <Tx v={e.n} on={(n) => !fx && M({ n })} placeholder="Salitre" maxLength={30} />
          </Fd>
        </div>
      </div>
      {dup && <p className="cta ru">Já existe um elemento com esse nome.</p>}
      <label className="fd">
        <span className="lab">Cor</span>
        <span className="lin nw">
          <input
            type="color"
            value={e.c}
            onChange={(x) => M({ c: x.target.value })}
            aria-label="Cor"
          />
          <Tx
            aria-label="Código da cor"
            v={e.c}
            on={(c) => /^#[0-9a-f]{0,6}$/i.test(c) && setE({ ...e, c })}
          />
        </span>
      </label>
      <div>
        <p className="lab">Símbolo</p>
        <div className="sbg">
          {SIMBS.map((s) => (
            <button
              key={s}
              type="button"
              className={e.s === s ? 'on' : ''}
              aria-pressed={e.s === s}
              aria-label={s}
              title={s}
              onClick={() => M({ s })}
            >
              <svg viewBox="-50 -50 100 100" width={44} height={44} aria-hidden="true">
                <path
                  d={selo(s)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.500"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="b s mt-2"
          onClick={async () => {
            const a = await pick('image/*');
            if (!a) return;
            try {
              M({ s: await reduz(a) });
            } catch (x) {
              toast((x as Error).message);
            }
          }}
        >
          <Ln n="img" s={18} />
          {img ? 'Trocar a imagem' : 'Usar uma imagem minha'}
        </button>
        <p className="di mt-1">PNG sem fundo fica melhor.</p>
      </div>
      <div className="lin">
        <button
          type="button"
          className="b p"
          disabled={!e.n.trim() || dup || !/^#[0-9a-f]{6}$/i.test(e.c)}
          onClick={salva}
        >
          Guardar elemento
        </button>
        <button type="button" className="b" onClick={() => fim()}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
/** O que o elemento é, em poucas linhas, e as criaturas dele. usa: põe uma delas na ficha que está sendo feita. */
export function Sobre({
  n,
  usa,
  ab,
}: {
  n: string;
  usa?: (nome: string, desc: string) => void;
  ab?: boolean;
}) {
  const q = umb(n);
  if (!q) return null;
  return (
    <details className="ops umb" open={ab} style={cvar(corDe(n))}>
      <summary>Sobre {n}</summary>
      <div className="grid gap-3">
        {q.f && <p className="lead">{q.f}</p>}
        <p>
          <b className="ca">{q.h}.</b> {q.x}
        </p>
        <div className="g2">
          {q.si.map(([a, b]) => (
            <p key={a}>
              <b className="ca">{a}.</b> {b}
            </p>
          ))}
        </div>
        {q.cr.length > 0 ? (
          <div className="opl folg">
            {q.cr.map(([a, b]) =>
              usa ? (
                <button key={a} type="button" onClick={() => usa(a, b)}>
                  <b>{a}</b>
                  <small>{b}</small>
                </button>
              ) : (
                <div key={a} className="cx">
                  <b className="ca">{a}</b>
                  <p className="di">{b}</p>
                </div>
              ),
            )}
          </div>
        ) : UMB.includes(q) ? (
          <p className="di">Ainda sem criaturas escritas.</p>
        ) : null}
        {usa && q.cr.length > 0 && (
          <p className="di">Toque numa para pôr o nome e a aparência na ficha.</p>
        )}
      </div>
    </details>
  );
}
/** A janela com todos os elementos. */
export function Elementos({ on, volta }: { on?: (n: string) => void; volta?: () => void }) {
  const l = useElem(),
    { toast, close } = useApp(),
    [ed, setEd] = useState<El | null | undefined>(on ? null : undefined),
    Li = ({ q }: { q: El }) => {
      const meu = l.some((z) => z.n === q.n),
        fx = fixoE(q.n);
      return (
        <div style={cvar(q.c)}>
          <Selo e={q.n} s={54} />
          <b>{q.n}</b>
          <button className="b s" onClick={() => setEd(q)}>
            Mudar
          </button>
          {meu &&
            (fx ? (
              <button
                className="lk"
                onClick={() => {
                  grava(l.filter((z) => z.n !== q.n));
                  toast('Voltou ao original');
                }}
              >
                Original
              </button>
            ) : (
              <IB n="x" s={17} t={`Apagar ${q.n}`} on={() => grava(l.filter((z) => z.n !== q.n))} />
            ))}
        </div>
      );
    };
  return (
    <Mod t="Elementos" w={760} on={volta}>
      <div className="grid gap-5">
        {ed !== undefined ? (
          <EdE
            key={ed?.n ?? 'novo'}
            e0={ed}
            fim={(n) => {
              setEd(undefined);
              if (n && on) {
                on(n);
                (volta ?? close)();
              }
            }}
          />
        ) : (
          <>
            <button className="b p jsf" onClick={() => setEd(null)}>
              Criar elemento
            </button>
            {soMeus().length > 0 && (
              <section>
                <h3>Criados por você</h3>
                <div className="ell">
                  {soMeus().map((q) => (
                    <Li key={q.n} q={q} />
                  ))}
                </div>
              </section>
            )}
            <section>
              <h3>Mysterium</h3>
              <div className="ell">
                {doMyst().map((q) => (
                  <div key={q.n} className="ex">
                    <Li q={q} />
                    <Sobre n={q.n} />
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3>Ordem Paranormal</h3>
              <div className="ell">
                {doJogo().map((q) => (
                  <div key={q.n} className="ex">
                    <Li q={q} />
                    <Sobre n={q.n} />
                  </div>
                ))}
              </div>
            </section>
            <p className="di">
              Os que você criar ou mudar vão junto quando salvar em JSON. Apagar um elemento não
              apaga as fichas que usam ele.
            </p>
          </>
        )}
      </div>
    </Mod>
  );
}
/** Botões para escolher o elemento, separados por origem. */
export function EscEl({
  v,
  on,
  l = 'Elemento',
  usa,
}: {
  v: string;
  on: (n: string) => void;
  l?: string;
  usa?: (nome: string, desc: string) => void;
}) {
  useElem();
  const { f, open, close } = useApp(),
    hg = noUmb(f),
    [nv, setNv] = useState(false),
    G = (t: string, L: El[], fim?: ReactNode) => (
      <div>
        <p className="lab">{t}</p>
        <div className="ese">
          {L.map((q) => (
            <button
              key={q.n}
              type="button"
              style={cvar(q.c)}
              className={v === q.n ? 'on' : ''}
              aria-pressed={v === q.n}
              onClick={() => on(q.n)}
            >
              <Selo e={q.n} s={34} />
              <b>{q.n}</b>
            </button>
          ))}
          {fim}
        </div>
      </div>
    );
  return (
    <div className="grid gap-3">
      {hg ? (
        G(`${l} do Umbral`, doMyst())
      ) : (
        <>
          {G(l, doJogo())}
          {G('Mysterium', doMyst())}
        </>
      )}
      {G(
        'Seus',
        soMeus(),
        <>
          {v && !acha(v) && (
            <button type="button" className="on" aria-pressed>
              <b>{v}</b>
            </button>
          )}
          <button type="button" className="mais" onClick={() => setNv(!nv)}>
            <Ln n="lapis" s={22} />
            <b>Criar elemento</b>
          </button>
        </>,
      )}
      {nv && (
        <EdE
          e0={null}
          fim={(n) => {
            setNv(false);
            if (n) on(n);
          }}
        />
      )}
      {hg && (
        <details className="ops" open={oficial(v)}>
          <summary>Elementos de Ordem</summary>
          {G('', doJogo())}
        </details>
      )}
      <Sobre key={v} n={v} usa={usa} />
      <button type="button" className="lk jsf" onClick={() => open(<Elementos volta={close} />)}>
        Mudar cor ou símbolo
      </button>
    </div>
  );
}
export { oficial };
/** Segundo elemento da criatura, para quem mistura dois. */
export function EscEl2({ v, e, on }: { v: string; e: string; on: (n: string) => void }) {
  useElem();
  return (
    <details className="ops" open={!!v}>
      <summary>{v ? `Segundo elemento: ${v}` : 'Misturar com outro elemento'}</summary>
      <div className="lin mt-2">
        {v && (
          <button type="button" className="b s" onClick={() => on('')}>
            Só um elemento
          </button>
        )}
        {todosE()
          .filter((q) => q.n !== e)
          .map((q) => (
            <button
              key={q.n}
              type="button"
              className={`b s${v === q.n ? ' sel' : ''}`}
              aria-pressed={v === q.n}
              onClick={() => on(v === q.n ? '' : q.n)}
            >
              <Selo e={q.n} s={20} />
              {q.n}
            </button>
          ))}
      </div>
    </details>
  );
}
