/* Objetos anômalos e itens amaldiçoados: a biblioteca, e transformar um item comum. */
import { useState } from 'react';
import { ANOM, GAN, NAN, nomeA, poeA } from './dados-anom';
import { doJogo, doMyst } from './dados-elem';
import { noUmb } from './dados-nivel';
import { uid, type F, type It } from './tipos';
import { EscEl, Selo, corDe } from './Elem';
import { Busca, Fd, Mod, Ric, Seg, Tx, cvar, hit, useApp } from './ui';
export function Anom() {
  const { f: f0, up, toast, close, edita } = useApp(),
    f = f0!,
    [umb, setU] = useState(noUmb(f)),
    EL = umb ? doMyst() : doJogo(),
    [e0, setE] = useState(''),
    e = EL.some((z) => z.n === e0) ? e0 : EL[0].n,
    [q, setQ] = useState(''),
    l = ANOM.filter(
      (z) => EL.some((y) => y.n === z.e) && (q ? hit(q, z.n, z.x, z.e, z.cu) : z.e === e),
    );
  const cria = () => {
    up(
      'item',
      (x) => ({ ...x, it: [...x.it, { id: uid(), n: '', e: 1, x: '', el: e, cu: '' }] }) as F,
    );
    close();
    edita('itens');
    toast('Criado no fim da lista de itens');
  };
  return (
    <Mod
      t={umb ? 'Objetos Anômalos' : 'Itens amaldiçoados'}
      w={920}
      foot={
        <>
          <p className="flex-1 di">Cada um faz algo que nada comum faz, e cobra por isso.</p>
          <button className="b" onClick={cria}>
            Criar o meu
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <Seg
          o={
            [
              ['o', 'Amaldiçoados, de Ordem'],
              ['u', 'Anômalos, do Mysterium'],
            ] as const
          }
          v={umb ? 'u' : 'o'}
          on={(v) => {
            setU(v === 'u');
            setQ('');
          }}
        />
        <p className="cta">
          São <b>exemplos criados para esta ficha</b>, não vêm do playtest nem do livro. Use, mude
          ou ignore.
        </p>
        <div className="lin">
          <div className="jts">
            {EL.map((z) => (
              <button
                key={z.n}
                type="button"
                className={!q && e === z.n ? 'on' : ''}
                aria-pressed={!q && e === z.n}
                style={cvar(corDe(z.n))}
                onClick={() => {
                  setQ('');
                  setE(z.n);
                }}
              >
                <Selo e={z.n} s={28} />
                <span className="rtn">{z.n}</span>
              </button>
            ))}
          </div>
          <Busca v={q} on={setQ} p="Buscar em todos" />
        </div>
        {!l.length && <p className="vaz">Nada com esse nome.</p>}
        <div className="hls">
          {l.map((z) => {
            const t = f.it.some((y) => y.n === z.n);
            return (
              <article key={z.n} className={t ? 'on' : ''} style={cvar(corDe(z.e))}>
                <header>
                  <Selo e={z.e} s={48} />
                  <span>
                    <b className="rtn">{z.n}</b>
                    <small>
                      {z.e}. {GAN[z.g]}
                      {z.g > 1 ? `, nível ${NAN[z.g]} em diante` : ''}.{' '}
                      {z.s ? `${z.s} ${z.s > 1 ? 'espaços' : 'espaço'}` : 'Não ocupa espaço'}
                    </small>
                  </span>
                </header>
                <p className="di">{z.d}</p>
                <div className="ric">
                  <Ric t={`${z.x[0].toUpperCase()}${z.x.slice(1)}.`} />
                </div>
                <div className="ric cob">
                  <Ric t={`*Cobra:* ${z.cu}.`} />
                </div>
                <button
                  className={`b s jsf${t ? '' : ' p'}`}
                  onClick={() => {
                    up(
                      'item',
                      (x) =>
                        ({
                          ...x,
                          it: t ? x.it.filter((y) => y.n !== z.n) : [...x.it, poeA(z)],
                        }) as F,
                    );
                    toast(t ? 'Tirado' : 'Posto nos itens');
                  }}
                >
                  {t ? 'Tirar' : 'Pôr na ficha'}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </Mod>
  );
}
/** Dentro de cada item: dá um elemento e um preço a qualquer coisa. */
export function EdAn({ q, on }: { q: It; on: (o: Partial<It>) => void }) {
  const { f } = useApp();
  return (
    <details open={!!q.el && !q.n}>
      <summary>{q.el ? `Elemento: ${q.el}` : `Tornar ${nomeA(f, true)}`}</summary>
      <div className="grid gap-3 mt-2">
        <EscEl v={q.el ?? ''} on={(el) => on({ el })} />
        <Fd l="O que ele cobra">
          <Tx
            area
            rows={2}
            v={q.cu ?? ''}
            on={(cu) => on({ cu })}
            placeholder="Quem usa perde 1 PD"
            maxLength={240}
          />
        </Fd>
        {(q.el || q.cu) && (
          <button
            type="button"
            className="lk jsf"
            onClick={() => on({ el: undefined, cu: undefined })}
          >
            Voltar a ser comum
          </button>
        )}
      </div>
    </details>
  );
}
