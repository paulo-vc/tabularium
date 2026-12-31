import { useState } from 'react';
import { EQUIPAMENTOS } from './equipamento';
import { figuraDoItem } from './imagens';
import { faltaPara, presoNoCorpo } from './itens';
import {
  comAmparo,
  comLimite,
  completaLimite,
  comPe,
  companhiaDe,
  comProtese,
  danoDoItem,
  deCarne,
  devolveMembro,
  divideLimite,
  doCatalogo,
  MEMBROS,
  NOME_DA_REGIAO,
  partesDe,
  partilhaIgual,
  perdeMembro,
  perdeu,
  armaNaProtese,
  embuteArma,
  FALHAS_DA_PROTESE,
  proteseQuebrada,
  soltaArma,
  quebrado,
  REGIOES,
  temHabilidade,
} from './regras';
import { foraDeAcao } from './automacao';
import { BotoesDoCorpo } from './Vida';
import type { Equipamento, Item, Membro, Regiao } from './tipos';
import { Cartao, Conta, Desenho, Janela, Numero, useFicha, usePalco } from './ui';

const SEM_MEMBRO: Record<Membro, string> = {
  bdir: 'corpo_bdir_s2',
  besq: 'corpo_besq_s2',
  pdir: 'corpo_pdir_s1',
  pesq: 'corpo_pesq_s1',
};
const LUGAR: Record<Membro, { top?: number; bottom?: number; left?: number; right?: number }> = {
  bdir: { top: 40, left: 0 },
  besq: { top: 40, right: 0 },
  pdir: { bottom: 22, left: 0 },
  pesq: { bottom: 22, right: 0 },
};
const FORA_DE_ACAO = [
  '1ª vez: No Chão + Sem Reação; ao se recuperar, recupera ½ do limite máximo. Role um Fardo.',
  '2ª vez: No Chão + Sem Reação; ao se recuperar, recupera Fôlego +1. Role um Fardo.',
  '3ª vez: morte.',
];

export function Corpo() {
  const { s, c, up } = useFicha();
  const { open } = usePalco();
  const extras = [
    Object.keys(s.pros).length > 0 && 'prótese',
    s.inv.some((item) => item.amparo) && 'Amparo',
    companhiaDe(s) && 'Companhia',
  ].filter(Boolean);
  return (
    <Cartao t="Estresse">
      <div className="z foa">
        <span>Fora de Ação</span>
        <span className="bx">
          {FORA_DE_ACAO.map((texto, i) => (
            <button
              key={i}
              title={texto}
              aria-label={`Fora de Ação, ${texto}`}
              aria-pressed={i < s.foa}
              onClick={() =>
                up('foa', (antes) =>
                  antes.foa === i + 1 ? { ...antes, foa: i } : foraDeAcao({ ...antes, foa: i }),
                )
              }
            >
              <Desenho n={`foa${i + 1}`} className={i < s.foa ? 'on' : ''} />
            </button>
          ))}
        </span>
      </div>
      <div className="z limite">
        <div
          className={`total${c.pe * 4 >= c.total * 3 ? ' perto' : ''}`}
          role="meter"
          aria-label="Estresse total"
          aria-valuenow={c.pe}
          aria-valuemin={0}
          aria-valuemax={c.total}
        >
          <i style={{ width: `${Math.min(100, (c.pe / Math.max(1, c.total)) * 100)}%` }} />
          <span>
            <b>{c.pe}</b> de <b className="i-limite">{c.total}</b>
          </span>
        </div>
        <div className="linha">
          <span className="cresce">
            Limite {c.total}: {c.papel.lim} de {c.papel.n} + {c.limite - c.papel.lim}
            {c.extra > 0 && ` + ${c.extra} de ${extras.join(' e ')}`}
          </span>
          {c.distribuido !== c.limite && (
            <>
              <span className="warn">
                {c.distribuido < c.limite
                  ? `Faltam ${c.limite - c.distribuido} nas regiões`
                  : `Passou ${c.distribuido - c.limite} nas regiões`}
              </span>
              {c.distribuido > 0 && c.distribuido < c.limite && (
                <button className="espb largo" onClick={() => up('limite', completaLimite)}>
                  Completar
                </button>
              )}
              <button className="espb largo" onClick={() => up('limite', divideLimite)}>
                Dividir
              </button>
            </>
          )}
        </div>
      </div>
      <div className="stage">
        <svg className="ring" viewBox="0 0 400 420" aria-hidden="true" fill="none">
          <rect x="36" y="30" width="328" height="360" strokeWidth="2" />
          <circle cx="200" cy="210" r="188" strokeWidth="2" />
          <g strokeWidth="1.5">
            <path d="M36 30h20M36 30v20 M364 30h-20M364 30v20 M36 390h20M36 390v-20 M364 390h-20M364 390v-20" />
          </g>
        </svg>
        <div className="bodywrap">
          <Desenho n="corpo_torso" className="lay" />
          {MEMBROS.map((k) => {
            const sem = perdeu(s, k);
            const nome = sem ? SEM_MEMBRO[k] : s.pros[k] ? `pros3_${k}` : `corpo_${k}`;
            return <Desenho key={nome} n={nome} className={`lay${s.pros[k] ? ' protese' : ''}`} />;
          })}
        </div>
        <div className="vig" />
        {REGIOES.map(([k, nome, curto]) => (
          <RegiaoDoCorpo key={k} k={k} nome={nome} curto={curto} abre={open} />
        ))}
      </div>
      <Amparo />
      <PeDaCompanhia />
      <BotoesDoCorpo />
      <div className="hint z">
        Clique no membro pra perdê-lo (Guilhotina): o limite dele vai para o resto do corpo. No
        lugar dá para pôr uma prótese, no ⚙.
      </div>
    </Cartao>
  );
}

function RegiaoDoCorpo({
  k,
  nome,
  curto,
  abre,
}: {
  k: Regiao;
  nome: string;
  curto: string;
  abre: (tela: React.ReactNode) => void;
}) {
  const { s, up } = useFicha();
  const { c, m } = s.estresse[k];
  const sem = perdeu(s, k);
  const protese = k !== 'torso' && !!s.pros[k];
  return (
    <div
      className={`rg${k === 'torso' ? ' core' : ''}${sem ? ' s2' : ''}${protese ? ' prosed' : ''}${m > 0 && c >= m ? ' cheia' : ''}`}
      data-k={k}
      style={k === 'torso' ? undefined : LUGAR[k]}
      role="group"
      aria-label={nome}
    >
      <div className="rgh">
        {k === 'torso' ? (
          <>
            <Desenho n="it_torso" className="ricon" />
            {curto}
          </>
        ) : (
          <>
            <button
              className={`limbtog${sem ? ' gone' : ''}`}
              aria-label={sem ? `Devolver: ${nome}` : `Perder: ${nome}`}
              aria-pressed={sem}
              onClick={() => {
                if (sem) up('membro', (antes) => devolveMembro(antes, k));
                else if (!protese && m > 0) abre(<Perde k={k} />);
                else up('membro', (antes) => perdeMembro(antes, k));
              }}
            >
              <Desenho n={protese ? `it_pros_${k}` : `it_${k}`} />
              <i />
            </button>
            <span className="rnm">{curto}</span>
            {(sem || protese) && (
              <button
                className={`prosbtn${protese ? ' on' : ''}`}
                title="Prótese"
                aria-label={`Prótese: ${nome}`}
                onClick={() => abre(<Protese k={k} />)}
              >
                ⚙
              </button>
            )}
          </>
        )}
      </div>
      <div className="cnt">
        <button
          aria-label={`${nome}: menos 1 de Estresse`}
          disabled={!c}
          onClick={() => up('pe', (antes) => comPe(antes, k, -1))}
        >
          −
        </button>
        <span className="vv">
          <span className="cur">{c}</span>/
          {protese ? (
            <span className="fixo" title="A prótese aguenta sempre 5">
              {m}
            </span>
          ) : (
            <Numero
              className="mx"
              aria-label={`${nome}: limite`}
              v={m}
              on={(valor) => up(`campo limite ${k}`, (antes) => comLimite(antes, k, valor))}
            />
          )}
        </span>
        <button
          aria-label={`${nome}: mais 1 de Estresse`}
          disabled={c >= m}
          onClick={() => up('pe', (antes) => comPe(antes, k, 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** Perdeu o membro: para onde vai o limite dele. */
function Perde({ k }: { k: Membro }) {
  const { s, up } = useFicha();
  const { close } = usePalco();
  const { c, m } = s.estresse[k];
  const [partilha, setPartilha] = useState(() => partilhaIgual(s, k, m));
  const resta = m - Object.values(partilha).reduce((soma, valor) => soma + valor, 0);
  return (
    <Janela
      t={`Perder: ${NOME_DA_REGIAO[k]}`}
      pe={
        <>
          <button className="tbtn" onClick={close}>
            Cancelar
          </button>
          <button
            className="tbtn forte"
            disabled={resta !== 0}
            onClick={() => {
              up('membro', (antes) => perdeMembro(antes, k, partilha));
              close();
            }}
          >
            Perder o membro
          </button>
        </>
      }
    >
      <p className="texto">
        O limite <b className="badge">{m}</b> dele vai para o resto do corpo. Falta distribuir:{' '}
        <b className={resta ? 'warn' : ''}>{resta}</b>.
        {c > 0 && ` Os ${c} PE que estão nele vão juntos, para onde houver mais folga.`}
      </p>
      <div className="grid">
        {REGIOES.filter(([cada]) => cada !== k && deCarne(s, cada)).map(([cada, nome]) => {
          const vai = partilha[cada] ?? 0;
          return (
            <div key={cada} className="attr">
              <Desenho n={`it_${cada}`} className="aicon" />
              <span className="nm">{nome}</span>
              <span className="fraco">
                {s.estresse[cada].m} → {s.estresse[cada].m + vai}
              </span>
              <Conta
                l={`${nome} recebe`}
                v={vai}
                max={vai + resta}
                on={(valor) => setPartilha({ ...partilha, [cada]: valor })}
              />
            </div>
          );
        })}
      </div>
    </Janela>
  );
}

/** O Estresse da Companhia, a região a mais de Quem Comanda. */
function PeDaCompanhia() {
  const { s, up } = useFicha();
  const parte = partesDe(s).find(({ k }) => k === 'companhia');
  if (!parte) return null;
  return (
    <div className="z amparo" role="group" aria-label="Estresse da Companhia">
      <span className="rnm cresce">{parte.nome}</span>
      <Conta
        l="Estresse da Companhia"
        v={parte.c}
        max={parte.m}
        on={(valor) => up('pe', (antes) => comPe(antes, 'companhia', valor - parte.c))}
      >
        {parte.c}/{parte.m}
      </Conta>
    </div>
  );
}

/** O equipamento que virou uma região do corpo. Só para quem tem a habilidade. */
export function Amparo() {
  const { s, up } = useFicha();
  const qual = s.inv.findIndex((item) => item.amparo);
  const item = s.inv.at(qual);
  if (!temHabilidade(s, 'Amparo') && qual < 0) return null;
  const pode = s.inv
    .map((cada, i) => ({ cada, i }))
    .filter(({ cada }) => cada.dm > 0 && !cada.em && !cada.na && (cada.amparo || !quebrado(cada)));
  return (
    <div className="z amparo" role="group" aria-label="Amparo">
      <span className="rnm">Amparo</span>
      <select
        className="cresce"
        aria-label="Equipamento que é o Amparo"
        value={qual}
        onChange={(evento) => {
          const i = Number(evento.target.value);
          up('amparo', (antes) => comAmparo(antes, i < 0 ? undefined : i));
        }}
      >
        <option value={-1}>
          {pode.length
            ? 'escolha um equipamento'
            : 'nenhum equipamento com durabilidade na mochila'}
        </option>
        {pode.map(({ cada, i }) => (
          <option key={i} value={i}>
            {cada.n} (aguenta {cada.dm})
          </option>
        ))}
      </select>
      {qual >= 0 && item && (
        <Conta
          l="Estresse do Amparo"
          v={item.dm - item.dc}
          max={item.dm}
          on={(valor) => up('pe', (antes) => comPe(antes, 'amparo', valor - (item.dm - item.dc)))}
        >
          {item.dm - item.dc}/{item.dm}
        </Conta>
      )}
    </div>
  );
}

const DO_CATALOGO = (tipo: string) => EQUIPAMENTOS.filter(([grupo]) => grupo.startsWith(tipo));
const PROTESE = DO_CATALOGO('Utilidades')[0][1][0];

type TipoDeProtese = 'membro' | 'juntos' | 'arma';

/** Escolhe o que fica no lugar do membro: um membro novo, com ou sem arma, ou só a arma. */
export function Protese({ k }: { k: Membro }) {
  const { s, up } = useFicha();
  const { close } = usePalco();
  const embutida = s.inv.at(armaNaProtese(s, k));
  const temArma = armaNaProtese(s, k) >= 0;
  const [tipo, setTipo] = useState<TipoDeProtese>(temArma ? 'juntos' : 'membro');
  const [nome, setNome] = useState('');
  const posta = s.pros[k];
  const membro = k[0] === 'b' ? 'Braço' : 'Perna';
  const pedeArma = tipo !== 'membro';
  const minhas = s.inv.filter(
    (item) =>
      !presoNoCorpo(item) &&
      !quebrado(item) &&
      !proteseQuebrada(item) &&
      (pedeArma ? !item.pros && !!danoDoItem(item) && !!item.dm : item.pros),
  );
  const novas: readonly Equipamento[] = pedeArma
    ? DO_CATALOGO('Armas').flatMap(([, itens]) => itens)
    : [PROTESE];
  const instala = (item: Item) => {
    const posto = pedeArma && nome.trim() ? { ...item, n: nome.trim() } : item;
    up('protese', (antes) => {
      // Com outro nome, a da mochila é trocada pela nova no mesmo lugar.
      const base = { ...antes, inv: antes.inv.map((cada) => (cada === item ? posto : cada)) };
      return tipo === 'juntos'
        ? embuteArma(base, k, posto, doCatalogo(PROTESE))
        : comProtese(base, k, posto);
    });
    close();
  };
  const linha = (item: Item, detalhe: string, chave: string) => {
    const falta = pedeArma && faltaPara(s, item);
    return (
      <button key={chave} className="fload" disabled={!!falta} onClick={() => instala(item)}>
        {item.img && <img src={figuraDoItem(item.img)} alt="" />}
        <span>
          {item.n || 'prótese'} <span className="fraco">{falta || detalhe}</span>
        </span>
      </button>
    );
  };
  return (
    <Janela t={`Prótese — ${NOME_DA_REGIAO[k]}`}>
      {posta && (
        <>
          <div className="prosinst">
            ⚙ Instalada: <b>{posta}</b>
            {temArma && embutida && (
              <>
                {' '}
                com <b>{embutida.n || 'arma'}</b>
              </>
            )}
          </div>
          {temArma && (
            <button className="mbig" onClick={() => up('protese', (antes) => soltaArma(antes, k))}>
              Tirar só a arma
            </button>
          )}
          <button
            className="mbig"
            onClick={() => {
              up('protese', (antes) => perdeMembro(antes, k));
              close();
            }}
          >
            ✕ Remover prótese
          </button>
        </>
      )}
      <div className="linha" role="group" aria-label="Tipo de prótese">
        {(
          [
            ['membro', membro],
            ['juntos', `${membro} com arma`],
            ['arma', 'Só a arma'],
          ] as const
        ).map(([qual, texto]) => (
          <button
            key={qual}
            className={`tbtn${tipo === qual ? ' on' : ''}`}
            aria-pressed={tipo === qual}
            onClick={() => setTipo(qual)}
          >
            {texto}
          </button>
        ))}
      </div>
      <p className="texto">
        {tipo === 'membro'
          ? `Um membro novo no lugar do que falta. Faz o que ${membro === 'Braço' ? 'o braço fazia' : 'a perna fazia'}.`
          : tipo === 'juntos'
            ? `${membro === 'Braço' ? 'O braço serve' : 'A perna serve'} como antes e tem uma arma embutida, como um canhão. Ela está sempre à mão e não ocupa espaço.`
            : 'A arma fica no lugar do membro: está sempre à mão e não ocupa espaço.'}
      </p>
      {pedeArma && (
        <label>
          <span className="ml">Nome da arma (se quiser)</span>
          <input
            value={nome}
            maxLength={60}
            placeholder="Canhão de braço"
            onChange={(evento) => setNome(evento.target.value)}
          />
        </label>
      )}
      {minhas.length > 0 && (
        <>
          <div className="fmhint">Da mochila:</div>
          {minhas.map((item, i) =>
            linha(item, danoDoItem(item) && `${danoDoItem(item)} PE`, `m${i}`),
          )}
          <div className="fmhint">Nova:</div>
        </>
      )}
      {novas.map((item) => linha(doCatalogo(item), item.st, item.n))}
      <div className="prosrules">
        • Aguenta <b>5</b> de Estresse, além do limite da Persona.
        <br />• Não cura com descanso/cura normal — só Kit de Ferramentas ou habilidade (ex.:
        “Ajudar os Necessitados”).
        <br />• <b>{FALHAS_DA_PROTESE} Falhas Extremas</b> em ataque a destroem, e a arma dela para.
        O Kit de Ferramentas tira falhas.
        <br />• Aceita 1 modificação, de qualquer tipo que não seja de consumível.
      </div>
    </Janela>
  );
}
