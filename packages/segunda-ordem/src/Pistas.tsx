/* Pontos de interesse, em tabela, com uma faixa de cor para cada perícia. */
import { EVE } from './dados-casa';
import { Fragment, useRef, useState } from 'react';
import { CPE, PER, SOBRE, nmP } from './base';
import { atT, corU, novaLi, novoLo, perK, uid, type Li, type Lo, type S } from './tipos';
import {
  Busca,
  Dado,
  Esc,
  Fd,
  IB,
  Ic,
  Info,
  Ln,
  Mod,
  Pn,
  Ric,
  Seg,
  Tx,
  cvar,
  est,
  hit,
  useApp,
} from './ui';
import { rolaDs, rolaT, type Rol } from './Rolar';
import { som } from './som';
import { Botao } from './Acesso';
import { Mostra, Sabem, Soltas } from './Painel';
import { agentes } from './gente';
import { AVISO } from './dados-especial';
import { misDa } from './mis';
const ICO: [string, string][] = [
  ['lupa', 'Lupa'],
  ['casa', 'Casa'],
  ['igreja', 'Igreja'],
  ['corpo', 'Pessoa'],
  ['doc', 'Papel'],
  ['mapa', 'Mapa'],
  ['porta', 'Porta'],
  ['carro', 'Carro'],
  ['arv', 'Mata'],
];
type Nm = 1 | 2 | 3;
const nome = (l: Li, vg: Nm) => l.pn || nmP(l.p, vg);
/** Junta as linhas da mesma perícia, na ordem em que apareceram. */
const grupos = (l: Li[], vg: Nm) => {
  const g: { n: string; p: string; l: Li[] }[] = [];
  for (const q of l) {
    const n = nome(q, vg),
      a = g.find((z) => z.n === n);
    if (a) a.l.push(q);
    else g.push({ n, p: q.p, l: [q] });
  }
  return g;
};
const useLo = () => {
  const { setMesa } = useApp();
  return (id: string, g: (l: Lo) => Lo) =>
    setMesa((m) => ({ ...m, lo: m.lo.map((q) => (q.id === id ? g(q) : q)) }));
};
function Tabela({ l, vg, so }: { l: Lo; vg: Nm; so?: boolean }) {
  const app = useApp(),
    { open, setMesa, mesa } = app,
    ags = so ? [] : agentes(app).filter((q) => q.f.pv > 0),
    quem = (q: Li) => ags.filter((z) => perK(z.f, q.p).d >= q.dt).map((z) => z.n),
    dfs = mesa.df.filter((q) => q.on && q.on === l.n),
    M = useLo(),
    mv = (id: string, o: Partial<Li>) =>
      M(l.id, (z) => ({ ...z, li: z.li.map((q) => (q.id === id ? { ...q, ...o } : q)) })),
    ac = l.li.filter((q) => q.e).length;
  return (
    <article className={`tb${l.ok ? ' ok' : ''}`}>
      <header>
        <Ln n={l.ic} s={38} />
        <div>
          <h3>{l.n || 'Sem nome'}</h3>
          {l.x && <p>{l.x}</p>}
        </div>
        {l.num && <b>{l.num}</b>}
      </header>
      {!so && (
        <div className="tbb">
          <span className="pba">
            <i style={{ width: `${(ac / Math.max(1, l.li.length)) * 100}%` }} />
            {ac} de {l.li.length} achadas
          </span>
          <button className="b s p" onClick={() => open(<Investiga id={l.id} />)}>
            Investigar
          </button>
          <button className="b s" onClick={() => open(<EdLo id={l.id} vg={vg} />)}>
            Editar
          </button>
          <IB
            n="x"
            t="Tirar ponto de interesse"
            s={16}
            on={() => setMesa((m) => ({ ...m, lo: m.lo.filter((q) => q.id !== l.id) }))}
          />
        </div>
      )}
      {!so && l.n && dfs.length > 0 && (
        <div className="tdf">
          {dfs.map((d) => (
            <Botao key={d.id} d={d} />
          ))}
        </div>
      )}
      {l.des && !dfs.length && (
        <div className="tds">
          <b>
            <Ln n="cad" s={18} />
            Desafio de acesso
          </b>
          <p>
            <Ric t={l.des} />
          </p>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>Perícia</th>
            <th>DT</th>
            <th>Informação</th>
          </tr>
        </thead>
        <tbody>
          {grupos(l.li, vg).map((g) =>
            g.l.map((q, i) => (
              <Fragment key={q.id}>
                {q.con && (
                  <tr className="trv" style={est({ '--k': CPE[q.p] })}>
                    {!i && (
                      <th rowSpan={g.l.length + g.l.filter((z) => z.con).length}>
                        <Ic k={q.p} s={26} />
                        {g.n}
                      </th>
                    )}
                    <td>
                      <Ln n="cad" s={17} />
                    </td>
                    <td>
                      <i>{q.con}</i>
                    </td>
                  </tr>
                )}
                <tr style={est({ '--k': CPE[q.p] })} className={q.e ? 'ach' : ''}>
                  {!i && !q.con && (
                    <th rowSpan={g.l.length + g.l.filter((z) => z.con).length}>
                      <Ic k={q.p} s={26} />
                      {g.n}
                    </th>
                  )}
                  <td>{q.dt || '·'}</td>
                  <td>
                    <button
                      type="button"
                      aria-pressed={q.e}
                      title={q.e ? 'Achada. Toque para esconder' : 'Toque quando acharem'}
                      onClick={() => mv(q.id, { e: !q.e })}
                    >
                      <span className="cxa">{q.e && <Ln n="ok" s={15} />}</span>
                      <div className="ric">
                        <Ric t={q.x} />
                        {!q.e && ags.length > 0 && !q.con && (
                          <small className="alc">
                            {quem(q).length ? `${quem(q).join(', ')} acha sem rolar` : 'Só rolando'}
                          </small>
                        )}
                      </div>
                    </button>
                    {!so && (
                      <button
                        type="button"
                        className={`lk mst2${q.ch ? ' chv' : ''}`}
                        aria-pressed={!!q.ch}
                        onClick={() => mv(q.id, { ch: !q.ch })}
                      >
                        {q.ch ? 'É pista-chave' : 'Marcar como chave'}
                      </button>
                    )}
                    {q.e && !so && (
                      <button
                        type="button"
                        className="lk mst2"
                        onClick={() => open(<Mostra t={l.n} x={q.x} />)}
                      >
                        Mostrar
                      </button>
                    )}
                  </td>
                </tr>
              </Fragment>
            )),
          )}
        </tbody>
      </table>
      {l.fe.length > 0 && (
        <div className="tfe">
          <h4>
            <Ln n="ferr" s={19} />
            Ferramentas
          </h4>
          {l.fe.map((q) => (
            <button
              key={q.id}
              type="button"
              aria-pressed={q.e}
              className={q.e ? 'ach' : ''}
              onClick={() =>
                M(l.id, (z) => ({
                  ...z,
                  fe: z.fe.map((w) => (w.id === q.id ? { ...w, e: !w.e } : w)),
                }))
              }
            >
              <span className="cxa">{q.e && <Ln n="ok" s={15} />}</span>
              <div className="ric">
                <Ric t={`*${q.n}.* ${q.x}`} />
              </div>
            </button>
          ))}
        </div>
      )}
      {l.fim && (
        <button
          type="button"
          className="tfi"
          aria-pressed={l.ok}
          onClick={() => M(l.id, (z) => ({ ...z, ok: !z.ok }))}
        >
          <Ln n="livro" s={26} />
          <div className="ric">
            <Ric t={l.fim} />
          </div>
        </button>
      )}
      <div className="tpe" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </article>
  );
}
/** Escolhe quem investiga, dá o que o dado alcança e rola o resto. */
function Investiga({ id }: { id: string }) {
  const { mesa, lista, troca } = useApp(),
    M = useLo(),
    l = mesa.lo.find((q) => q.id === id)!,
    ag = lista().filter((q) => q.f.t === 'a'),
    [who, setW] = useState(ag[0]?.id ?? ''),
    f = ag.find((q) => q.id === who)?.f as S | undefined,
    ps = [...new Set(l.li.map((q) => q.p))],
    [p, setP] = useState(ps[0] ?? 'perc'),
    [r, setR] = useState<(Rol & { novas: number }) | null>(null),
    k = f ? perK(f, p) : null,
    tr = l.li.filter((q) => q.p === p),
    abre = (ate: number) => {
      const n = tr.filter((q) => !q.e && !q.con && q.dt <= ate).length;
      if (n)
        M(id, (z) => ({
          ...z,
          li: z.li.map((q) => (q.p === p && !q.con && q.dt <= ate ? { ...q, e: true } : q)),
        }));
      return n;
    },
    ja = k ? tr.filter((q) => !q.con && q.dt <= k.d) : [];
  return (
    <Mod
      t={`Investigar: ${l.n || 'cena'}`}
      w={640}
      foot={
        k ? (
          <>
            <button
              className="b"
              onClick={() => {
                abre(k.d);
                setR(null);
              }}
            >
              Dar o que o d{k.d} alcança
            </button>
            <button
              className="b p gr"
              onClick={() => {
                som('dado');
                abre(k.d);
                const x = rolaDs([k.d, atT(f!, k.a)], f!.pav, 99),
                  n = abre(x.tot);
                setR({ ...x, novas: n });
                if (!n && f!.pd > 0) troca(who, { ...f!, pd: f!.pd - 1 });
              }}
            >
              Rolar {k.n}
            </button>
          </>
        ) : undefined
      }
    >
      <div className="grid gap-4">
        {!ag.length ? (
          <p>
            Nenhuma ficha de agente neste aparelho. Carregue o JSON dos jogadores, ou toque direto
            nas linhas da tabela.
          </p>
        ) : (
          <>
            <div>
              <p className="lab">Quem</p>
              <div className="lin">
                {ag.map((q) => (
                  <button
                    key={q.id}
                    className={`b s${who === q.id ? ' sel' : ''}`}
                    style={cvar(corU(q.f))}
                    onClick={() => {
                      setW(q.id);
                      setR(null);
                    }}
                  >
                    {q.f.nome || 'Sem nome'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="lab">Com qual perícia</p>
              <div className="lin">
                {ps.map((q) => (
                  <button
                    key={q}
                    className={`b s${p === q ? ' sel' : ''}`}
                    onClick={() => {
                      setP(q);
                      setR(null);
                    }}
                  >
                    <Ic k={q} s={18} />
                    {perK(f!, q).n}
                    <Dado d={perK(f!, q).d} s={22} />
                  </button>
                ))}
              </div>
            </div>
            {r && (
              <div className={`res ${r.novas ? 'ok' : 'no'}`}>
                <div className="girs">
                  {r.d.map((d, i) => (
                    <Dado key={i} d={d} s={74} v={r.v[i]} />
                  ))}
                </div>
                <p className="rt" role="status">
                  <b>{r.tot}</b>
                  <span>
                    {r.novas
                      ? `${r.novas} ${r.novas > 1 ? 'pistas novas' : 'pista nova'}`
                      : 'Nada novo. Perdeu 1 PD'}
                  </span>
                </p>
              </div>
            )}
            <p className="di">
              Sem rolar, o d{k!.d} já alcança {ja.length} {ja.length === 1 ? 'linha' : 'linhas'}{' '}
              desta perícia. Linha com cadeado só abre quando você tocar nela.
            </p>
            <div className="ric">
              {tr
                .filter((q) => q.e)
                .map((q) => (
                  <div key={q.id} className="lda">
                    <Ric t={q.x} />
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </Mod>
  );
}
const limpo = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
const NOMES = (() => {
  const m = new Map<string, string>();
  for (const p of PER) for (const l of [1, 2, 3] as Nm[]) m.set(limpo(nmP(p[0], l)), p[0]);
  return m;
})();
/** Descobre a perícia pelo nome, com qualquer grafia. Aptidão e Ofício guardam a área. */
const achaP = (n: string): { p: string; pn: string } | null => {
  const q = limpo(n),
    k = NOMES.get(q);
  if (k) return { p: k, pn: '' };
  const b = NOMES.get(limpo(n.split(/[(:]/)[0]));
  return b ? { p: b, pn: n.trim() } : null;
};
/** Lê o texto do mestre. Cada linha: Perícia 7: o que descobre. */
export function leTexto(
  t: string,
  velho: Li[] = [],
  vf: Lo['fe'] = [],
): { li: Li[]; fe: Lo['fe']; erro: string[] } {
  const li: Li[] = [],
    fe: Lo['fe'] = [],
    erro: string[] = [];
  let u: { x: string } | null = null;
  for (const l of t.split('\n')) {
    const s = l.trim();
    if (!s) {
      u = null;
      continue;
    }
    const f = s.match(/^ferramenta\s+([^:]{1,60}):\s*(.*)$/i),
      m = s.match(
        /^([^:\d[\]]{2,40}?(?::\s*[^:\d[\]]{2,30}?)?)\s+(\d{1,2})\s*(?:\[([^\]]*)\])?\s*:\s*(.*)$/,
      );
    if (f) {
      const o = vf[fe.length],
        z = { id: o?.id ?? uid(), n: f[1].trim(), x: f[2], e: o?.e ?? false };
      fe.push(z);
      u = z;
    } else if (m) {
      const a = achaP(m[1]),
        o = velho[li.length];
      if (!a) erro.push(m[1].trim());
      const z = novaLi({
        id: o?.id ?? uid(),
        p: a?.p ?? 'perc',
        pn: a ? a.pn : m[1].trim(),
        dt: Math.min(40, Number(m[2])),
        con: m[3]?.trim() ?? '',
        x: m[4],
        e: o?.e ?? false,
        ...(o?.ch ? { ch: true } : {}),
      });
      li.push(z);
      u = z;
    } else if (u) u.x += (u.x ? '\n' : '') + s;
    else {
      const o = velho[li.length],
        z = novaLi({ id: o?.id ?? uid(), dt: 7, x: s, e: o?.e ?? false });
      li.push(z);
      u = z;
    }
  }
  return { li, fe, erro };
}
export const paraTexto = (l: Lo, vg: Nm) =>
  [
    ...l.li
      .filter((q) => q.x || q.con || l.li.length > 1)
      .map((q) => `${nome(q, vg)} ${q.dt}${q.con ? ` [${q.con}]` : ''}: ${q.x}`),
    ...l.fe.map((q) => `Ferramenta ${q.n}: ${q.x}`),
  ].join('\n');
/** O exemplo que aparece no botão. */
export const exemplo = (): Lo => {
  const { li, fe } = leTexto(
    [
      'Percepção 6: Um dos potes está *mais limpo* que os outros.',
      'Percepção 8: Tem marca fresca de dedos na tampa. Alguém mexeu nele *ontem*.',
      'Medicina 7 [se abriram o pote]: O pó lá dentro é *osso moído*, de gente.',
      'Ocultismo 10: É uma oferenda de *Morte*. Quem quebrar o pote chama a atenção de alguma coisa.',
      'Ferramenta Lanterna ultravioleta: As digitais seguem até a porta do porão.',
    ].join('\n'),
  );
  return novoLo({
    n: 'Prateleira de potes',
    x: 'Sete potes de barro, cobertos de poeira, numa prateleira torta.',
    ic: 'lupa',
    li,
    fe,
    fim: 'O dono da casa faz as oferendas e guarda o resto no porão. A próxima cena é lá.',
    des: '*Alcançar.* A prateleira é alta. Atletismo 7 para subir sem derrubar nada.',
  });
};
const DTS: [number, string][] = [
    [4, 'todo mundo vê'],
    [6, 'quem é treinado vê'],
    [8, 'precisa ser bom'],
    [10, 'só especialista'],
    [12, 'quase impossível'],
  ],
  ACE = [
    '*Destrancar.* Crime 8 para abrir sem barulho.',
    '*Arrombar.* DT 8, e faz barulho.',
    '*Escalar.* Atletismo 7. Quem falha perde 1d6 PV.',
    '*Equilibrar-se.* Acrobacia 7 para atravessar.',
  ];
function EdLo({ id, vg }: { id: string; vg: Nm }) {
  const { mesa } = useApp(),
    M = useLo(),
    l = mesa.lo.find((q) => q.id === id)!,
    m = (o: Partial<Lo>) => M(id, (z) => ({ ...z, ...o })),
    [t, setT] = useState(() => paraTexto(l, vg)),
    [dt, setDt] = useState(7),
    [er, setEr] = useState<string[]>([]),
    ref = useRef<HTMLTextAreaElement>(null),
    muda = (v: string) => {
      setT(v);
      const r = leTexto(v, l.li, l.fe);
      setEr(r.erro);
      m({ li: r.li, fe: r.fe });
    },
    poe = (s: string, sel = false) => {
      const v = t.replace(/\s+$/, ''),
        n = (v ? v + '\n' : '') + s;
      muda(n);
      setTimeout(() => {
        const e = ref.current;
        if (e) {
          e.focus();
          e.setSelectionRange(sel ? n.length - s.length + 11 : n.length, n.length);
          e.scrollTop = e.scrollHeight;
        }
      }, 0);
    },
    exe = () => {
      const x = exemplo();
      m({ n: x.n, x: x.x, des: x.des, fim: x.fim });
      muda(paraTexto(x, vg));
    };
  return (
    <Mod t="Ponto de interesse" w={1240}>
      <div className="edl">
        <div className="grid gap-5">
          {!t.trim() && (
            <div className="cta">
              <p>Primeira vez? Veja um pronto e troque as palavras.</p>
              <button className="b s p mt-2" onClick={exe}>
                Preencher com um exemplo
              </button>
            </div>
          )}
          <div className="lin nw ali">
            <Fd l="1. O que é" c="flex-1">
              <Tx v={l.n} on={(n) => m({ n })} className="gde" placeholder="Prateleira de potes" />
            </Fd>
            <Fd l="Número" c="num">
              <Tx v={l.num} on={(num) => m({ num })} maxLength={4} />
            </Fd>
          </div>
          <Fd l="2. O que todo mundo vê, sem testar">
            <Tx
              area
              rows={2}
              v={l.x}
              on={(x) => m({ x })}
              placeholder="Sete potes de barro, cobertos de poeira."
            />
          </Fd>
          <div className="grid gap-2">
            <p className="lab">3. O que dá para descobrir</p>
            <p className="di">
              Uma linha para cada pista: <b className="ca">Perícia, número e dois pontos</b>. Toque
              numa perícia e a linha já começa pronta.
            </p>
            <div className="lin" role="group" aria-label="Dificuldade da próxima linha">
              {DTS.map(([d, n]) => (
                <button
                  key={d}
                  type="button"
                  className={`ch dti${dt === d ? ' on' : ''}`}
                  aria-pressed={dt === d}
                  onClick={() => setDt(d)}
                >
                  <b>{d}</b> {n}
                </button>
              ))}
            </div>
            <div className="lin pch">
              {PER.filter((p) => !['brux', 'ofic', 'anim'].includes(p[0]) || vg === 3).map((p) => (
                <button
                  key={p[0]}
                  type="button"
                  className="ch ico"
                  style={est({ '--k': CPE[p[0]] })}
                  onClick={() => poe(`${nmP(p[0], vg)} ${dt}: `)}
                >
                  <Ic k={p[0]} s={18} />
                  {nmP(p[0], vg)}
                </button>
              ))}
              <button
                type="button"
                className="ch ico"
                onClick={() => poe('Ferramenta Pó revelador: ', true)}
              >
                <Ln n="ferr" s={18} />
                Ferramenta
              </button>
            </div>
            <textarea
              ref={ref}
              rows={10}
              className="esq"
              aria-label="O que dá para descobrir"
              value={t}
              onChange={(e) => muda(e.target.value)}
              placeholder={
                'Percepção 6: Um dos potes está mais limpo.\nMedicina 8 [se abriram o pote]: O pó é osso moído.\nFerramenta Lanterna ultravioleta: Tem digitais na tampa.'
              }
            />
            {er.length > 0 && (
              <p className="cta ru">
                Não achei a perícia {er.join(', ')}. Vou usar esse nome mesmo assim.
              </p>
            )}
            <p className="di">
              Entre colchetes vai uma condição: <b className="ca">[se abriram o pote]</b>. Entre
              asteriscos fica em *destaque*.
            </p>
          </div>
          <div className="grid gap-2">
            <Fd l="4. Tem algo no caminho? Pode deixar vazio">
              <Tx
                area
                rows={2}
                v={l.des}
                on={(des) => m({ des })}
                placeholder="A porta está trancada. Crime 8 para abrir."
              />
            </Fd>
            <div className="lin">
              {ACE.map((a) => (
                <button key={a} type="button" className="ch" onClick={() => m({ des: a })}>
                  {a.match(/\*(.+?)\.\*/)![1]}
                </button>
              ))}
            </div>
          </div>
          <Fd l="5. O que isso quer dizer, só para você">
            <Tx
              area
              rows={2}
              v={l.fim}
              on={(fim) => m({ fim })}
              placeholder="O dono da casa faz as oferendas. A próxima cena é no porão."
            />
          </Fd>
          <div>
            <p className="lab">Símbolo</p>
            <div className="lin">
              {ICO.map(([k, n]) => (
                <button
                  key={k}
                  type="button"
                  className={`b s${l.ic === k ? ' sel' : ''}`}
                  aria-label={n}
                  title={n}
                  onClick={() => m({ ic: k })}
                >
                  <Ln n={k} s={22} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="edp">
          <div className="lin">
            <p className="lab flex-1">Como fica</p>
          </div>
          <div className={`tbs${vg === 3 ? ' vg' : ''}`}>
            <Tabela l={l} vg={vg} so />
          </div>
        </div>
      </div>
    </Mod>
  );
}
/** Um evento por rodada, se o mestre quiser. */
function Eventos() {
  const { mesa: m, setMesa, open } = useApp(),
    us = m.ev ?? [],
    ult = EVE.find((q) => q[1] === us[us.length - 1]),
    usa = (n: string) =>
      setMesa((x) => ({ ...x, ev: [...(x.ev ?? []).filter((q) => q !== n), n] })),
    rola = () => {
      som('dado');
      const n = rolaT('2d6'),
        q = EVE.find(([k]) => (k === '6 a 8' ? n >= 6 && n <= 8 : Number(k) === n))!;
      usa(us.includes(q[1]) ? 'Nada acontece' : q[1]);
    };
  return (
    <Pn
      t="Evento da rodada"
      v={2}
      end={
        <>
          <button className="b s" onClick={rola}>
            Rolar 2d6
          </button>
          {us.length > 0 && (
            <button className="b s" onClick={() => setMesa((x) => ({ ...x, ev: [] }))}>
              Limpar
            </button>
          )}
        </>
      }
    >
      <p className="di mb-2">
        Opcional. Escolha um, ou role. Cada evento acontece uma vez por cena.
      </p>
      {ult && (
        <div className="cta mb-4">
          <b>{ult[1]}</b>
          <div className="ric">
            <Ric t={ult[2]} />
          </div>
          <button className="b s mt-2" onClick={() => open(<Mostra t={ult[1]} x={ult[2]} />)}>
            Mostrar
          </button>
        </div>
      )}
      <details className="ops">
        <summary>Ver todos os eventos</summary>
        <div className="opl folg mt-2">
          {EVE.map(([k, n, x]) => (
            <button
              key={n}
              type="button"
              disabled={us.includes(n) && n !== 'Nada acontece'}
              className={ult?.[1] === n ? 'on' : ''}
              onClick={() => usa(n)}
            >
              <b>{n}</b>
              <small>{us.includes(n) ? 'Já aconteceu' : `2d6: ${k}`}</small>
              <span className="ric">
                <Ric t={x} />
              </span>
            </button>
          ))}
        </div>
      </details>
    </Pn>
  );
}
/** Pistas-chave devolvem PD no fim da cena. */
function Chaves() {
  const app = useApp(),
    { mesa: m, setMesa, toast } = app,
    ch = m.lo.flatMap((l) => l.li.filter((q) => q.ch)),
    n = ch.filter((q) => q.e).length,
    ag = agentes(app);
  if (!ch.length) return null;
  return (
    <Pn
      t="Pistas-chave"
      v={3}
      end={
        <button
          className="b s p"
          disabled={!n || !ag.length}
          onClick={() => {
            ag.forEach((q) => q.g({ ...q.f, pd: Math.min(q.f.pdM, q.f.pd + n) }));
            setMesa((x) => ({
              ...x,
              lo: x.lo.map((l) => ({
                ...l,
                li: l.li.map((q) => (q.ch && q.e ? { ...q, ch: false } : q)),
              })),
            }));
            toast(`Cada um recuperou ${n} PD`);
          }}
        >
          Dar {n} PD para cada um
        </button>
      }
    >
      <p>
        Acharam{' '}
        <b className="ca">
          {n} de {ch.length}
        </b>
        . No fim da cena, cada pessoa recupera 1 PD por pista-chave achada.
        {!ag.length && ' Ponha os agentes na aba Cena para dar o PD por aqui.'}
      </p>
    </Pn>
  );
}
export function Pistas() {
  const { mesa: m, setMesa, open } = useApp(),
    [bq, setBq] = useState(''),
    [sf, setSf] = useState(false),
    vis = m.lo.filter(
      (l) =>
        (!sf || l.li.some((q) => !q.e)) &&
        hit(bq, l.n, l.x, ...l.li.map((q) => `${q.x} ${nmP(q.p, 1)}`)),
    ),
    so = SOBRE[m.amb][2][Math.min(m.ri, 5) - 1],
    [r, setR] = useState<number | null>(null),
    [vg, setVg] = useState<Nm>(1),
    poe = (q: Lo) => {
      setMesa((x) => ({ ...x, lo: [...x.lo, q] }));
      open(<EdLo id={q.id} vg={vg} />);
    },
    novo = () => poe(novoLo({ num: String(m.lo.length + 1) })),
    exe = () => poe({ ...exemplo(), num: String(m.lo.length + 1) });
  return (
    <>
      <Pn
        t={`Investigação, rodada ${m.ri}`}
        v={0}
        i={() =>
          open(
            <Info t="Investigar">
              <p>
                Primeiro, sem rolar, o agente recebe tudo com dificuldade até o tamanho do dado
                dele.
              </p>
              <p>
                Depois ele pode rolar para tentar achar o que ficou acima. Se não achar nada, perde
                1 PD.
              </p>
              <p>No fim de cada rodada a sobrecarga cobra PD de todo mundo.</p>
              <p>
                Toque numa linha da tabela para marcar como achada. As de cadeado dependem de uma
                condição.
              </p>
            </Info>,
          )
        }
        end={
          <button
            className="b s p"
            onClick={() => {
              setMesa((x) => ({ ...x, ri: x.ri + 1 }));
              setR(null);
            }}
          >
            Próxima rodada
          </button>
        }
      >
        {(() => {
          const v = AVISO[misDa(m)?.n ?? '']?.[m.ato]?.[m.ri];
          return v ? (
            <p className="cta avi mb-4">
              <Ln n="info" s={20} />
              <span>
                <b>Nesta rodada:</b> {v}
              </span>
            </p>
          ) : null;
        })()}
        <div className="mb-4">
          <Esc
            l="Como é o lugar"
            o={SOBRE.map(([n], i) => [i, n] as const)}
            v={m.amb}
            on={(amb) => setMesa((x) => ({ ...x, amb }))}
          />
          <p className="di mt-1">{SOBRE[m.amb][1]}. Quanto pior o lugar, mais PD cobra.</p>
        </div>
        <div className="lin ali">
          <p className="flex-1">
            Sobrecarga desta rodada:{' '}
            <b className="ca">{so === '0' ? 'nada' : `${so} de PD para cada um`}</b>
            {r != null && `, saiu ${r}`}
          </p>
          {so.includes('d') && (
            <button
              className="b s"
              onClick={() => {
                som('dado');
                setR(rolaT(so));
              }}
            >
              Rolar {so}
            </button>
          )}
          <button className="b s" onClick={() => setMesa((x) => ({ ...x, ri: 1 }))}>
            Voltar para a 1
          </button>
        </div>
      </Pn>
      <Eventos />
      <Chaves />
      <Pn
        t="Pontos de interesse"
        v={1}
        end={
          <>
            <Seg
              o={
                [
                  ['1', 'Ídolo de Pedra'],
                  ['2', 'Krampus'],
                  ['3', 'Vigília'],
                ] as const
              }
              v={String(vg) as '1'}
              on={(v) => setVg(Number(v) as Nm)}
            />
            <button className="b s" onClick={exe}>
              Pôr um exemplo
            </button>
            <button className="b s p" onClick={novo}>
              Novo
            </button>
          </>
        }
      >
        {m.lo.length > 1 && (
          <div className="pbq mb-4">
            <Busca v={bq} on={setBq} p="Achar lugar, pista ou perícia" />
            <button
              className={`b s${sf ? ' sel' : ''}`}
              aria-pressed={sf}
              onClick={() => setSf(!sf)}
            >
              Só o que falta achar
            </button>
          </div>
        )}
        <div className={`tbs${vg === 3 ? ' vg' : ''}`}>
          {vis.map((l) => (
            <Tabela key={l.id} l={l} vg={vg} />
          ))}
        </div>
        {!m.lo.length && (
          <p className="vaz">
            Nenhum ainda. Toque em Novo para escrever o seu, ou em Pôr um exemplo para ver um
            pronto.
          </p>
        )}
        {m.lo.length > 0 && !vis.length && <p className="vaz">Nada com esse filtro.</p>}
      </Pn>
      <Soltas />
      <Sabem />
    </>
  );
}
