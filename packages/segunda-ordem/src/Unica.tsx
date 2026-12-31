/* Habilidade única: um poder que só esta pessoa ou esta criatura tem. */
import { useState } from 'react';
import { TAG, type Dd } from './base';
import { etiq, uid, type F, type Hx } from './tipos';
import { Dado, Esc, EscD, Etq, Fd, Mod, Ps, Ric, Tg, Tx, useApp } from './ui';
const QA = [
    'um aliado cai',
    'fica com metade dos PV ou menos',
    'falha em um teste',
    'leva dano',
    'está no escuro',
    'a cena começa',
  ],
  QC = [
    'alguém olha para ela',
    'fica com metade dos PV ou menos',
    'alguém gasta PD perto dela',
    'um agente cai',
    'a rodada termina',
    'é atacada de perto',
  ];
const FA = [
    'age de novo na hora',
    'some +[8] no próximo teste',
    'não pode ser vista até a próxima rodada',
    'troca de lugar com alguém ao alcance curto',
    'ignora o próximo dano',
    'faz uma pergunta que o mestre responde com a verdade',
  ],
  FC = [
    'todos ao alcance curto perdem [6] PD',
    'some +[8] no próximo ataque',
    'recupera [10] PV',
    'puxa alguém até alcance curto',
    'deixa alguém *confuso* por 1 rodada',
    'apaga todas as luzes',
  ];
const PR: [string, string][] = [
    ['', 'Nada'],
    ['pd', 'PD'],
    ['pv', 'PV'],
    ['pav', 'Dado de pavor'],
    ['cond', 'Fica fatigado'],
  ],
  G = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s),
  pt = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.');
export function CriaUn({ f: f0, poe }: { f?: F; poe?: (h: Hx) => void }) {
  const { f: fa, up, close, toast } = useApp(),
    f = f0 ?? fa!,
    c = f.t === 'c',
    [n, setN] = useState(''),
    [og, setOg] = useState(''),
    [qd, setQd] = useState(''),
    [fz, setFz] = useState(''),
    [pr, setPr] = useState(''),
    [qt, setQt] = useState(3),
    [li, setLi] = useState('cena'),
    [t, setT] = useState(c ? '' : 'Ação livre'),
    [d, setD] = useState<Dd | 0>(0),
    [bar, setBar] = useState(0),
    [x, setX] = useState<string | null>(null);
  const custo = pr === 'pd' ? `*${qt} PD*` : pr === 'pv' ? `*${qt} PV*` : '',
    ini = [li && `*Uma vez por ${li}*`, qd && `quando ${qd}`].filter(Boolean).join(', '),
    quem = c ? 'ela' : 'você',
    meio = fz.trim() || (c ? 'escreva o que ela faz' : 'escreva o que você faz'),
    auto = [
      pt(
        G(
          `${ini}${ini ? ', ' : ''}${custo ? `${pr === 'pd' ? (c ? 'gasta' : 'gaste') : c ? 'perde' : 'perca'} ${custo}: ` : ''}${meio}`,
        ),
      ),
      d ? (c ? `Nesse teste, soma +[${d}].` : `Nesse teste, some +[${d}].`) : '',
      pr === 'pav'
        ? `Depois, ${quem} rola o próximo teste com *dado de pavor*.`
        : pr === 'cond'
          ? `Depois, ${quem} fica *${c ? 'fatigada' : 'fatigado'}*.`
          : '',
    ]
      .filter(Boolean)
      .join(' '),
    tx = x ?? auto;
  const h: Hx = {
      id: 'novo',
      n: n || 'Nome da habilidade',
      x: tx,
      un: true,
      ...(t ? { t } : {}),
      ...(og.trim() ? { og: og.trim() } : {}),
      ...(d || pr === 'pd'
        ? { uso: { ...(pr === 'pd' ? { pd: qt } : {}), ...(d ? { d: d as Dd } : {}) } }
        : {}),
      ...(bar ? { bar: { v: 0, m: bar } } : {}),
    },
    op = (l: string[], g: (s: string) => void, v: string) => (
      <div className="lin mt-2">
        {l.map((q) => (
          <button
            key={q}
            type="button"
            className={`ch${v === q ? ' on' : ''}`}
            onClick={() => g(v === q ? '' : q)}
          >
            {q.replace(/\*/g, '').replace(/\[(\d+)\]/g, 'd$1')}
          </button>
        ))}
      </div>
    );
  const salva = () => {
    const q = { ...h, id: uid(), n: n || 'Habilidade única' };
    if (poe) poe(q);
    else up('habilidade única', (z) => ({ ...z, hab: [...z.hab, q] }) as F);
    toast('Na ficha');
    close();
  };
  return (
    <Mod
      t="Habilidade única"
      w={960}
      foot={
        <button className="b p gr" disabled={!fz.trim() && x === null} onClick={salva}>
          Pôr na ficha
        </button>
      }
    >
      <div className="crh">
        <div className="grid gap-4">
          <p className="di">
            {c
              ? 'O que só esta criatura faz, e que os agentes vão lembrar.'
              : 'O que só esta pessoa consegue fazer, e o motivo.'}
          </p>
          <Fd l="Nome">
            <Tx
              v={n}
              on={setN}
              className="gde"
              placeholder={c ? 'O Último Sino' : 'O Dia Que Não Acabou'}
              maxLength={60}
            />
          </Fd>
          <Fd l="De onde veio, se quiser">
            <Tx
              v={og}
              on={setOg}
              placeholder={
                c ? 'O som que ela ouviu quando morreu' : 'O que ficou depois do acidente'
              }
              maxLength={160}
            />
          </Fd>
          <div>
            <Fd l="Acontece quando">
              <Tx v={qd} on={setQd} placeholder={(c ? QC : QA)[1]} />
            </Fd>
            {op(c ? QC : QA, setQd, qd)}
          </div>
          <div>
            <Fd l="O que faz">
              <Tx area rows={3} v={fz} on={setFz} placeholder={c ? FC[0] : FA[3]} />
            </Fd>
            {op(c ? FC : FA, setFz, fz)}
          </div>
          <Esc l="O que custa" o={PR} v={pr} on={setPr} />
          {(pr === 'pd' || pr === 'pv') && (
            <Ps l={pr === 'pd' ? 'Quanto PD' : 'Quanto PV'} v={qt} a={1} b={40} on={setQt} />
          )}
          <Esc
            l="Limite"
            o={[
              ['', 'Sem limite'],
              ['rodada', 'Por rodada'],
              ['cena', 'Por cena'],
              ['missão', 'Por missão'],
            ]}
            v={li}
            on={setLi}
          />
          {!c && (
            <div>
              <p className="lab">Soma um dado na hora de rolar</p>
              <div className="lin">
                <EscD l="Dado" v={d as Dd} o={[4, 6, 8, 10, 12]} on={setD} />
                {d > 0 && (
                  <button type="button" className="lk" onClick={() => setD(0)}>
                    Nenhum
                  </button>
                )}
              </div>
            </div>
          )}
          <Tg
            l="Tem barra de espaços"
            x="Para marcar cargas ou contagem"
            v={bar > 0}
            on={(v) => setBar(v ? 3 : 0)}
          />
          {bar > 0 && <Ps l="Quantos espaços" v={bar} a={1} b={12} on={setBar} />}
          <Esc
            l="Tipo"
            o={[['', 'Nenhum'], ...TAG.map((q) => [q, q] as [string, string])]}
            v={t}
            on={setT}
          />
        </div>
        <div className="crp">
          <p className="lab">Como fica</p>
          <div className="pre un">
            <Etq v={3}>{h.n}</Etq>
            <small>{etiq(h)}</small>
            {h.bar && (
              <span className="impb mi">
                {Array.from({ length: h.bar.m }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            )}
            <div className="ric">
              <Ric t={tx} />
            </div>
            {og && <p className="di">{og}</p>}
          </div>
          <Fd l="Texto final">
            <Tx area rows={5} v={tx} on={setX} />
          </Fd>
          {x !== null && (
            <button type="button" className="lk" onClick={() => setX(null)}>
              Voltar ao texto automático
            </button>
          )}
          {d > 0 && (
            <p className="di">
              Na hora de rolar aparece um botão com <Dado d={d as Dd} s={20} />.
            </p>
          )}
        </div>
      </div>
    </Mod>
  );
}
