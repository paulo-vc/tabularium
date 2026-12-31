/* A folha inteira: a barra, o guia, o menu e o desfazer. E a mesa de Quem Narra. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Aparencia, Temas } from './Aparencia';
import { escolheArquivo, nomeDeArquivo, salvaArquivo } from './arquivos';
import { confirma, Confirmacao } from './Confirmacao';
import { Criador } from './Criador';
import { Folha, PARTES, Selo, type ParteDaFolha } from './Folha';
import { emTexto, juntaCriado, leArquivo, mesaEmTexto } from './guarda';
import { MesaDeQuemNarra } from './Mestre';
import { PalcoDaPersona } from './PalcoDaPersona';
import type { PonteDaFicha, PonteDaMesa } from './ponte';
import { contas, fichaNova, novoId, papelDe } from './regras';
import { Rolagem } from './Rolagem';
import { aparencia, desenhoDoTema, temaDe } from './temas';
import type { Criado, Ficha, Mesa } from './tipos';
import { RecebeGolpe } from './Vida';
import { Cartao, ContextoDaFicha, ContextoDoPalco, Desenho, Janela, usePalco } from './ui';

/** Quantas mudanças dá para desfazer. */
const DESFAZER = 60;
const SEM_CRIADO: Criado = { am: [], fi: [] };
const nada = () => undefined;

/** Diz ao estilo a largura do lugar onde a folha está: a tela toda, ou um painel de lado. */
const LARGURAS = [
  ['media', 1040],
  ['palma', 700],
  ['estreita', 540],
] as const;
function medeLargura(onde: HTMLElement | null) {
  if (!onde) return;
  const mede = () => {
    onde.dataset.largura = LARGURAS.filter(([, ate]) => onde.clientWidth <= ate)
      .map(([nome]) => nome)
      .join(' ');
  };
  mede();
  const olho = new ResizeObserver(mede);
  olho.observe(onde);
  return () => olho.disconnect();
}

/** Um recado que some sozinho. */
function useRecado() {
  const [recado, setRecado] = useState('');
  useEffect(() => {
    if (!recado) return;
    const espera = setTimeout(() => setRecado(''), 2600);
    return () => clearTimeout(espera);
  }, [recado]);
  return [
    setRecado,
    recado && (
      <div className="aviso" role="status">
        {recado}
      </div>
    ),
  ] as const;
}

/** A ficha com o desfazer: letras seguidas no mesmo campo são um passo só. */
function useDesfazer(s: Ficha | null, guarda: (nova: Ficha) => void) {
  const [passos, setPassos] = useState<{ s: Ficha; motivo: string; quando: number }[]>([]);
  const agora = useRef(s);
  useEffect(() => {
    agora.current = s;
  }, [s]);
  const poe = useCallback(
    (nova: Ficha) => {
      agora.current = nova;
      guarda(nova);
    },
    [guarda],
  );
  const up = useCallback(
    (motivo: string, muda: (antes: Ficha) => Ficha) => {
      const antes = agora.current;
      if (!antes) return;
      const mudada = muda(antes);
      if (mudada === antes) return;
      const quando = Date.now();
      setPassos((passos) => {
        const ultimo = passos.at(-1);
        return ultimo &&
          motivo.startsWith('campo') &&
          ultimo.motivo === motivo &&
          quando - ultimo.quando < 1500
          ? [...passos.slice(0, -1), { ...ultimo, quando }]
          : [...passos.slice(1 - DESFAZER), { s: antes, motivo, quando }];
      });
      poe(mudada);
    },
    [poe],
  );
  const desfaz = () => {
    const ultimo = passos.at(-1);
    if (!ultimo) return;
    setPassos(passos.slice(0, -1));
    poe(ultimo.s);
  };
  return { up, desfaz, tem: passos.length > 0, poe };
}

/** Os botões da página original, embaixo do nome. */
function Ferramentas({
  s,
  aoGuia,
  aoCarregar,
}: {
  s: Ficha;
  aoGuia: () => void;
  aoCarregar: (nova: Ficha) => void;
}) {
  const { open, toast } = usePalco();
  const tema = temaDe(s.tema);
  const desenho = desenhoDoTema(tema);
  const carrega = async () => {
    const nova = await pedeFicha(toast);
    if (nova) aoCarregar(nova);
  };
  return (
    <div className="toolbar">
      <button
        className="tbtn"
        onClick={() => {
          salvaArquivo(`${nomeDeArquivo(s.nome)}.oblivio.json`, emTexto(s));
          toast('Arquivo salvo');
        }}
      >
        <Desenho n="ic_save" className="tbico" />
        Salvar ficha
      </button>
      <button className="tbtn" onClick={() => void carrega()}>
        <Desenho n="ic_load" className="tbico" />
        Carregar ficha
      </button>
      <button className="tbtn" onClick={aoGuia}>
        ✦ Guia
      </button>
      <button className="tbtn i-themebtn" onClick={() => open(<Aparencia />)}>
        {desenho && <img className="tbico" src={desenho} alt="" />}
        {tema.n} ▾
      </button>
    </div>
  );
}

async function pedeFicha(toast: (recado: string) => void) {
  const arquivo = await escolheArquivo('.json,application/json');
  if (!arquivo) return null;
  const lido = leArquivo(await arquivo.text());
  const [primeira] = lido?.fichas ?? [];
  if (!primeira) {
    toast(
      lido
        ? 'Esse arquivo é da mesa de Quem Narra. Abra-o lá.'
        : 'Esse arquivo não é de uma ficha de Oblívio.',
    );
    return null;
  }
  toast(
    lido && lido.fichas.length > 1
      ? 'Abri a primeira. Para trazer todas, use Fichas › Importar.'
      : `${primeira.nome || 'Ficha'} carregada`,
  );
  return primeira;
}

export function FolhaDeOblivio({ ponte }: { ponte: PonteDaFicha }) {
  const { aoMudar } = ponte;
  const [s, setS] = useState(ponte.ficha);
  const [vista, setVista] = useState(ponte.ficha);
  const [enviada, setEnviada] = useState(ponte.ficha);
  // Mudou fora daqui: Quem Narra, ou a pessoa em outro aparelho.
  if (ponte.ficha !== vista) {
    setVista(ponte.ficha);
    if (ponte.ficha !== enviada) setS(ponte.ficha);
  }
  const guarda = useCallback(
    (nova: Ficha) => {
      setS(nova);
      setEnviada(nova);
      aoMudar(nova);
    },
    [aoMudar],
  );
  const { up, desfaz, tem, poe } = useDesfazer(s, guarda);
  const [tela, setTela] = useState<ReactNode>(null);
  const [guia, setGuia] = useState(false);
  const [parte, setParte] = useState<ParteDaFolha>('ficha');
  /** Quantas vezes a barra do celular abriu o palco: ali ele já vem em tela cheia. */
  const [palcos, setPalcos] = useState(0);
  const [toast, recado] = useRecado();
  const topo = useRef<HTMLDivElement>(null);
  useEffect(() => medeLargura(topo.current), []);
  const sobe = () => topo.current?.scrollIntoView();
  const c = useMemo(() => contas(s ?? fichaNova()), [s]);
  const palco = {
    open: setTela,
    close: () => setTela(null),
    toast,
    hb: SEM_CRIADO,
    setHb: nada,
  };
  const comeca = (comGuia: boolean) => {
    poe({ ...fichaNova(), nome: ponte.nome });
    setGuia(comGuia);
    sobe();
  };
  const aparece = s ?? fichaNova();
  const naVez = ponte.palco?.cena.quem.find(({ id }) => id === ponte.palco?.cena.vez);
  const [recebidos, setRecebidos] = useState<string[]>([]);
  const [adiado, setAdiado] = useState('');
  /** O golpe que espera ela dizer onde recebe. */
  const [golpe] =
    ponte.palco?.cena.noAr?.filter(
      ({ id, para }) =>
        !recebidos.includes(id) &&
        ponte.palco?.cena.quem.some((um) => um.id === para && um.ficha === ponte.palco?.eu),
    ) ?? [];
  const minhaVez = !!naVez && naVez.ficha === ponte.palco?.eu;
  return (
    <ContextoDoPalco.Provider value={palco}>
      <ContextoDaFicha.Provider value={{ s: aparece, c, up }}>
        <div
          ref={topo}
          className="obl obl-tela"
          data-parte={
            s && !guia ? (parte === 'palco' && !ponte.palco ? 'ficha' : parte) : undefined
          }
          {...aparencia(aparece, papelDe(aparece.papel).cor)}
        >
          <Rolagem avisa={ponte.aoRolar} fechaDados={ponte.fechaDados}>
            <header className="topobar">
              {ponte.voltar}
              <b>{s?.nome || ponte.nome}</b>
              {s && (
                <span className="resumo">
                  Estresse {c.pe}/{c.total} · Coragem {c.coragem} · PA {s.pa.c}/{s.pa.m}
                </span>
              )}
              {s && golpe && (
                <button className="tbtn perigo" onClick={() => setAdiado('visto')}>
                  Receber {golpe.pe} PE
                </button>
              )}
              {s && ponte.ferramentas}
              {s && (
                <button
                  className="tbtn"
                  aria-label="Desfazer"
                  title={tem ? 'Desfazer' : 'Nada para desfazer'}
                  disabled={!tem}
                  onClick={desfaz}
                >
                  ↶
                </button>
              )}
              {ponte.menu}
            </header>
            <div className="head" data-p="ficha">
              <div className="gtitle">Oblívio</div>
              <div className="gsub">ficha de persona</div>
            </div>
            {!s ? (
              <div className="comeco">
                <Cartao t="Nova Persona">
                  <div className="z grid">
                    <button className="escolha" onClick={() => comeca(true)}>
                      <b>✦ Criar com o guia</b>
                      <span>Papel, atributos, conhecimentos e equipamento, um passo por vez.</span>
                    </button>
                    <button className="escolha" onClick={() => comeca(false)}>
                      <b>Folha em branco</b>
                      <span>Para quem já sabe o que quer pôr.</span>
                    </button>
                    <button
                      className="escolha"
                      onClick={async () => {
                        const nova = await pedeFicha(toast);
                        if (nova) poe(nova);
                      }}
                    >
                      <b>Carregar ficha</b>
                      <span>Abre o arquivo .oblivio.json da sua ficha antiga.</span>
                    </button>
                  </div>
                </Cartao>
                <p className="hint">
                  Ficha de fã, sem cobrança. Oblívio RPG é dos seus autores e da sua editora, que
                  não fizeram nem aprovaram esta ficha.
                </p>
              </div>
            ) : guia ? (
              <Criador
                fim={() => {
                  setGuia(false);
                  sobe();
                }}
              />
            ) : (
              <>
                <div data-p="ficha">
                  <Ferramentas
                    s={s}
                    aoGuia={() => {
                      setGuia(true);
                      sobe();
                    }}
                    aoCarregar={(nova) => up('arquivo', () => nova)}
                  />
                </div>
                {ponte.palco && (
                  <div data-p="palco">
                    <PalcoDaPersona palco={ponte.palco} abre={palcos} />
                  </div>
                )}
                <Folha notas={ponte.notas} parte={parte} aoIr={setParte} />
                <div data-p="ficha">
                  <Selo nome={s.nome} />
                </div>
                <nav className="partes" aria-label="Partes da ficha no celular">
                  {PARTES.filter(([chave]) => chave !== 'palco' || ponte.palco).map(
                    ([chave, nome, desenho]) => (
                      <button
                        key={chave}
                        className={[parte === chave && 'on', chave === 'palco' && minhaVez && 'vez']
                          .filter(Boolean)
                          .join(' ')}
                        aria-current={parte === chave}
                        onClick={() => {
                          setParte(chave);
                          if (chave === 'palco') setPalcos(palcos + 1);
                          sobe();
                        }}
                      >
                        <Desenho n={desenho} />
                        {nome}
                      </button>
                    ),
                  )}
                </nav>
              </>
            )}
            {tela}
            {s && golpe && adiado !== golpe.id && (
              <ContextoDoPalco.Provider value={{ ...palco, close: () => setAdiado(golpe.id) }}>
                <div className={adiado ? undefined : 'aposGolpe'}>
                  <RecebeGolpe
                    key={golpe.id}
                    golpe={golpe}
                    feito={() => {
                      setRecebidos((antes) => [...antes, golpe.id]);
                      setAdiado('');
                      ponte.palco?.joga({ t: 'receber', golpe: golpe.id });
                    }}
                  />
                </div>
              </ContextoDoPalco.Provider>
            )}
            {recado}
            <Confirmacao />
          </Rolagem>
        </div>
      </ContextoDaFicha.Provider>
    </ContextoDoPalco.Provider>
  );
}

/** A folha de uma Persona guardada, aberta dentro da mesa. */
function PersonaGuardada({
  ficha,
  aoMudar,
  aoVoltar,
}: {
  ficha: Ficha;
  aoMudar: (nova: Ficha) => void;
  aoVoltar: () => void;
}) {
  const { up, desfaz, tem } = useDesfazer(ficha, aoMudar);
  const [guia, setGuia] = useState(false);
  const c = useMemo(() => contas(ficha), [ficha]);
  const mesa = usePalco();
  /** As janelas da folha abrem aqui dentro, onde a ficha está. */
  const [tela, setTela] = useState<ReactNode>(null);
  return (
    <ContextoDoPalco.Provider value={{ ...mesa, open: setTela, close: () => setTela(null) }}>
      <ContextoDaFicha.Provider value={{ s: ficha, c, up }}>
        <div className="linha barra">
          <button className="tbtn" onClick={aoVoltar}>
            ‹ Voltar à mesa
          </button>
          <b className="cresce nomeNaCena">{ficha.nome || 'Sem nome'}</b>
          <button className="tbtn" aria-label="Desfazer" disabled={!tem} onClick={desfaz}>
            ↶
          </button>
        </div>
        {guia ? (
          <Criador fim={() => setGuia(false)} />
        ) : (
          <>
            <Ferramentas
              s={ficha}
              aoGuia={() => setGuia(true)}
              aoCarregar={(nova) => up('arquivo', () => nova)}
            />
            <Folha />
          </>
        )}
        {tela}
      </ContextoDaFicha.Provider>
    </ContextoDoPalco.Provider>
  );
}

/** A mesa de Quem Narra. */
export function MesaDeOblivio({ ponte }: { ponte: PonteDaMesa }) {
  const { criado: hb, mesa, aoCriar, aoMudarMesa } = ponte;
  const [tela, setTela] = useState<ReactNode>(null);
  const [aberta, setAberta] = useState('');
  const [parte, setParte] = useState<string | undefined>(ponte.inicio);
  const [toast, recado] = useRecado();
  const agora = useRef({ hb, mesa });
  useEffect(() => {
    agora.current = { hb, mesa };
  }, [hb, mesa]);
  const setHb = (muda: (antes: Criado) => Criado) => {
    agora.current = { ...agora.current, hb: muda(agora.current.hb) };
    aoCriar(agora.current.hb);
  };
  const setMesa = (muda: (antes: Mesa) => Mesa) => {
    agora.current = { ...agora.current, mesa: muda(agora.current.mesa) };
    aoMudarMesa(agora.current.mesa);
  };
  const carrega = async () => {
    const arquivo = await escolheArquivo('.json,application/json');
    if (!arquivo) return;
    const lido = leArquivo(await arquivo.text());
    if (!lido) {
      toast('Esse arquivo não é de Oblívio.');
      return;
    }
    const { mesa: outra, fichas } = lido;
    setHb((antes) =>
      juntaCriado(antes, {
        am: lido.criado.am,
        fi: [...lido.criado.fi, ...fichas.map((f) => ({ id: novoId(), f }))],
      }),
    );
    if (
      outra?.ps.length &&
      (!agora.current.mesa.ps.length ||
        (await confirma({
          title: 'Trocar a cena?',
          message: 'O arquivo tem uma cena. A que está aqui sai.',
          confirmLabel: 'Trocar',
        })))
    ) {
      setMesa(() => outra);
    }
    toast('Arquivo carregado');
  };
  const persona = hb.fi.find(({ id }) => id === aberta);
  const tema = temaDe(mesa.tema ?? '');
  return (
    <ContextoDoPalco.Provider
      value={{ open: setTela, close: () => setTela(null), toast, hb, setHb }}
    >
      <div
        ref={medeLargura}
        className={`obl obl-mesa${ponte.inicio === 'ce' ? ' obl-lado' : ''}`}
        {...aparencia(
          persona ? persona.f : { tema: tema.k, acc: '', aj: {} },
          persona ? papelDe(persona.f.papel).cor : tema.cor,
        )}
      >
        <Rolagem avisa={ponte.aoRolar} fechaDados={ponte.fechaDados}>
          {persona ? (
            <PersonaGuardada
              key={persona.id}
              ficha={persona.f}
              aoMudar={(f) =>
                setHb((antes) => ({
                  ...antes,
                  fi: antes.fi.map((cada) => (cada.id === persona.id ? { ...cada, f } : cada)),
                }))
              }
              aoVoltar={() => setAberta('')}
            />
          ) : (
            <MesaDeQuemNarra
              m={mesa}
              set={setMesa}
              fichas={ponte.fichas}
              aoMudarFicha={ponte.aoMudarFicha}
              mostravel={ponte.mostravel}
              ini={parte}
              aoIr={setParte}
              guardadas={ponte.guardadas}
              escolhem={ponte.escolhem}
              abre={(qual) => {
                const id = qual || novoId();
                if (!qual) {
                  setHb((antes) => ({ ...antes, fi: [...antes.fi, { id, f: fichaNova() }] }));
                }
                setAberta(id);
              }}
              acoes={
                <>
                  <button
                    className="tbtn"
                    onClick={() => {
                      salvaArquivo('mesa.oblivio.json', mesaEmTexto(mesa, hb));
                      toast('Arquivo salvo');
                    }}
                  >
                    Salvar mesa
                  </button>
                  <button className="tbtn" onClick={() => void carrega()}>
                    Carregar JSON
                  </button>
                  <button
                    className="tbtn"
                    onClick={() =>
                      setTela(
                        <Janela t="Tema da mesa" w={680}>
                          <Temas
                            tema={tema.k}
                            on={(chave) => {
                              setMesa((antes) => ({ ...antes, tema: chave }));
                              setTela(null);
                            }}
                          />
                        </Janela>,
                      )
                    }
                  >
                    {tema.n} ▾
                  </button>
                </>
              }
            />
          )}
          {tela}
          {recado}
          <Confirmacao />
        </Rolagem>
      </div>
    </ContextoDoPalco.Provider>
  );
}
