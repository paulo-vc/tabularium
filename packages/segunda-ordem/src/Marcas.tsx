/* Lesões e traumas: o que a pessoa tem, a tabela inteira, e pôr direto dela. */
import { useState } from 'react';
import { LES, TRA, bonP, faixa, levaQ, rolaQ, type Qd } from './dados-queda';
import { Zerou } from './Rolar';
import { som } from './som';
import { IB, Mod, Pn, Tx, useApp } from './ui';
import type { F } from './tipos';
type K = 'pv' | 'pd';
const ini = (l: string, n: string) => l.toLowerCase().startsWith(n.toLowerCase());
/** Tira uma marca e devolve o que ela tinha baixado do máximo. */
const tira = (f: F, k: K, i: number): F => {
  const L = k === 'pv' ? f.les : f.tra,
    q = L[i],
    n = L.filter((_, j) => j !== i);
  return {
    ...f,
    ...(k === 'pv' ? { les: n } : { tra: n }),
    ...(ini(q, 'Laceração') ? { pvM: f.pvM + 2 } : {}),
    ...(ini(q, 'Determinação quebrada') ? { pdM: f.pdM + 2 } : {}),
  } as F;
};
export const TabQ = ({
  k,
  r,
  tem,
  poe,
}: {
  k: K;
  r?: Qd | null;
  tem?: string[];
  poe?: (q: Qd) => void;
}) => (
  <div className="mqt">
    {(k === 'pv' ? LES : TRA).map((q) => {
      const ja = !!tem?.some((z) => ini(z, q.n));
      return (
        <div key={q.n} className={r === q ? 'on' : ja ? 'ja' : ''}>
          <i>{faixa(q)}</i>
          <p>
            <b>{q.n}</b>
            <span>{q.x}</span>
          </p>
          {poe && (
            <button type="button" className="b s" disabled={ja && !q.rep} onClick={() => poe(q)}>
              {ja && !q.rep ? 'Já tem' : q.so ? 'Aplicar' : 'Pôr'}
            </button>
          )}
        </div>
      );
    })}
  </div>
);
function Uma({ k }: { k: K }) {
  const { f: f0, up, open, toast } = useApp(),
    f = f0!,
    V = k === 'pv',
    L = V ? f.les : f.tra,
    [r, setR] = useState<{ q: Qd; v: number; b: number } | null>(null),
    [ed, setEd] = useState(-1),
    b = bonP(f),
    poe = (q: Qd) => {
      up(V ? 'lesão' : 'trauma', (x) => levaQ(x, k, q));
      toast(q.so ? `${q.n}: aplicado` : `${q.n} anotado`);
    },
    rola = () => {
      som('dado');
      const x = rolaQ(f, k);
      setR(x);
      poe(x.q);
    };
  return (
    <section className="grid gap-3">
      <h3>{V ? 'Lesões' : 'Traumas'}</h3>
      {L.map((q, i) => {
        const p = q.indexOf(': '),
          n = p > 0 ? q.slice(0, p) : q,
          x = p > 0 ? q.slice(p + 2) : '';
        return (
          <div key={i} className="mqa">
            {ed === i ? (
              <Tx
                aria-label={V ? 'Lesão' : 'Trauma'}
                v={q}
                placeholder={V ? 'Braço quebrado' : 'Não fica de costas para portas'}
                on={(v) =>
                  up(
                    'campo marca',
                    (z) =>
                      ({
                        ...z,
                        ...(V
                          ? { les: z.les.map((w, j) => (j === i ? v : w)) }
                          : { tra: z.tra.map((w, j) => (j === i ? v : w)) }),
                      }) as F,
                  )
                }
              />
            ) : (
              <p>
                <b>{n || 'Sem nome'}</b>
                {x && <span>{x}</span>}
              </p>
            )}
            <IB n="lapis" s={16} t={`Mudar ${n}`} on={() => setEd(ed === i ? -1 : i)} />
            <IB
              n="x"
              s={17}
              t={`Tirar ${n}`}
              on={() => {
                up('tirar marca', (z) => tira(z, k, i));
                setEd(-1);
              }}
            />
          </div>
        );
      })}
      {!L.length && <p className="di">Nenhuma.</p>}
      <div className="cta">
        <p>
          {V
            ? 'Zerou o PV? Teste Vigor, dificuldade 7. Se falhar, role o d20 na tabela.'
            : 'Zerou o PD por algo de fora, como um susto? Teste Disciplina, dificuldade 7. Se falhar, role o d20 na tabela.'}{' '}
          A dificuldade sobe 3 a cada teste da cena.
        </p>
        <div className="lin mt-2">
          {f.t === 'a' && (
            <button type="button" className="b s p" onClick={() => open(<Zerou k={k} />)}>
              Fazer o teste
            </button>
          )}
          <button type="button" className="b s" onClick={rola}>
            Rolar o d20{b ? ` +${b}` : ''}
          </button>
          <button
            type="button"
            className="b s"
            onClick={() => {
              up(
                'marca',
                (z) => ({ ...z, ...(V ? { les: [...z.les, ''] } : { tra: [...z.tra, ''] }) }) as F,
              );
              setEd(L.length);
            }}
          >
            Escrever a minha
          </button>
        </div>
        {r && (
          <p className="mt-2" role="status">
            <b className="ca">
              {r.v}
              {r.b ? ` +${r.b}` : ''}: {r.q.n}.
            </b>{' '}
            {r.q.x}
          </p>
        )}
      </div>
      <details className="ops" open>
        <summary>{V ? 'Tabela de lesões' : 'Tabela de traumas'}</summary>
        <TabQ k={k} r={r?.q} tem={L} poe={poe} />
      </details>
    </section>
  );
}
export const Marcas = () => (
  <div className="grid gap-6">
    <Uma k="pv" />
    <Uma k="pd" />
  </div>
);
export const MarcasM = () => (
  <Mod t="Lesões e traumas" w={1000}>
    <div className="mq2">
      <Uma k="pv" />
      <Uma k="pd" />
    </div>
  </Mod>
);
/** Para ler, na aba de regras. */
export const MarcasR = () => (
  <Pn t="Lesões e traumas" v={2}>
    <p className="mb-4">
      Com 0 PV, teste Vigor. Com 0 PD causado por algo de fora, teste Disciplina. A dificuldade é 7,
      e sobe 3 a cada teste da cena. Quem falha rola um d20 aqui, e soma 1 por patamar acima do
      primeiro.
    </p>
    <div className="mq2">
      <section>
        <h3>Lesões</h3>
        <TabQ k="pv" />
      </section>
      <section>
        <h3>Traumas</h3>
        <TabQ k="pd" />
      </section>
    </div>
  </Pn>
);
