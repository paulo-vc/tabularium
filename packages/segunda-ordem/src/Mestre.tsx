/* A área do mestre. */
import { Jogadores } from './Jogadores';
import { MarcasR } from './Marcas';
import { useState, type ReactNode } from 'react';
import { AT, PER, REG, SIG, SO_MED, SO_MOD } from './base';
import { naFase, corU, poeC, uid, vaziaC, type C, type F, type Pt, type S } from './tipos';
import { folhaDe, ladosDe, type Lado } from './folhas';
import { OFI } from './oficiais';
import { CRI, CRM, CRO, CRV, MIS, UNI, uniC, loDe, type Mis } from './prontos';
import {
  Busca,
  Ctx,
  Etq,
  FolhaV,
  Ic,
  Fd,
  IB,
  Info,
  Ln,
  Mod,
  Pn,
  Ps,
  Ric,
  Seg,
  Tx,
  cvar,
  hit,
  useApp,
} from './ui';
import { Rosto, useFoto } from './Rosto';
import { Registro, Rolar, Soltos, Zerou } from './Rolar';
import { Pistas } from './Pistas';
import { Ataque, armas, Diario, Espera, aplica } from './Ataque';
import { Painel, Relogios } from './Painel';
import { Cartao, bonusDe } from './Cartao';
import { Carta } from './Carta';
import { acha } from './gente';
import { naoAge, viraRod } from './dados-cond';
import { Voo, VooR, desce, voa } from './Voo';
import { Chips, Condi } from './Cond';
import { Tabela } from './Poder';
import { ComoO, ComoV, Oficina } from './Oficina';
import { Regua } from './Regua';
import { TabEsc } from './Escala';
import { Escondidas, semOc, useVeo } from './Ocultas';
import { morto } from './dados-queda';
import { DFM, novoDf } from './dados-acesso';
import { Desafios } from './Acesso';
import { Especiais } from './Especial';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import { ClimaC, Ferramentas, abaFer } from './Ferram';
import { EditaMis, NovaMis } from './MisE';
import { misDa, tiraM, useMis, type MisP } from './mis';
import { askConfirm } from './askDialog';
import { download, slug } from './arq';
import { AVISO, FUS, PGS } from './dados-especial';
/** Qual cena especial cada missão usa, por cena. */
const ESPM: Record<string, Record<number, string>> = {
  'O Aughisk': { 1: 'A enxurrada' },
  'As Três Cabeças da Morte': { 0: 'Nas profundezas da mata', 3: 'Fuga do Ellén Trechend' },
  'A Noite do Krampus': { 4: 'O dobre de finados' },
};
const FA = ['Ações gerais', 'À distância', 'Corpo a corpo'];
/** A aba do mestre em que a pessoa estava. */
let abaM = 'cena';
export const abaDoMestre = (v: string) => {
  abaM = v;
};
export function Mestre() {
  const [a, setA0] = useState(abaM),
    setA = (v: string) => {
      abaM = v;
      setA0(v);
    };
  return (
    <div className="grid gap-5">
      <Painel ir={setA} />
      <Seg
        o={
          [
            ['cena', 'Cena'],
            ['pista', 'Pistas'],
            ['aces', 'Desafios'],
            ['esp', 'Perseguição e furtividade'],
            ['mis', 'Missões'],
            ['cri', 'Criaturas'],
            ['fer', 'Ferramentas'],
            ['jog', 'Jogadores'],
            ['not', 'Notas e regras'],
          ] as const
        }
        v={a}
        on={(v) => {
          setA(v);
        }}
      />
      {a === 'cena' ? (
        <Cena
          clima={() => {
            abaFer('cli');
            setA('fer');
          }}
        />
      ) : a === 'pista' ? (
        <Pistas />
      ) : a === 'aces' ? (
        <Desafios />
      ) : a === 'esp' ? (
        <Especiais />
      ) : a === 'mis' ? (
        <Missoes />
      ) : a === 'cri' ? (
        <Criaturas />
      ) : a === 'fer' ? (
        <Ferramentas />
      ) : a === 'jog' ? (
        <Jogadores />
      ) : (
        <Notas />
      )}
    </div>
  );
}
/* ---------- cena ---------- */
function Gente({ p: p0 }: { p: Pt }) {
  const { setMesa, open, toast } = useApp(),
    [n, setN] = useState(1),
    { f, grava } = usePt(p0),
    p = f ? { ...p0, pv: f.pv, pvM: f.pvM, pd: f.pd, pdM: f.pdM } : p0,
    M = (o: Partial<Pt>) => {
      if (f && (o.pv !== undefined || o.pd !== undefined))
        grava({ ...f, pv: o.pv ?? f.pv, pd: o.pd ?? f.pd } as F);
      else setMesa((m) => ({ ...m, pt: m.pt.map((q) => (q.id === p.id ? { ...q, ...o } : q)) }));
    },
    c = p.cr,
    ver = () => open(<VerP id={p.id} />),
    foto = useFoto(p0, f),
    viv = (x: ReactNode) => open(<Vivo id={p.id}>{x}</Vivo>),
    ag = f?.t === 'a',
    leva = (k: 'pv' | 'pd', v: number) => {
      const a = k === 'pv' ? p.pv : p.pd;
      M({ [k]: v });
      if (v === 0 && a > 0 && f && (ag || (k === 'pv' && f.t === 'c' && f.fas[f.fn + 1])))
        viv(<Zerou k={k} />);
    };
  return (
    <article className={`gt${p.ok ? ' ok' : ''}${p.pv === 0 ? ' fora' : ''}`} style={cvar(p.c)}>
      <header>
        <button className="gn" disabled={!f} onClick={ver}>
          <Rosto i={foto} s={60} />
          <span>
            <b>{p.n}</b>
            <small>
              {p.pv === 0
                ? ag
                  ? 'Caiu, com 0 PV'
                  : 'Fora de combate'
                : c
                  ? `${c.cat}, ${c.ele}`
                  : f
                    ? [(f as S).perf, (f as S).ocup].filter(Boolean).join(', ')
                    : 'Agente sem ficha'}
            </small>
          </span>
        </button>
        <button
          className={`b s${p.ok ? ' sel' : ''}`}
          aria-pressed={p.ok}
          onClick={() => M({ ok: !p.ok })}
        >
          {p.ok ? 'Agiu' : 'Falta agir'}
        </button>
        <IB
          n="x"
          t={`Tirar ${p.n}`}
          s={16}
          on={() => setMesa((m) => ({ ...m, pt: m.pt.filter((q) => q.id !== p.id) }))}
        />
      </header>
      <div className="gb">
        <i style={{ width: `${(p.pv / p.pvM) * 100}%` }} />
        <span>
          PV {p.pv} de {p.pvM}
          {c && c.rd ? `, RD ${c.rd}` : ''}
        </span>
      </div>
      {p.pdM > 0 && (
        <div className="gb pd">
          <i style={{ width: `${(p.pd / p.pdM) * 100}%` }} />
          <span>
            PD {p.pd} de {p.pdM}
          </span>
        </div>
      )}
      <div className="lin ali">
        <Ps l="Quanto" h v={n} a={1} b={99} on={setN} />
        <button
          className="b s"
          onClick={() => {
            leva('pv', Math.max(0, p.pv - Math.max(0, n - (c?.rd ?? 0))));
            const d = desce(p0);
            if (n > (c?.rd ?? 0) && d.al !== undefined) {
              M(d);
              toast(d.al ? `${p.n} desceu uma altura` : `${p.n} voltou para o chão`);
            }
          }}
        >
          Dano
        </button>
        <button className="b s" onClick={() => M({ pv: Math.min(p.pvM, p.pv + n) })}>
          Cura
        </button>
        {p.pdM > 0 && (
          <button className="b s" onClick={() => leva('pd', Math.max(0, p.pd - n))}>
            Tira PD
          </button>
        )}
      </div>
      {c && voa(c) && p.pv > 0 && <Voo p={p0} />}
      {f?.t === 'c' && f.fas.length > 1 && (
        <div className="lin fsm" role="group" aria-label="Fase do chefe">
          {f.fas.map((q, i) => (
            <button
              key={i}
              className={`b s${i === f.fn ? ' sel' : ''}`}
              aria-pressed={i === f.fn}
              onClick={() => grava(naFase(f, i))}
            >
              Fase {i + 1}
              <small>
                PV {q.pv}
                {q.d ? `, +d${q.d}` : ''}
              </small>
            </button>
          ))}
        </div>
      )}
      {ag && (p.pv === 0 || (p.pdM > 0 && p.pd === 0)) && (
        <div className="cta ru zer">
          <p>
            {p.pv === 0 && f && morto(f)
              ? 'Morreu, pelas regras. Para desfazer, tire a linha em Lesões, na ficha.'
              : p.pv === 0
                ? 'Com 0 PV, testa Vigor: pode cair, se ferir ou morrer.'
                : 'Com 0 PD por algo de fora, testa Disciplina: pode ficar um trauma.'}
          </p>
          <div className="lin">
            {p.pv === 0 && f && !morto(f) && (
              <button className="b s p" onClick={() => viv(<Zerou k="pv" />)}>
                Testar lesão
              </button>
            )}
            {p.pdM > 0 && p.pd === 0 && (
              <button className="b s p" onClick={() => viv(<Zerou k="pd" />)}>
                Testar trauma
              </button>
            )}
          </div>
        </div>
      )}
      {f && f.les.length + f.tra.length > 0 && (
        <p className="di">{[...f.les, ...f.tra].filter(Boolean).join(' ')}</p>
      )}
      {f && (
        <div className="lin">
          <button className="b s p" onClick={() => viv(<Rolar />)}>
            Rolar
          </button>
          <button className="b s" onClick={ver}>
            Ficha completa
          </button>
          {f.reg.length > 0 && (
            <button className="b s" onClick={() => viv(<Registro />)}>
              Rolagens
            </button>
          )}
        </div>
      )}
      {f && f.reg[0] && <p className="ulr">Última: {f.reg[0]}</p>}
      {c && (
        <div className="lin">
          {c.ac.map((q) => (
            <button
              key={q.id}
              className="b s"
              onClick={() =>
                open(
                  q.t ? (
                    <Rolar f={f!} p={q.t} nome={`${p.n}: ${q.n}`} bonus={bonusDe(q.x) ?? 0} />
                  ) : (
                    <Info t={q.n}>
                      <Ric t={q.x} />
                    </Info>
                  ),
                )
              }
            >
              {q.n}
            </button>
          ))}
        </div>
      )}
      {f ? (
        <>
          <button
            className="b s"
            onClick={() =>
              open(
                <Vivo id={p.id}>
                  <Condi />
                </Vivo>,
              )
            }
          >
            Condições
          </button>
          <Chips
            f={f}
            on={() =>
              open(
                <Vivo id={p.id}>
                  <Condi />
                </Vivo>,
              )
            }
          />
        </>
      ) : (
        <Tx
          aria-label="Condição"
          placeholder="Condição: caído, agarrado, cego"
          v={p.con}
          on={(con) => M({ con })}
        />
      )}
    </article>
  );
}
/** Em qual fase cada ação da criatura acontece. */
const faseDe = (q: C['ac'][0]) =>
  q.f === 'c'
    ? 2
    : q.f === 'd'
      ? 1
      : q.f === 'g'
        ? 0
        : q.f === 'r'
          ? 3
          : q.t === 'luta'
            ? 2
            : q.t === 'pont'
              ? 1
              : 0;
const FX = [
  'Defender, ajudar, usar habilidade ou item, andar, levantar. Quem faz isso não ataca.',
  'Todos os tiros e arremessos, ao mesmo tempo.',
  'Todos os golpes de perto, ao mesmo tempo. Quem não agiu até aqui perde a rodada.',
];
function Turno({ p, fase, curta }: { p: Pt; fase: number; curta?: boolean }) {
  const { setMesa, open } = useApp(),
    { f } = usePt(p),
    foto = useFoto(p, f),
    c = p.cr,
    caiu = (f?.pv ?? p.pv) === 0,
    na = caiu ? ['Fora de combate'] : f ? naoAge(f) : [],
    ac = c
      ? (f as C).ac.filter(
          (q) => faseDe(q) === fase && !(fase > 0 && armas(f!).some((z) => z.k === q.id)),
        )
      : [],
    es = c ? c.est.filter(Boolean) : [],
    { mesa } = useApp(),
    pl = es.length ? es[(mesa.rod - 1) % es.length] : '',
    M = (ok: boolean) =>
      setMesa((m) => ({ ...m, pt: m.pt.map((q) => (q.id === p.id ? { ...q, ok } : q)) }));
  return (
    <div className={`trn${p.ok ? ' ok' : ''}`} style={cvar(p.c)}>
      <button
        type="button"
        className="trk"
        aria-pressed={p.ok}
        aria-label={`${p.n}: ${p.ok ? 'já agiu' : 'falta agir'}`}
        onClick={() => M(!p.ok)}
      >
        {p.ok && <Ln n="ok" s={20} />}
      </button>
      <Rosto i={foto} s={44} />
      <div>
        <b>{p.n}</b>
        {curta && (
          <button className="trv" disabled={!f} onClick={() => open(<VerP id={p.id} />)}>
            <i style={{ width: `${((f?.pv ?? p.pv) / (f?.pvM ?? p.pvM)) * 100}%` }} />
            <span>
              PV {f?.pv ?? p.pv} de {f?.pvM ?? p.pvM}
            </span>
          </button>
        )}
        {na.length > 0 ? (
          <small className="ca">{caiu ? na[0] : `${na.join(' e ')}: não age`}</small>
        ) : c && pl ? (
          <small>
            <Ric t={pl} />
          </small>
        ) : p.ok ? (
          <small>Já agiu</small>
        ) : null}
        {fase > 0 && f && !p.ok && !na.length && (
          <button className="b s p jsf" onClick={() => open(<Ataque id={p.id} fase={fase} />)}>
            Atacar
          </button>
        )}
        {ac.length > 0 && !p.ok && !na.length && (
          <div className="lin">
            {ac.map((q) => (
              <button
                key={q.id}
                className="b s"
                onClick={() =>
                  open(
                    q.t ? (
                      <Rolar f={f!} p={q.t} nome={`${p.n}: ${q.n}`} bonus={bonusDe(q.x) ?? 0} />
                    ) : (
                      <Info t={q.n}>
                        <Ric t={q.x} />
                      </Info>
                    ),
                  )
                }
              >
                {q.n || 'Ação'}
              </button>
            ))}
          </div>
        )}
      </div>
      {curta && (
        <IB
          n="x"
          t={`Tirar ${p.n}`}
          s={16}
          on={() => setMesa((m) => ({ ...m, pt: m.pt.filter((q) => q.id !== p.id) }))}
        />
      )}
    </div>
  );
}
export function Cena({ clima, curta }: { clima?: () => void; curta?: boolean }) {
  const app = useApp(),
    { mesa: m, setMesa, open, toast } = app,
    [av, setAv] = useState<string[]>([]),
    // Os PV de quem joga são os da ficha, que a pessoa também muda.
    vivos = m.pt.filter((p) => (acha(app, p).f?.pv ?? p.pv) > 0),
    // Na coluna, sem os cartões embaixo, quem caiu também precisa aparecer.
    fila = curta ? m.pt : vivos,
    fal = vivos.filter((p) => !p.ok).length,
    avi = AVISO[misDa(m)?.n ?? '']?.[m.ato]?.[m.rod],
    solta = () => {
      if (m.dn.length) {
        const c = aplica(app, m.dn);
        toast(c.length ? `${c.join(' e ')} caiu` : 'Dano da fase aplicado');
      }
    },
    vira = () => {
      if (m.dn.length) {
        solta();
        setMesa((x) => ({ ...x, fase: 2 }));
        return;
      }
      const l: string[] = [];
      for (const p of m.pt) {
        const { f, grava } = acha(app, p);
        if (f && f.con.length) {
          const z = viraRod(f);
          l.push(...z.av);
          grava(z.f);
        }
      }
      setAv(l);
      setMesa((x) => ({
        ...x,
        rod: x.rod + 1,
        fase: 0,
        pt: x.pt.map((q) => ({ ...q, ok: false })),
      }));
    };
  return (
    <>
      <Pn
        t={`Rodada ${m.rod}`}
        v={2}
        i={() =>
          open(
            <Info t="Como anda a rodada">
              <p>
                Não tem iniciativa. Cada rodada tem três fases: ações gerais, quem ataca de longe e
                quem ataca de perto.
              </p>
              <p>
                Cada um age uma vez, na fase da ação que escolheu. Quem age na mesma fase age ao
                mesmo tempo: se dois se acertam, os dois acertam.
              </p>
              <p>
                Ao passar a rodada, a ficha conta o tempo das condições e aplica o dano de quem está
                fustigado.
              </p>
            </Info>,
          )
        }
        end={
          <>
            <span>{fal ? `Faltam ${fal}` : m.pt.length ? 'Todos agiram' : ''}</span>
            {!curta && (
              <button className="b s p" onClick={vira}>
                Próxima rodada
              </button>
            )}
          </>
        }
      >
        <div className="grid gap-4">
          {clima && <ClimaC ir={clima} />}
          {avi && (
            <p className="cta avi">
              <Ln n="info" s={20} />
              <span>
                <b>Nesta rodada:</b> {avi}
              </span>
            </p>
          )}
          {av.length > 0 && <p className="cta">{av.join('. ')}.</p>}
          <div className="fas">
            {FA.map((n, i) => (
              <button
                key={n}
                className={m.fase === i ? 'on' : ''}
                aria-pressed={m.fase === i}
                onClick={() => setMesa((x) => ({ ...x, fase: i }))}
              >
                <b>{i + 1}</b>
                {n}
              </button>
            ))}
          </div>
          <p className="di">{FX[m.fase]}</p>
          {fila.length > 0 && (
            <div className="trs">
              {fila.map((p) => (
                <Turno key={p.id} p={p} fase={m.fase} curta={curta} />
              ))}
            </div>
          )}
          {m.pt
            .filter(
              (p) => p.pv === 0 && !p.cr && acha(app, p).f?.con.some((q) => q.k === 'moribundo'),
            )
            .map((p) => (
              <div key={p.id} className="cta ru zer">
                <p>{p.n} está morrendo. Testa de novo no fim da rodada.</p>
                <button
                  className="b s p"
                  onClick={() =>
                    open(
                      <Vivo id={p.id}>
                        <Zerou k="pv" />
                      </Vivo>,
                    )
                  }
                >
                  Testar lesão
                </button>
              </div>
            ))}
          {vivos.length > 0 && (
            <button
              className="b p jsf"
              onClick={() => {
                if (m.fase < 2) {
                  solta();
                  setMesa((x) => ({ ...x, fase: x.fase + 1 }));
                } else vira();
              }}
            >
              {m.fase === 2 && m.dn.length
                ? 'Aplicar o dano da fase'
                : m.fase < 2
                  ? `Passar para: ${FA[m.fase + 1].toLowerCase()}`
                  : 'Fechar a rodada'}
            </button>
          )}
          <Espera />
          <div className="lin">
            {vivos.length > 1 && (
              <button className="b p" onClick={() => open(<Ataque fase={m.fase || undefined} />)}>
                Atacar
              </button>
            )}
            <PoeTodos />
            <button className="b p" onClick={() => open(<PoeC />)}>
              Pôr criatura
            </button>
            <button className="b" onClick={() => open(<PoeA />)}>
              Pôr agente
            </button>
            <button className="b" onClick={() => open(<Soltos />)}>
              Rolar dados
            </button>
            {m.pt.length > 0 && (
              <button
                className="b"
                onClick={() => {
                  setMesa((x) => ({ ...x, pt: [], dn: [], log: [], rod: 1, fase: 0 }));
                  setAv([]);
                  toast('Cena limpa');
                }}
              >
                Limpar a cena
              </button>
            )}
          </div>
          <Diario />
        </div>
      </Pn>
      {curta ? null : m.pt.length ? (
        <div className="gts">
          {m.pt.map((p) => (
            <Gente key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <p className="vaz">A cena está vazia. Ponha os agentes e uma criatura.</p>
      )}
      {!curta && <Relogios />}
    </>
  );
}
/** Põe na cena, de uma vez, quem está na mesa e ainda não entrou. */
function PoeTodos() {
  const { lista, mesa, setMesa } = useApp(),
    l = lista().filter(
      (q) => q.id.startsWith('mesa:') && q.f.t === 'a' && !mesa.pt.some((p) => p.fid === q.id),
    );
  return l.length ? (
    <button
      className="b p"
      onClick={() =>
        setMesa((m) => ({
          ...m,
          pt: [
            ...m.pt,
            ...l.map(({ id, f }) => ({
              id: uid(),
              n: f.nome || 'Agente',
              pv: f.pv,
              pvM: f.pvM,
              pd: f.pd,
              pdM: f.pdM,
              c: corU(f),
              cr: null,
              ok: false,
              con: '',
              fid: id,
              ag: null,
            })),
          ],
        }))
      }
    >
      {l.length > 1 ? `Pôr os ${l.length} jogadores` : `Pôr ${l[0].f.nome || 'o jogador'}`}
    </button>
  ) : null;
}
function PoeA() {
  const { lista, setMesa, close, toast } = useApp(),
    l = lista().filter((q) => q.f.t === 'a'),
    [n, setN] = useState(''),
    poe = (p: Omit<Pt, 'id' | 'cr' | 'ok' | 'con' | 'fid' | 'ag'> & { fid?: string; ag?: S }) =>
      setMesa((m) => ({
        ...m,
        pt: [...m.pt, { fid: '', ag: null, ...p, id: uid(), cr: null, ok: false, con: '' }],
      })),
    bt = (s: S, id: string) => (
      <button
        key={id || s.nome}
        style={cvar(corU(s))}
        onClick={() => {
          poe({
            n: s.nome || 'Agente',
            pv: s.pv,
            pvM: s.pvM,
            pd: s.pd,
            pdM: s.pdM,
            c: corU(s),
            ...(id ? { fid: id } : { ag: s }),
          });
          toast(`${s.nome || 'Agente'} na cena`);
        }}
      >
        <Rosto i={s.img} />
        <span>
          <b>{s.nome || 'Sem nome'}</b>
          <small>
            {s.perf}, PV {s.pv}, PD {s.pd}
          </small>
        </span>
      </button>
    );
  return (
    <Mod t="Pôr agente" w={760}>
      <div className="grid gap-3">
        {l.length > 0 && (
          <>
            <h3>Suas fichas</h3>
            <div className="opl ogf">{l.map(({ id, f }) => bt(f as S, id))}</div>
          </>
        )}
        {OFI.map((g) => (
          <div key={g.t} className="grid gap-2">
            <h3>{g.t}</h3>
            <div className="opl ogf">{g.l.map((s) => bt(s, ''))}</div>
          </div>
        ))}
        <div className="lin nw ali">
          <Fd l="Só o nome" c="flex-1">
            <Tx v={n} on={setN} />
          </Fd>
          <button
            className="b"
            disabled={!n}
            onClick={() => {
              poe({ n, pv: 12, pvM: 12, pd: 14, pdM: 14, c: '#4379c6' });
              close();
            }}
          >
            Pôr
          </button>
        </div>
      </div>
    </Mod>
  );
}
function PoeC() {
  const { lista, setMesa, toast, nova, curta } = useApp(),
    veo = useVeo(),
    L0 = lista().filter((z) => z.f.t === 'c'),
    [un, setUn] = useState<'' | 'o' | 'm'>(''),
    [q, setQ] = useState(''),
    l = [
      ...semOc(L0, veo)
        .map((z) => z.f)
        .filter((f): f is C => f.t === 'c'),
      ...CRO,
      ...CRV,
      ...CRL,
      ...CRI,
      ...CRM,
      ...CRY,
    ];
  return (
    <Mod
      t="Pôr criatura"
      w={860}
      foot={
        curta ? undefined : (
          <button className="b p gr" onClick={() => nova(vaziaC())}>
            Criar criatura
          </button>
        )
      }
    >
      <div className="grid gap-4">
        <div className="lin">
          <Busca v={q} on={setQ} />
          <Escondidas l={L0} />
        </div>
        <Seg o={UNI} v={un} on={setUn} />
        <div className="opl ogf">
          {l
            .filter((c) => (!un || uniC(c) === un) && hit(q, c.nome, c.ele, c.cat, c.desc))
            .map((c, i) => (
              <button
                key={i}
                style={cvar(corU(c))}
                onClick={() => {
                  setMesa((m) => poeC(m, c));
                  toast(`${c.nome || 'Criatura'} na cena`);
                }}
              >
                <Rosto i={c.img} s={64} />
                <span>
                  <b>{c.nome || 'Sem nome'}</b>
                  <small>
                    {c.cat}, {c.ele}, PV {c.pvM}. {c.desc}
                  </small>
                </span>
              </button>
            ))}
        </div>
      </div>
    </Mod>
  );
}
/** Ficha viva de quem está na cena: a do aparelho, a pronta ou a da criatura. */
const usePt = (p: Pt | undefined) => acha(useApp(), p);
/** Faz a ficha da cena funcionar igual à ficha aberta: rolar, gastar PD, ligar o pavor. */
function Vivo({ id, children, volta }: { id: string; children: ReactNode; volta?: boolean }) {
  const app = useApp(),
    { f, id: fid, grava } = usePt(app.mesa.pt.find((q) => q.id === id)),
    up = (_: string, g: (f: F) => F) => {
      if (f) grava(g(f));
    };
  if (!f) return null;
  return (
    <Ctx.Provider
      value={{
        ...app,
        f,
        up,
        upS: (l, g) => up(l, (x) => (x.t === 'a' ? g(x) : x)),
        upC: (l, g) => up(l, (x) => (x.t === 'c' ? g(x) : x)),
        open: (n) =>
          app.open(
            <Vivo id={id} volta>
              {n}
            </Vivo>,
          ),
        close: volta ? () => app.open(<VerP id={id} />) : app.close,
        edita: (a) => {
          if (fid) {
            app.abre(fid);
            app.edita(a);
          }
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
/** A ficha inteira: os dados para jogar, e a folha frente e costas. */
function Inteira({ f, solta }: { f: F; solta?: boolean }) {
  const [q, setQ] = useState<'dados' | Lado>('dados');
  return (
    <div className={`int${solta ? ' solta' : ''}`} style={cvar(corU(f))}>
      <Seg
        o={[
          ['dados', 'Dados'],
          ...ladosDe(f).map(
            ([k, n]) => [k, `Folha, ${n.toLowerCase()}`] as ['dados' | Lado, string],
          ),
        ]}
        v={q}
        on={setQ}
      />
      {q === 'dados' ? (
        <Cartao f={f} />
      ) : (
        <div className="intf">
          <FolhaV f={folhaDe(f, q)} t={`Folha de ${f.nome}`} />
        </div>
      )}
    </div>
  );
}
export function VerP({ id }: { id: string }) {
  return (
    <Vivo id={id}>
      <VerP1 id={id} />
    </Vivo>
  );
}
function VerP1({ id }: { id: string }) {
  const { mesa, f, abre, close, nova, curta } = useApp(),
    p = mesa.pt.find((q) => q.id === id),
    { id: fid } = usePt(p);
  if (!f || !p) return null;
  return (
    <Mod
      t={p.n}
      w={1080}
      foot={
        <>
          {!curta && (
            <button
              className="b"
              onClick={() =>
                fid ? abre(fid) : nova({ ...f, pv: f.pvM, pd: f.pdM } as F, false, null)
              }
            >
              {fid ? 'Abrir para editar' : 'Copiar para suas fichas'}
            </button>
          )}
          <button className="b p" onClick={close}>
            Voltar à cena
          </button>
        </>
      }
    >
      <Inteira f={f} solta={!fid} />
    </Mod>
  );
}
/** Criatura fora da cena: mesma ficha, só para ler e rolar. */
export function VerC({ c }: { c: C }) {
  const app = useApp(),
    { setMesa, toast, close, nova, open } = app,
    [f, setF] = useState<F>({ ...c, pv: c.pvM, pd: c.pdM }),
    up = (_: string, g: (f: F) => F) => setF(g);
  return (
    <Mod
      t={c.nome || 'Criatura'}
      w={1080}
      foot={
        <>
          <button className="b" onClick={() => app.ver(c)}>
            Só ver a ficha
          </button>
          <button className="b" onClick={() => nova({ ...c, pv: c.pvM, pd: c.pdM }, false, null)}>
            Copiar para as minhas
          </button>
          <button
            className="b p gr"
            onClick={() => {
              setMesa((m) => poeC(m, c));
              toast(`${c.nome} na cena`);
              close();
            }}
          >
            Pôr na cena
          </button>
        </>
      }
    >
      <Ctx.Provider
        value={{
          ...app,
          f,
          up,
          upS: () => 0,
          upC: () => 0,
          edita: () => 0,
          open: (n) =>
            open(
              <Ctx.Provider value={{ ...app, f, up: () => 0, close: () => open(<VerC c={c} />) }}>
                {n}
              </Ctx.Provider>,
            ),
        }}
      >
        <Inteira f={f} solta />
      </Ctx.Provider>
    </Mod>
  );
}
/* ---------- missões ---------- */
const achaC = (n: string) =>
  [...CRO, ...CRV, ...CRL, ...CRI, ...CRM, ...CRY].find((z) => z.nome === n);
/** Procura também nas criaturas da pessoa. */
const useCr = () => {
  const { lista } = useApp();
  return (n: string): C | undefined =>
    achaC(n) ?? lista().flatMap((q) => (q.f.t === 'c' && q.f.nome === n ? [q.f] : []))[0];
};
const mi = (z: string) => (z ? z[0].toLowerCase() + z.slice(1) : '');
function VerM({ q, i }: { q: Mis; i: number }) {
  const { setMesa, toast, close, open } = useApp(),
    cr = useCr(),
    meu = i < 0 ? (q as MisP) : null;
  return (
    <Mod
      t={q.n}
      w={760}
      foot={
        <>
          {meu && (
            <>
              <button className="b" onClick={() => open(<EditaMis m0={meu} />)}>
                Mudar
              </button>
              <button
                className="b"
                onClick={() =>
                  void download(`missao-${slug(q.n)}.json`, JSON.stringify({ missao: q }, null, 1))
                }
              >
                Salvar arquivo
              </button>
              <button
                className="b"
                onClick={async () => {
                  if (
                    await askConfirm({
                      title: `Apagar ${q.n}?`,
                      message: 'A missão some deste aparelho.',
                      confirmLabel: 'Apagar',
                      danger: true,
                    })
                  ) {
                    tiraM(meu.id);
                    setMesa((m) => (m.mk === meu.id ? { ...m, mk: '', ato: 0 } : m));
                    close();
                  }
                }}
              >
                Apagar
              </button>
            </>
          )}
          <button
            className="b p gr"
            onClick={() => {
              setMesa((m) => ({
                ...m,
                mis: i,
                mk: meu?.id ?? '',
                ato: 0,
                ri: 1,
                rod: 1,
                fase: 0,
                lo: q.l.map(loDe),
                df: (DFM[q.n] ?? []).map((z) => novoDf(z)),
                pg: null,
                fu: null,
              }));
              toast('Missão pronta, com pistas e desafios');
              close();
            }}
          >
            Usar esta missão
          </button>
        </>
      }
    >
      <div className="grid gap-4" style={cvar(q.c)}>
        {q.x && <p className="lead">{q.x}</p>}
        {q.o && (
          <p>
            <b className="ca">Objetivo.</b> {q.o}
          </p>
        )}
        <div className="ric">
          {q.v && (
            <>
              <h3>O que aconteceu, só para o mestre</h3>
              <p>{q.v}</p>
            </>
          )}
          <h3>As cenas</h3>
          {q.a.map(([n, x, z], j) => (
            <p key={j}>
              <b>
                {j + 1}. {n}.
              </b>{' '}
              {x}{' '}
              {z && (
                <i>
                  {j < q.a.length - 1 ? 'Passa para a próxima' : 'Acaba'}: {mi(z)}
                </i>
              )}
            </p>
          ))}
          {q.f.length > 0 && <h3>Como pode acabar</h3>}
          {q.f.map(([n, x], j) => (
            <p key={j}>
              <b>{n}.</b> {x}
            </p>
          ))}
        </div>
        <div className="lin">
          {[...new Set(q.cr)].map((n) => {
            const c = cr(n);
            return (
              c && (
                <button key={n} className="b s" onClick={() => open(<VerC c={c} />)}>
                  {n}
                </button>
              )
            );
          })}
        </div>
      </div>
    </Mod>
  );
}
function Missoes() {
  const { mesa: m, setMesa, open, toast } = useApp(),
    q = misDa(m),
    ms = useMis(),
    cr = useCr();
  return (
    <>
      {q && (
        <Pn
          t={q.n}
          v={2}
          end={
            <button className="b s" onClick={() => open(<VerM q={q} i={m.mis} />)}>
              Ver tudo
            </button>
          }
        >
          <div className="grid gap-3" style={cvar(q.c)}>
            {q.x && <p className="lead">{q.x}</p>}
            {q.o && (
              <p>
                <b className="ca">Objetivo.</b> {q.o}
              </p>
            )}
            <ol className="atos">
              {q.a.map(([n, x, z], i) => (
                <li key={i} className={i < m.ato ? 'ok' : i === m.ato ? 'on' : ''}>
                  <b>{n || `Cena ${i + 1}`}</b>
                  {i <= m.ato && <p>{x}</p>}
                  {i === m.ato && z && (
                    <p className="di">
                      {i < q.a.length - 1 ? 'Passa para a próxima: ' : 'Acaba: '}
                      {mi(z)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            <div className="lin">
              {m.ato < q.a.length - 1 && (
                <button className="b p" onClick={() => setMesa((x) => ({ ...x, ato: x.ato + 1 }))}>
                  Próxima cena
                </button>
              )}
              {ESPM[q.n]?.[m.ato] && (
                <button
                  className="b"
                  onClick={() => {
                    const e = ESPM[q.n][m.ato],
                      pg = PGS.find((z) => z.n === e),
                      fu = FUS.find((z) => z.n === e);
                    setMesa((x) => ({
                      ...x,
                      ...(pg ? { pg: structuredClone(pg) } : {}),
                      ...(fu ? { fu: structuredClone(fu) } : {}),
                    }));
                    toast('Está na aba Perseguição e furtividade');
                  }}
                >
                  Preparar: {ESPM[q.n][m.ato].toLowerCase()}
                </button>
              )}
              {q.a[m.ato]?.[3] && (
                <button
                  className="b"
                  onClick={() => {
                    setMesa((x) =>
                      (q.a[x.ato]?.[3] ?? []).reduce((z, n) => {
                        const c = cr(n);
                        return c ? poeC(z, c) : z;
                      }, x),
                    );
                    toast('Criaturas na cena');
                  }}
                >
                  Pôr as criaturas na cena
                </button>
              )}
              <button
                className="lk"
                onClick={() => setMesa((x) => ({ ...x, mis: -1, mk: '', ato: 0 }))}
              >
                Fechar missão
              </button>
            </div>
          </div>
        </Pn>
      )}
      <div className="sfh">
        <h3 className="cmh">Suas missões</h3>
        <button className="b p" onClick={() => open(<NovaMis />)}>
          Escrever missão
        </button>
      </div>
      {ms.length ? (
        <div className="miss">
          {ms.map((z, i) => (
            <button key={z.id} style={cvar(z.c)} onClick={() => open(<VerM q={z} i={-1} />)}>
              <Etq v={i % 4}>{z.n}</Etq>
              <p>{z.x || z.o}</p>
              <small>
                {z.l.length} {z.l.length === 1 ? 'lugar' : 'lugares'}, {z.a.length}{' '}
                {z.a.length > 1 ? 'cenas' : 'cena'}
                {z.cr.length ? `, ${z.cr.join(' e ')}` : ''}
              </small>
            </button>
          ))}
        </div>
      ) : (
        <p className="di">Comece do zero, sorteie uma ideia ou copie uma pronta para mudar.</p>
      )}
      <h3 className="cmh">Prontas</h3>
      <div className="miss">
        {MIS.map((z, i) => (
          <button key={z.n} style={cvar(z.c)} onClick={() => open(<VerM q={z} i={i} />)}>
            <Etq v={i}>{z.n}</Etq>
            <p>{z.x}</p>
            <small>
              {z.l.length} pontos de interesse, {z.a.length} {z.a.length > 1 ? 'cenas' : 'cena'}
              {z.cr.length ? `, ${z.cr.join(' e ')}` : ''}
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
function Criaturas() {
  const { lista, abre, ir, open } = useApp(),
    veo = useVeo(),
    l0 = lista().filter((q) => q.f.t === 'c'),
    l = semOc(l0, veo);
  return (
    <>
      <Pn
        t="Suas criaturas"
        v={0}
        end={
          <>
            <Escondidas l={l0} />
            <button className="b s p" onClick={() => ir('criat')}>
              Criar
            </button>
          </>
        }
      >
        {l.length ? (
          <div className="bib">
            {l.map(({ id, f }) => (
              <Carta key={id} f={f} on={() => abre(id)} />
            ))}
          </div>
        ) : (
          <p className="vaz">Nenhuma ainda.</p>
        )}
      </Pn>
      <Pn t="Ordem, dos playtests" v={1}>
        <div className="bib">
          {CRO.map((c) => (
            <Carta key={c.nome} f={c} on={() => open(<VerC c={c} />)} />
          ))}
        </div>
      </Pn>
      {(
        [
          ['Criaturas de Ordem 1 Homebrew', 2, [...CRL, ...CRV]],
          ['Ordem, criadas para esta ficha', 3, CRI],
          ['Mysterium', 0, [...CRM, ...CRY]],
        ] as const
      ).map(([t, v, l]) => (
        <Pn key={t} t={t} v={v}>
          <div className="bib">
            {l.map((c) => (
              <Carta key={c.nome} f={c} on={() => open(<VerC c={c} />)} />
            ))}
          </div>
        </Pn>
      ))}
    </>
  );
}
function Notas() {
  const { mesa, setMesa } = useApp();
  return (
    <>
      <Pn t="Notas" v={0}>
        <Tx
          area
          rows={9}
          aria-label="Notas do mestre"
          placeholder="O que ficou no ar, quem mentiu, o que prometeram"
          v={mesa.not}
          on={(not) => setMesa((m) => ({ ...m, not }))}
        />
      </Pn>
      <Regras />
    </>
  );
}
/** Todas as perícias e o que cada uma faz. */
export function PerGuia() {
  const [e, setE] = useState<'t' | 'm' | 'v'>('t'),
    l = PER.filter((p) =>
      e === 'm' ? !SO_MED.includes(p[0]) : e === 'v' ? !SO_MOD.includes(p[0]) : true,
    );
  return (
    <Pn
      t="Perícias"
      v={0}
      end={
        <Seg
          o={
            [
              ['t', 'Todas'],
              ['m', 'Moderno'],
              ['v', 'Medieval'],
            ] as const
          }
          v={e}
          on={setE}
        />
      }
    >
      <div className="pgs">
        {AT.map(([a, n]) => (
          <section key={a}>
            <h3>{n}</h3>
            {l
              .filter((p) => p[3] === a)
              .sort((x, y) => x[1].localeCompare(y[1], 'pt'))
              .map((p) => (
                <div key={p[0]}>
                  <Ic k={p[0]} s={26} />
                  <p>
                    <b>{p[1]}</b>
                    {p[1] !== p[2] && <small>{p[2]} no Krampus</small>}
                    {SO_MED.includes(p[0]) && <small>só no medieval</small>}
                    {SO_MOD.includes(p[0]) && <small>só no moderno</small>}
                    <br />
                    {SIG[p[0]]}
                  </p>
                </div>
              ))}
          </section>
        ))}
      </div>
    </Pn>
  );
}
function Fazer() {
  const { open } = useApp(),
    [a, setA] = useState<'v' | 'o'>('v');
  return (
    <Pn
      t="Criar vocação e ocupação"
      v={0}
      end={
        <button className="b s p" onClick={() => open(<Oficina a0={a} />)}>
          Abrir
        </button>
      }
    >
      <Seg
        o={
          [
            ['v', 'Vocação'],
            ['o', 'Ocupação'],
          ] as const
        }
        v={a}
        on={setA}
      />
      <div className="mt-4">{a === 'v' ? <ComoV /> : <ComoO />}</div>
    </Pn>
  );
}
export const Regras = () => (
  <>
    <Fazer />
    <Regua />
    <Pn t="Progressão por nível" v={3}>
      <Tabela />
    </Pn>
    <MarcasR />
    <PerGuia />
    <Pn t="Regras em resumo" v={2}>
      <div className="rgs">
        {REG.map(([n, x]) => (
          <div key={n}>
            <h3>{n}</h3>
            <p>{x}</p>
          </div>
        ))}
      </div>
      <p className="di mt-4">
        Resumo dos três playtests, com outras palavras. O livro final pode mudar.
      </p>
    </Pn>
    <Pn t="Voo" v={3}>
      <VooR />
      <p className="di mt-4">
        Regra desta ficha, para o Noturno e o Mi-Go. Os playtests não têm regra de voo.
      </p>
    </Pn>
    <Pn t="Escala de Perigo" v={1}>
      <TabEsc />
      <p className="di mt-4">
        Do Mysterium. Serve para qualquer criatura, e não muda nenhum número.
      </p>
    </Pn>
  </>
);
