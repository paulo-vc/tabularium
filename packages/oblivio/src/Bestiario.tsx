/* As Ameaças: a lista, a ficha de cada uma e o criador. */
import { useMemo, useState } from 'react';
import {
  AMEACAS,
  ARQUETIPOS,
  aspectosDaAmeaca,
  BASE_DO_GRAU,
  COR_DO_GRAU,
  DANO_DO_GRAU,
  desenhoDaAmeaca,
  GRAUS,
  habilidadeDoArquetipo,
  limiarDe,
  maximoDeHabilidades,
  maximoDeRegioes,
  pontosDoGrau,
  REGIOES_DA_AMEACA,
  regioesQueRestam,
  TIPOS_DE_AMEACA,
} from './ameacas';
import { escolheArquivo, leRetrato, porque } from './arquivos';
import { confirma } from './Confirmacao';
import { faixas, NIVEIS, temDado, ZONAS } from './dados';
import { GeradorDeAmeaca } from './Geradores';
import { ImagemDoPalco } from './Golpes';
import ICONES from './icones';
import { arteDe } from './imagens';
import { ATRIBUTOS, novoId } from './regras';
import { useRolagem } from './Rolagem';
import { CONHECIMENTOS } from './textos';
import type { AcaoDaAmeaca, Ameaca, NaCena, TipoDeAcao, Zona } from './tipos';
import { acha, Area, Campo, Conta, Figura, Janela, Numero, Texto, usePalco } from './ui';

type PoeNaCena = (ameaca: Ameaca) => void;
const NOME_DA_ZONA = Object.fromEntries(ZONAS) as Record<Zona, string>;
const TIPOS_DE_ACAO: TipoDeAcao[] = ['Ação', 'Reação', 'Passiva'];

export const Retrato = ({ b, s }: { b: Ameaca; s: number }) => {
  const arte = arteDe(desenhoDaAmeaca(b));
  if (b.img || arte) return <img className={b.img ? '' : 'arte'} src={b.img || arte} alt="" />;
  return <Figura n={ICONES[b.ic] ? b.ic : 'bicho'} s={s} />;
};

export function Bestiario({ cena }: { cena: PoeNaCena }) {
  const { hb, open } = usePalco();
  const [busca, setBusca] = useState('');
  const [grau, setGrau] = useState(0);
  const [tipo, setTipo] = useState('');
  const achadas = useMemo(
    () =>
      [...hb.am, ...AMEACAS]
        .filter(
          (b) =>
            (!grau || b.g === grau) &&
            (!tipo || (tipo === '+' ? b.meu : b.tp === tipo)) &&
            acha(busca, b.n, b.x, b.tp),
        )
        .sort((a, b) => a.g - b.g),
    [hb.am, busca, grau, tipo],
  );
  return (
    <>
      <div className="linha barra">
        <input
          type="search"
          placeholder="Buscar Ameaça"
          aria-label="Buscar Ameaça"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
        <select aria-label="Tipo" value={tipo} onChange={(evento) => setTipo(evento.target.value)}>
          <option value="">Todos os tipos</option>
          {hb.am.length > 0 && <option value="+">Minhas</option>}
          {TIPOS_DE_AMEACA.map((nome) => (
            <option key={nome}>{nome}</option>
          ))}
        </select>
        <button className="tbtn" onClick={() => open(<GeradorDeAmeaca cena={cena} />)}>
          Gerar uma
        </button>
        <button className="tbtn forte" onClick={() => open(<CriadorDeAmeaca cena={cena} />)}>
          Criar Ameaça
        </button>
      </div>
      <div className="linha" role="group" aria-label="Nível">
        <button
          className={`espb largo${grau ? '' : ' on'}`}
          aria-pressed={!grau}
          onClick={() => setGrau(0)}
        >
          Todos os Níveis
        </button>
        {GRAUS.map((g) => (
          <button
            key={g}
            className={`espb largo${grau === g ? ' on' : ''}`}
            aria-pressed={grau === g}
            style={{ color: COR_DO_GRAU[g - 1] }}
            onClick={() => setGrau(grau === g ? 0 : g)}
          >
            Nível {g}
          </button>
        ))}
      </div>
      <div className="ameacas">
        {achadas.map((b) => (
          <button
            key={b.id}
            className="ameaca"
            style={{ '--gc': COR_DO_GRAU[b.g - 1] } as React.CSSProperties}
            onClick={() => open(<FichaDaAmeaca b={b} cena={cena} />)}
          >
            <span className="foto">
              <Retrato b={b} s={64} />
            </span>
            <span className="diz">
              <b>{b.n}</b>
              <small className="grau">
                Nível {b.g} · {b.tp}
              </small>
              <small>
                Estresse {b.lim} · Proteção {b.prot}
              </small>
            </span>
          </button>
        ))}
      </div>
      {!achadas.length && <p className="texto fraco">Nada com esse filtro.</p>}
      <p className="hint">
        As Ameaças prontas são ideias da ficha, com os números na conta do Playtest 1.4. Não são as
        do livro.
      </p>
    </>
  );
}

export function FichaDaAmeaca({
  b,
  cena,
  p,
}: {
  b: Ameaca;
  cena?: PoeNaCena;
  /** Aberta da cena: o nome de lá. */
  p?: NaCena;
}) {
  const { open, close, setHb, toast } = usePalco();
  const { solta, testa } = useRolagem();
  const nome = p?.n ?? b.n;
  const linhas = faixas(b.dif);
  return (
    <Janela
      t={nome}
      w={840}
      pe={
        <>
          {b.meu && !p && (
            <button
              className="tbtn perigo"
              onClick={async () => {
                if (
                  await confirma({
                    title: `Apagar ${b.n}?`,
                    message: 'Não dá para desfazer.',
                    confirmLabel: 'Apagar',
                    danger: true,
                  })
                ) {
                  setHb((antes) => ({ ...antes, am: antes.am.filter(({ id }) => id !== b.id) }));
                  close();
                }
              }}
            >
              Apagar
            </button>
          )}
          {!p && (
            <button
              className="tbtn"
              onClick={() =>
                open(<CriadorDeAmeaca b={b.meu ? b : { ...b, id: novoId() }} cena={cena} />)
              }
            >
              {b.meu ? 'Editar' : 'Copiar e mudar'}
            </button>
          )}
          {cena ? (
            <button
              className="tbtn forte"
              onClick={() => {
                cena(b);
                toast(`${b.n} na cena`);
                close();
              }}
            >
              Pôr na cena
            </button>
          ) : (
            <button className="tbtn forte" onClick={close}>
              Fechar
            </button>
          )}
        </>
      }
    >
      <div className="fam" style={{ '--gc': COR_DO_GRAU[b.g - 1] } as React.CSSProperties}>
        <div>
          <div className="foto grande">
            <Retrato b={b} s={150} />
          </div>
          <p className="grau">
            Nível {b.g} · {b.tp}
            {b.arq?.length ? ` · ${b.arq.join(' e ')}` : ''}
          </p>
          <p className="texto">{b.x}</p>
          <p className="texto">
            <b>
              {p ? `${regioesQueRestam(b, p.pe)} de ` : ''}
              {b.reg ?? REGIOES_DA_AMEACA} {b.reg === 1 ? 'região' : 'regiões'}
            </b>
            : ataca com todas, e perde uma a cada {limiarDe(b)} PE. {b.intr ?? 1} ela nunca perde.
          </p>
        </div>
        <div>
          <div className="numeros">
            {(
              [
                ['Estresse', b.lim, 'it_torso'],
                ['Proteção', b.prot, 'asp_protecao'],
                ['Velocidade', b.vel, 'asp_velocidade'],
                ['PA', b.pa, 'asp_folego'],
              ] as const
            ).map(([rotulo, valor]) => (
              <span key={rotulo}>
                <b>{valor}</b>
                {rotulo}
              </span>
            ))}
          </div>
          <div className="numeros cinco">
            {ATRIBUTOS.map(([chave, rotulo, , cor]) => (
              <span key={chave} style={{ color: cor }}>
                <b>{b.a[chave]}</b>
                {rotulo}
              </span>
            ))}
          </div>
          <div className="sub">Testes contra ela: Dificuldade {NOME_DA_ZONA[b.dif]}</div>
          <p className="texto miudo">
            {NIVEIS.map((nivel, i) => `${nivel} ${linhas[i]}`).join(' · ')}
          </p>
          {b.esp.length > 0 && (
            <>
              <div className="sub">Conhecimentos: toque para rolar com +2</div>
              <div className="linha">
                {b.esp.map((conhecimento) => (
                  <button
                    key={conhecimento}
                    className="espb largo"
                    onClick={() =>
                      testa({ n: `${conhecimento}, ${nome}`, zona: 'normal', esp: true })
                    }
                  >
                    {conhecimento}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="sub">O que ela faz</div>
          {b.ac.map((acao, i) => (
            <div key={i} className="habcard">
              <div className="linha">
                <b className="cresce">
                  {acao.n} <span className="fraco miudo">{acao.t}</span>
                </b>
                {temDado(acao.d) && (
                  <button
                    className="espb largo forte"
                    onClick={() => solta(`${acao.n}, ${nome}`, acao.d)}
                  >
                    Rolar {acao.d} PE
                  </button>
                )}
              </div>
              {(acao.te || acao.al) && (
                <div className="fraco">
                  {[acao.te && `Teste de ${acao.te}`, acao.al && `Alcance: ${acao.al}`]
                    .filter(Boolean)
                    .join('. ')}
                  .
                </div>
              )}
              {acao.x && <div>{acao.x}</div>}
            </div>
          ))}
        </div>
      </div>
    </Janela>
  );
}

const ameacaNova = (): Ameaca => {
  const { lim, prot, vel, atributo, d, dif } = BASE_DO_GRAU[0];
  return {
    id: novoId(),
    n: '',
    g: 1,
    tp: 'Bicho',
    x: '',
    ic: 'bicho',
    a: {
      carne: atributo,
      forca: atributo,
      fuga: atributo,
      determinacao: atributo,
      mente: atributo,
    },
    lim,
    prot,
    vel,
    pa: 5,
    dif,
    reg: REGIOES_DA_AMEACA,
    intr: 1,
    esp: [],
    ac: [{ n: 'Ataque', t: 'Ação', d, al: '1', te: 'Reflexos', x: '' }],
  };
};
const ACOES_PRONTAS: AcaoDaAmeaca[] = [
  {
    n: 'Agarrar',
    t: 'Ação',
    d: '1d4',
    al: '1',
    te: 'Esforço',
    x: 'Se falhar, a Persona fica presa.',
  },
  {
    n: 'Derrubar',
    t: 'Ação',
    d: '',
    al: '1',
    te: 'Reflexos',
    x: 'Se falhar, a Persona fica No Chão.',
  },
  {
    n: 'Dar medo',
    t: 'Ação',
    d: '',
    al: '5',
    te: 'Emocional',
    x: 'Se falhar, a Persona fica com Pavor.',
  },
  {
    n: 'Contra-ataque',
    t: 'Reação',
    d: '1d6',
    al: '1',
    te: 'Reflexos',
    x: 'Uma vez por rodada, quando sofre PE.',
  },
  {
    n: 'Casca',
    t: 'Passiva',
    d: '',
    al: '',
    te: '',
    x: 'No começo do turno, recupera 1 de Proteção.',
  },
];

export function CriadorDeAmeaca({ b, cena }: { b?: Ameaca; cena?: PoeNaCena | undefined }) {
  const { hb, setHb, open, toast } = usePalco();
  const [nova, setNova] = useState<Ameaca>(() => b ?? ameacaNova());
  const muda = (parte: Partial<Ameaca>) => setNova((antes) => ({ ...antes, ...parte }));
  const mudaAcao = (i: number, parte: Partial<AcaoDaAmeaca>) =>
    muda({ ac: nova.ac.map((acao, j) => (j === i ? { ...acao, ...parte } : acao)) });
  const existe = hb.am.some(({ id }) => id === nova.id);
  /** O dano dos ataques acompanha o Nível, se ainda era o de um Nível. */
  const usaGrau = (g: number) => {
    const { lim, prot, vel, atributo, dif, d } = BASE_DO_GRAU[g - 1];
    const antes = BASE_DO_GRAU[nova.g - 1].d;
    muda({
      g,
      lim,
      prot,
      vel,
      dif,
      a: {
        carne: atributo,
        forca: atributo,
        fuga: atributo,
        determinacao: atributo,
        mente: atributo,
      },
      reg: Math.min(nova.reg ?? REGIOES_DA_AMEACA, maximoDeRegioes(g)),
      intr: Math.min(nova.intr ?? 1, g),
      ac: nova.ac.map((acao) => (acao.d === antes ? { ...acao, d } : acao)),
    });
  };
  const pontos = ATRIBUTOS.reduce((soma, [chave]) => soma + nova.a[chave], 0);
  const conta = aspectosDaAmeaca(nova.g, nova.a);
  const [ataque, habilidade] = DANO_DO_GRAU[nova.g - 1];
  const cabem = maximoDeHabilidades(nova.g, nova.intr);
  const arq = nova.arq ?? [];
  const trocaArquetipo = (nome: string) => {
    const [dele] = habilidadeDoArquetipo(nome);
    muda(
      arq.includes(nome)
        ? {
            arq: arq.filter((cada) => cada !== nome),
            ac: nova.ac.filter(({ n, x }) => n !== dele.n || x !== dele.x),
          }
        : { arq: [...arq, nome], ac: [dele, ...nova.ac] },
    );
  };
  const salva = () => {
    const pronta = { ...nova, n: nova.n.trim(), meu: true };
    setHb((antes) => ({
      ...antes,
      am: existe
        ? antes.am.map((cada) => (cada.id === pronta.id ? pronta : cada))
        : [...antes.am, pronta],
    }));
    toast(`${pronta.n} guardada`);
    open(<FichaDaAmeaca b={pronta} cena={cena} />);
  };
  return (
    <Janela
      t={existe ? 'Editar Ameaça' : 'Criar Ameaça'}
      w={840}
      pe={
        <button className="tbtn forte" disabled={!nova.n.trim()} onClick={salva}>
          {nova.n.trim() ? 'Guardar' : 'Falta o nome'}
        </button>
      }
    >
      <div className="fam" style={{ '--gc': COR_DO_GRAU[nova.g - 1] } as React.CSSProperties}>
        <div>
          <div className="foto grande">
            <Retrato b={nova} s={130} />
          </div>
          <div className="linha">
            <button
              className="espb largo"
              onClick={async () => {
                const foto = await escolheArquivo('image/*');
                if (!foto) return;
                try {
                  muda({ img: await leRetrato(foto, 320) });
                } catch (erro) {
                  toast(porque(erro));
                }
              }}
            >
              Pôr foto
            </button>
            {nova.img && (
              <button className="espb largo" onClick={() => muda({ img: undefined })}>
                Tirar
              </button>
            )}
          </div>
          <div className="linha">
            <ImagemDoPalco
              dentro
              tem={nova.corpo}
              retrato={nova.img}
              arte={desenhoDaAmeaca(nova)}
              cor={COR_DO_GRAU[nova.g - 1]}
              on={(corpo) => muda({ corpo })}
            />
          </div>
          <div className="silhuetas" role="group" aria-label="Silhueta">
            {Object.keys(ICONES).map((ic) => (
              <button
                key={ic}
                className={nova.ic === ic ? 'on' : ''}
                aria-label={`Silhueta ${ic}`}
                aria-pressed={nova.ic === ic}
                onClick={() => muda({ ic })}
              >
                <Figura n={ic} s={26} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="grid g2">
            <Campo l="Nome">
              <Texto v={nova.n} on={(n) => muda({ n })} autoFocus />
            </Campo>
            <Campo l="Tipo">
              <Texto v={nova.tp} on={(tp) => muda({ tp })} list="obl-tipos" />
            </Campo>
          </div>
          <datalist id="obl-tipos">
            {TIPOS_DE_AMEACA.map((nome) => (
              <option key={nome} value={nome} />
            ))}
          </datalist>
          <Campo l="Como é">
            <Area v={nova.x} on={(x) => muda({ x })} />
          </Campo>
          <div className="sub">Nível: escolher troca os números abaixo pelos dele</div>
          <div className="linha">
            {GRAUS.map((g) => (
              <button
                key={g}
                className={`espb largo${nova.g === g ? ' on' : ''}`}
                aria-pressed={nova.g === g}
                style={{ color: COR_DO_GRAU[g - 1] }}
                onClick={() => usaGrau(g)}
              >
                Nível {g}
              </button>
            ))}
          </div>
          <div className="sub">Arquétipo: até 2, e cada um dá uma habilidade</div>
          <div className="linha">
            {ARQUETIPOS.map(([nome, x]) => (
              <button
                key={nome}
                className={`espb largo${arq.includes(nome) ? ' on' : ''}`}
                aria-pressed={arq.includes(nome)}
                title={x}
                disabled={arq.length > 1 && !arq.includes(nome)}
                onClick={() => trocaArquetipo(nome)}
              >
                {nome}
              </button>
            ))}
          </div>
          <div className="sub">
            Atributos: {pontos} de {pontosDoGrau(nova.g)} pontos
          </div>
          <div className="grid g5">
            {ATRIBUTOS.map(([chave, rotulo, curto]) => (
              <div key={chave}>
                <span className="nome">{curto}</span>
                <Conta
                  l={rotulo}
                  v={nova.a[chave]}
                  on={(valor) => muda({ a: { ...nova.a, [chave]: valor } })}
                />
              </div>
            ))}
          </div>
          <div className="linha">
            <button
              className="espb largo forte"
              onClick={() => muda({ lim: conta.lim, prot: conta.prot, vel: conta.vel })}
            >
              Usar a conta dos atributos
            </button>
            <span className="fraco">
              Estresse {conta.lim} · Proteção {conta.prot} · Velocidade {conta.vel} · Dor{' '}
              {conta.dor}
            </span>
          </div>
          <div className="grid g4">
            {(
              [
                ['lim', 'Estresse', 999],
                ['prot', 'Proteção', 99],
                ['vel', 'Velocidade', 99],
                ['pa', 'PA', 20],
              ] as const
            ).map(([chave, rotulo, max]) => (
              <Campo key={chave} l={rotulo}>
                <Numero
                  v={nova[chave]}
                  min={chave === 'lim' ? 1 : 0}
                  max={max}
                  on={(valor) => muda({ [chave]: valor })}
                />
              </Campo>
            ))}
          </div>
          <div className="grid g2">
            <Campo l={`Regiões, até ${maximoDeRegioes(nova.g)}`}>
              <Numero
                v={nova.reg ?? REGIOES_DA_AMEACA}
                min={1}
                on={(reg) => muda({ reg, intr: Math.min(nova.intr ?? 1, reg) })}
              />
            </Campo>
            <Campo l={`Quantas nunca perde, até ${nova.g}`}>
              <Numero v={nova.intr ?? 1} min={1} on={(intr) => muda({ intr })} />
            </Campo>
          </div>
          <p className="texto miudo">
            Ataca com todas as regiões, e perde uma a cada {limiarDe(nova)} PE.
          </p>
          <Campo l="Dificuldade dos testes contra ela">
            <select
              value={nova.dif}
              onChange={(evento) => muda({ dif: evento.target.value as Zona })}
            >
              {ZONAS.map(([chave, rotulo]) => (
                <option key={chave} value={chave}>
                  {rotulo}
                </option>
              ))}
            </select>
          </Campo>
          <div className="sub">Conhecimentos</div>
          <div className="linha">
            {CONHECIMENTOS.map(({ k, n }) => (
              <button
                key={k}
                className={`espb largo${nova.esp.includes(n) ? ' on' : ''}`}
                aria-pressed={nova.esp.includes(n)}
                onClick={() =>
                  muda({
                    esp: nova.esp.includes(n)
                      ? nova.esp.filter((cada) => cada !== n)
                      : [...nova.esp, n],
                  })
                }
              >
                {n}
              </button>
            ))}
          </div>
          <div className="sub">
            O que ela faz: {nova.ac.length} de {cabem} habilidades
          </div>
          <p className="texto miudo">
            Dano médio do Nível: ataque {ataque}+{conta.dor}, habilidade {habilidade}.
          </p>
          {nova.ac.map((acao, i) => (
            <div key={i} className="habcard grid">
              <div className="linha">
                <Texto
                  className="habn"
                  aria-label="Nome da ação"
                  placeholder="nome"
                  v={acao.n}
                  on={(n) => mudaAcao(i, { n })}
                />
                <select
                  className="curto"
                  aria-label="Tipo da ação"
                  value={acao.t}
                  onChange={(evento) => mudaAcao(i, { t: evento.target.value as TipoDeAcao })}
                >
                  {TIPOS_DE_ACAO.map((tipo) => (
                    <option key={tipo}>{tipo}</option>
                  ))}
                </select>
                <button
                  className="x"
                  aria-label={`Tirar ${acao.n || 'ação'}`}
                  onClick={() => muda({ ac: nova.ac.filter((_, j) => j !== i) })}
                >
                  ✕
                </button>
              </div>
              {acao.t !== 'Passiva' && (
                <div className="grid g3">
                  <Campo l="PE">
                    <Texto v={acao.d} on={(d) => mudaAcao(i, { d })} placeholder="1d6+2" />
                  </Campo>
                  <Campo l="Alcance">
                    <Texto v={acao.al} on={(al) => mudaAcao(i, { al })} placeholder="casas" />
                  </Campo>
                  <Campo l="Teste do alvo">
                    <select
                      value={acao.te}
                      onChange={(evento) => mudaAcao(i, { te: evento.target.value })}
                    >
                      <option value="">Nenhum</option>
                      {CONHECIMENTOS.map(({ k, n }) => (
                        <option key={k}>{n}</option>
                      ))}
                    </select>
                  </Campo>
                </div>
              )}
              <Area
                aria-label="O que acontece"
                placeholder="o que acontece"
                v={acao.x}
                on={(x) => mudaAcao(i, { x })}
              />
            </div>
          ))}
          <div className="linha">
            <button
              className="espb largo"
              disabled={nova.ac.length >= 24}
              onClick={() =>
                muda({ ac: [...nova.ac, { n: '', t: 'Ação', d: '', al: '', te: '', x: '' }] })
              }
            >
              + em branco
            </button>
            {ACOES_PRONTAS.map((acao) => (
              <button
                key={acao.n}
                className="espb largo"
                disabled={nova.ac.length >= 24}
                onClick={() => muda({ ac: [...nova.ac, acao] })}
              >
                + {acao.n}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Janela>
  );
}
