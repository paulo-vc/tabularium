/* A folha inteira: a barra, as partes, o menu, o desfazer e a primeira tela. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Aparencia } from './Aparencia';
import { escolheArquivo, nomeDeArquivo, salvaArquivo } from './arquivos';
import { FimDaSessao } from './Barras';
import { Codice, NiveisDoTeste } from './Codice';
import { Combate } from './Combate';
import { Confirmacao } from './Confirmacao';
import { Criador } from './Criador';
import { CartaoDaEpoca, CriadorDeEpoca } from './TelaDeEpocas';
import { EPOCAS } from './epocas';
import { emTexto, juntaCriado, leArquivo, mesaEmTexto } from './guarda';
import { MesaDoMestre } from './Mestre';
import { Historia } from './Historia';
import { EmCasa, Mente } from './TelaDaMente';
import { Pericias } from './TelaDePericias';
import type { PonteDaFicha, PonteDoMestre } from './ponte';
import { Principal } from './Principal';
import { QuadroDaFicha } from './Quadro';
import { acompanhaMaximos, deriva, encheRecursos, fichaNova } from './regras';
import { Rolagem } from './Rolagem';
import { FaixaDeColapso } from './Sanidade';
import { Sigilo } from './Sigilo';
import { aparencia } from './temas';
import type { Criado, Ficha, Mesa } from './tipos';
import { BotaoIcone, Contexto, Figura, Janela, Simbolo, Traco } from './ui';

const ABAS = [
  ['ficha', 'Ficha'],
  ['mente', 'Mente'],
  ['campo', 'Campo'],
  ['caso', 'Quadro'],
  ['historia', 'História'],
  ['codice', 'Códice'],
] as const;
const ABAS_DO_CELULAR = [
  ['ficha', 'Ficha', 'perfil'],
  ['pericias', 'Perícias', 'dado'],
  ['mente', 'Mente', 'mente'],
  ['campo', 'Campo', 'arma'],
  ['caso', 'Quadro', 'quadro'],
  ['historia', 'História', 'caneta'],
] as const;
/** As partes do Códice que o menu abre direto. */
const NO_CODICE: Partial<Record<string, string>> = { criar: 'cri', operacao: 'op' };

/** Quantas mudanças dá para desfazer. */
const DESFAZER = 60;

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
      <div className="toast" role="status">
        {recado}
      </div>
    ),
  ] as const;
}

export function FolhaDaDelta({ ponte }: { ponte: PonteDaFicha }) {
  const { aoMudar, aoCriar } = ponte;
  const [s, setS] = useState(ponte.ficha);
  const [vista, setVista] = useState(ponte.ficha);
  const [enviada, setEnviada] = useState(ponte.ficha);
  // Mudou fora daqui: o mestre, ou a pessoa em outro aparelho.
  if (ponte.ficha !== vista) {
    setVista(ponte.ficha);
    if (ponte.ficha !== enviada) setS(ponte.ficha);
  }
  const hb = useMemo(() => juntaCriado(ponte.criado, ponte.daFicha), [ponte.criado, ponte.daFicha]);
  const agora = useRef({ s, hb });
  useEffect(() => {
    agora.current = { s, hb };
  }, [s, hb]);

  const [aba, setAba] = useState('ficha');
  const [tela, setTela] = useState<ReactNode>(null);
  const [toast, recado] = useRecado();
  const [passos, setPassos] = useState<{ s: Ficha; motivo: string; quando: number }[]>([]);
  const topo = useRef<HTMLDivElement>(null);

  const guarda = useCallback(
    (nova: Ficha, criado: Criado) => {
      agora.current = { s: nova, hb: criado };
      setS(nova);
      setEnviada(nova);
      aoMudar(nova, criado);
    },
    [aoMudar],
  );
  const up = useCallback(
    (motivo: string, muda: (antes: Ficha) => Ficha) => {
      const { s: antes, hb: criado } = agora.current;
      if (!antes) return;
      const mudada = muda(antes);
      if (mudada === antes) return;
      const quando = Date.now();
      setPassos((passos) => {
        const ultimo = passos.at(-1);
        // Letras seguidas no mesmo campo são um passo só.
        if (
          ultimo &&
          motivo.startsWith('campo') &&
          ultimo.motivo === motivo &&
          quando - ultimo.quando < 1500
        ) {
          return [...passos.slice(0, -1), { ...ultimo, quando }];
        }
        return [...passos.slice(1 - DESFAZER), { s: antes, motivo, quando }];
      });
      guarda(acompanhaMaximos(antes, mudada, criado), criado);
    },
    [guarda],
  );
  const setHb = useCallback(
    (muda: (mesa: Criado) => Criado) => {
      const criado = muda(agora.current.hb);
      aoCriar(criado);
      if (agora.current.s) guarda(agora.current.s, criado);
      else agora.current = { ...agora.current, hb: criado };
    },
    [aoCriar, guarda],
  );
  const close = useCallback(() => setTela(null), []);
  const vai = (qual: string) => {
    setAba(qual);
    topo.current?.scrollIntoView();
  };

  const comeca = (epoca: string) => {
    const { hb: criado } = agora.current;
    guarda(encheRecursos({ ...fichaNova(epoca), nome: ponte.nome }, criado), criado);
    setTela(<Criador />);
  };
  const carrega = async () => {
    const arquivo = await escolheArquivo('.json,application/json');
    if (!arquivo) return;
    const lido = leArquivo(await arquivo.text());
    const primeira = lido?.fichas[0];
    if (!lido || !primeira) {
      toast(
        lido ? 'Esse arquivo é da mesa do mestre. Abra-o lá.' : 'Esse arquivo não é desta ficha.',
      );
      return;
    }
    const criado = juntaCriado(agora.current.hb, lido.criado);
    aoCriar(criado);
    const { s: antes } = agora.current;
    if (antes) setPassos((passos) => [...passos, { s: antes, motivo: 'arquivo', quando: 0 }]);
    guarda(primeira.ficha, criado);
    setTela(null);
    toast(
      lido.fichas.length > 1
        ? 'Abri a primeira. Para trazer todas, use Fichas › Importar.'
        : `${primeira.ficha.nome || 'Ficha'} carregada`,
    );
  };
  const contas = useMemo(() => deriva(s ?? fichaNova(), hb), [s, hb]);
  const salva = () => {
    if (!s) return;
    salvaArquivo(`${nomeDeArquivo(s.nome)}.json`, emTexto(s, hb));
    toast('Arquivo salvo');
  };
  const desfaz = () => {
    const ultimo = passos.at(-1);
    if (!ultimo) return;
    setPassos(passos.slice(0, -1));
    guarda(ultimo.s, agora.current.hb);
  };
  const doMenu = (nome: string, faz: () => void, classe = '') => (
    <button className={`b${classe}`} onClick={faz}>
      {nome}
    </button>
  );
  const menu = () =>
    setTela(
      <Janela t="Menu da ficha" w={480}>
        <div className="grid gap-2">
          {doMenu('Aparência', () => setTela(<Aparencia />))}
          {doMenu('Criar profissão, perícia ou época', () => {
            close();
            vai('criar');
          })}
          {doMenu('Códice, regras e bestiário', () => {
            close();
            vai('codice');
          })}
          {doMenu('Operação e época', () => {
            close();
            vai('operacao');
          })}
          {doMenu('Níveis da rolagem', () =>
            setTela(
              <Janela
                t="Níveis do teste"
                w={620}
                foot={
                  <button className="b p" onClick={close}>
                    Pronto
                  </button>
                }
              >
                <NiveisDoTeste />
              </Janela>,
            ),
          )}
          {doMenu('Cena em casa', () => setTela(<EmCasa />))}
          {doMenu('Guia de criação', () => setTela(<Criador />))}
          {doMenu('Salvar esta ficha em JSON', () => {
            close();
            salva();
          })}
          {doMenu('Carregar JSON', () => void carrega())}
          {doMenu('Fim da sessão', () => setTela(<FimDaSessao />))}
        </div>
      </Janela>,
    );

  return (
    <Contexto.Provider
      value={{
        s: s ?? fichaNova(),
        c: contas,
        hb,
        setHb,
        up,
        open: setTela,
        close,
        toast,
        go: vai,
      }}
    >
      <div
        ref={topo}
        className="dtv dtv-tela"
        {...aparencia(s ? contas.op : EPOCAS[0], s?.tm ?? {}, !s)}
      >
        <Rolagem avisa={ponte.aoRolar}>
          {s ? (
            <>
              <header className="bar">
                {ponte.voltar}
                <b className="fd nm">{s.nome || ponte.nome}</b>
                <nav className="tabs" aria-label="Partes da ficha">
                  {ABAS.map(([chave, nome]) => (
                    <button
                      key={chave}
                      className={aba === chave ? 'on' : ''}
                      aria-current={aba === chave}
                      onClick={() => vai(chave)}
                    >
                      {nome}
                    </button>
                  ))}
                </nav>
                <span className="mi">
                  {(['pv', 'von', 'san'] as const).map((qual) => (
                    <i key={qual}>
                      <Simbolo k={qual} s={24} />
                      {s[qual]}
                    </i>
                  ))}
                </span>
                {ponte.ferramentas}
                <button
                  className="ib tin"
                  title="Aparência"
                  aria-label="Aparência"
                  onClick={() => setTela(<Aparencia />)}
                >
                  <Traco n="tinta" />
                </button>
                <BotaoIcone
                  n="volta"
                  t={passos.length ? 'Desfazer' : 'Nada para desfazer'}
                  d={!passos.length}
                  on={desfaz}
                />
                <BotaoIcone n="menu" t="Menu da ficha" on={menu} />
                {ponte.menu}
              </header>
              <main className="pag">
                <FaixaDeColapso />
                {aba === 'pericias' ? (
                  <Pericias />
                ) : aba === 'ficha' ? (
                  <Principal />
                ) : aba === 'mente' ? (
                  <Mente />
                ) : aba === 'campo' ? (
                  <Combate />
                ) : aba === 'historia' ? (
                  <Historia />
                ) : aba === 'caso' ? (
                  <QuadroDaFicha />
                ) : (
                  <Codice key={aba} ini={NO_CODICE[aba] ?? 'reg'} />
                )}
                {aba === 'historia' && ponte.notas && (
                  <section className="pan mt-4">{ponte.notas}</section>
                )}
                <div className="arq">
                  <button className="b" onClick={() => setTela(<FimDaSessao />)}>
                    Fim da sessão
                  </button>
                  <button className="b" onClick={salva}>
                    Salvar JSON
                  </button>
                  <button className="b" onClick={() => void carrega()}>
                    Carregar JSON
                  </button>
                  <button className="b" onClick={() => setTela(<Aparencia />)}>
                    <Traco n="tinta" s={18} />
                    Aparência
                  </button>
                </div>
              </main>
              <nav className="nav" aria-label="Partes da ficha no celular">
                {ABAS_DO_CELULAR.map(([chave, nome, figura]) => (
                  <button
                    key={chave}
                    className={aba === chave ? 'on' : ''}
                    aria-current={aba === chave}
                    onClick={() => vai(chave)}
                  >
                    <Figura n={figura} s={21} />
                    {nome}
                  </button>
                ))}
              </nav>
            </>
          ) : (
            <>
              <header className="bar">
                {ponte.voltar}
                <b className="fd nm">{ponte.nome}</b>
                <span className="flex-1" />
                {ponte.menu}
              </header>
              <main className="casa">
                <header>
                  <span className="ac">
                    <Sigilo s={168} />
                  </span>
                  <h1 className="fd">Delta Verde</h1>
                  <p className="dim">Ficha de agente para a nossa mesa</p>
                </header>
                <section>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <h2 className="fd text-[1.4rem] flex-[1_1_280px]">Onde é a operação?</h2>
                    <button className="b" onClick={() => setTela(<CriadorDeEpoca usa={comeca} />)}>
                      Criar época
                    </button>
                    <button className="b" onClick={() => void carrega()}>
                      Carregar JSON
                    </button>
                  </div>
                  <div className="ams">
                    {[...EPOCAS, ...hb.op].map((epoca) => (
                      <CartaoDaEpoca key={epoca.k} a={epoca} on={() => comeca(epoca.k)} />
                    ))}
                  </div>
                </section>
                <p className="dim text-[.8rem] mt-8 text-center max-w-[70ch] mx-auto">
                  Feita por fã, para uso na própria mesa. Sem ligação com a editora do jogo. O aviso
                  completo está no Códice, em Licença.
                </p>
              </main>
            </>
          )}
          {tela}
          {recado}
          <Confirmacao />
        </Rolagem>
      </div>
    </Contexto.Provider>
  );
}

const SEM_FICHA = fichaNova();
const nada = () => undefined;

/** A mesa do mestre: o bestiário e o criador, a cena por DES, o quadro e o Códice. */
export function MestreDaDelta({ ponte }: { ponte: PonteDoMestre }) {
  const { criado: hb, mesa, aoCriar, aoMudarMesa } = ponte;
  const [tela, setTela] = useState<ReactNode>(null);
  const [toast, recado] = useRecado();
  const contas = useMemo(() => deriva(SEM_FICHA, hb), [hb]);
  const agora = useRef({ hb, mesa });
  useEffect(() => {
    agora.current = { hb, mesa };
  }, [hb, mesa]);
  const setHb = (muda: (mesa: Criado) => Criado) => {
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
      toast('Esse arquivo não é desta ficha.');
      return;
    }
    setHb((mesa) => juntaCriado(mesa, lido.criado));
    const { guardiao } = lido;
    if (guardiao) setMesa(() => guardiao);
    toast(
      guardiao ? 'Mesa carregada' : 'Criações carregadas. As fichas entram em Fichas › Importar.',
    );
  };
  return (
    <Contexto.Provider
      value={{
        s: SEM_FICHA,
        c: contas,
        hb,
        setHb,
        up: nada,
        open: setTela,
        close: () => setTela(null),
        toast,
        go: nada,
      }}
    >
      <div
        className={`dtv dtv-mesa${ponte.inicio === 'ce' ? ' dtv-lado' : ''}`}
        {...aparencia(EPOCAS[0], {}, false)}
      >
        <Rolagem avisa={ponte.aoRolar}>
          <MesaDoMestre
            m={mesa}
            set={setMesa}
            fichas={ponte.fichas}
            aoMudarFicha={ponte.aoMudarFicha}
            mostravel={ponte.mostravel}
            ini={ponte.inicio}
            acoes={
              <>
                <button
                  className="b"
                  onClick={() => {
                    salvaArquivo('mesa-do-mestre.json', mesaEmTexto(mesa, hb));
                    toast('Arquivo salvo');
                  }}
                >
                  Salvar mesa em JSON
                </button>
                <button className="b" onClick={() => void carrega()}>
                  Carregar JSON
                </button>
              </>
            }
          />
          {tela}
          {recado}
          <Confirmacao />
        </Rolagem>
      </div>
    </Contexto.Provider>
  );
}
