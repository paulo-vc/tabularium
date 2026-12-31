/* O que muda a ficha num toque: o turno, sofrer, curar e usar as Habilidades. */
import { useState } from 'react';
import {
  comCoragem,
  comecaOutra,
  comMazelas,
  cura,
  curaDaVolta,
  curaDoDescanso,
  curaIgual,
  custoEmPa,
  DESCANSOS,
  destinosDe,
  escudoEmGuarda,
  espalha,
  estaFora,
  feridasDe,
  foraDeAcao,
  paga,
  peDoTurno,
  peQueChega,
  proximoTurno,
  quantoCura,
  salvaguarda,
  semMazela,
  sofre,
  sofreEm,
  volta,
} from './automacao';
import { achaItem, comGambiarra, gastaUso, modsDaGambiarra } from './itens';
import { comPe, deCarne, metade, perdeu, REGIOES, torsoCheio, type Partilha } from './regras';
import { useRolagem } from './Rolagem';
import { MAZELAS } from './textos';
import type { Destino, Ficha, GolpeNoAr, Parte } from './tipos';
import { Conta, Desenho, Janela, Numero, useFicha, usePalco } from './ui';
import { comUsos, PERIODOS, usosDe } from './usos';

/** Faz algo que custa PA. Fora de tensão é de graça; sem PA, avisa e não faz. */
export function useAcao() {
  const { s, up } = useFicha();
  const { toast } = usePalco();
  return (motivo: string, pa: number, muda: (antes: Ficha) => Ficha, recado?: string) => {
    if (!paga(s, pa)) {
      toast(`Precisa de ${custoEmPa(s, pa)} PA. Você tem ${s.pa.c}.`);
      return false;
    }
    up(motivo, (antes) => {
      const pagou = paga(antes, pa);
      return pagou ? muda(pagou) : antes;
    });
    const gastou = s.tensao && pa ? ` (${custoEmPa(s, pa)} PA)` : '';
    if (recado) toast(recado + gastou);
    return true;
  };
}

/** Reparte PE pelas regiões: para curar, ou para sofrer. */
export function Reparte({
  t,
  pe,
  modo,
  texto,
  naProtese,
  aplica,
}: {
  t: string;
  pe: number;
  modo: 'cura' | 'dano';
  texto?: string;
  /** Também cura prótese. */
  naProtese?: boolean;
  aplica: (vai: Partilha) => void;
}) {
  const { s } = useFicha();
  const { close } = usePalco();
  const curando = modo === 'cura';
  const [partilha, setPartilha] = useState(() =>
    curando ? curaIgual(s, pe, naProtese) : espalha(s, pe),
  );
  const resta = pe - Object.values(partilha).reduce((soma, valor) => soma + valor, 0);
  const quais = REGIOES.filter(([k]) => !perdeu(s, k) && (!curando || naProtese || deCarne(s, k)));
  return (
    <Janela
      t={t}
      pe={
        <>
          <button className="tbtn" onClick={close}>
            Cancelar
          </button>
          <button
            className="tbtn forte"
            onClick={() => {
              close();
              aplica(partilha);
            }}
          >
            {curando ? 'Curar' : 'Sofrer'} {pe - resta} PE
          </button>
        </>
      }
    >
      <p className="texto">
        {texto && `${texto} `}
        {resta > 0
          ? curando
            ? `Sobram ${resta} PE de cura.`
            : `Faltam ${resta} PE.`
          : 'Já dividido. Mude se quiser.'}
      </p>
      <div className="grid">
        {quais.map(([k, nome]) => {
          const { c, m } = s.estresse[k];
          const vai = partilha[k] ?? 0;
          return (
            <div key={k} className="attr">
              <Desenho n={`it_${k}`} className="aicon" />
              <span className="nm">{nome}</span>
              <span className="fraco">
                {c}/{m} → {curando ? c - vai : c + vai}/{m}
              </span>
              <Conta
                l={nome}
                v={vai}
                max={Math.min(vai + resta, curando ? c : m - c)}
                on={(valor) => setPartilha({ ...partilha, [k]: valor })}
              />
            </div>
          );
        })}
      </div>
    </Janela>
  );
}

/** Cura em si, repartindo, ou só gasta quando é em outra pessoa. */
export function useCura() {
  const { s } = useFicha();
  const { open } = usePalco();
  const acao = useAcao();
  return ({
    t,
    pe,
    pa,
    gasta,
    alimento,
    naProtese,
    soEmMim,
  }: {
    t: string;
    pe: number;
    pa: number;
    /** O que a ficha gasta: o uso, o item. */
    gasta: (antes: Ficha) => Ficha;
    alimento?: boolean;
    naProtese?: boolean;
    soEmMim?: boolean;
  }) => {
    const emMim = quantoCura(s, pe, alimento);
    const reparte = (
      <Reparte
        t={t}
        pe={emMim}
        modo="cura"
        {...(naProtese ? { naProtese } : {})}
        {...(emMim < pe ? { texto: 'A Fome corta a cura pela metade.' } : {})}
        aplica={(vai) =>
          acao('cura', pa, (antes) => {
            const curada = cura(gasta(antes), vai);
            return alimento ? semMazela(curada, 'fome') : curada;
          })
        }
      />
    );
    open(
      soEmMim ? (
        reparte
      ) : (
        <Janela t={t}>
          <p className="texto">Recupera {pe} PE. Em quem?</p>
          <div className="linha">
            <button className="tbtn forte" onClick={() => open(reparte)}>
              Em mim
            </button>
            <EmOutra
              pe={pe}
              aplica={() =>
                acao(
                  'cura',
                  pa,
                  (antes) => {
                    const depois = gasta(antes);
                    return { ...depois, curado: (depois.curado ?? 0) + pe };
                  },
                  `Diga à mesa: recupera ${pe} PE`,
                )
              }
            />
          </div>
        </Janela>
      ),
    );
  };
}
function EmOutra({ pe, aplica }: { pe: number; aplica: () => void }) {
  const { close } = usePalco();
  return (
    <button
      className="tbtn"
      title={`A outra Persona marca ${pe} PE a menos na ficha dela`}
      onClick={() => {
        aplica();
        close();
      }}
    >
      Em outra Persona
    </button>
  );
}

/** As opções de onde o PE cai: o corpo e o equipamento. */
export function OpcoesDeDestino({ s }: { s: Ficha }) {
  const { corpo, itens } = destinosDe(s);
  return (
    <>
      <optgroup label="Corpo">
        {corpo.map(({ k, curto, c, m }) => (
          <option key={k} value={k}>
            {curto} {c}/{m}
          </option>
        ))}
      </optgroup>
      {itens.length > 0 && (
        <optgroup label="Equipamento">
          {itens.map(({ k, nome, c, m }) => (
            <option key={k} value={k}>
              {nome} {c}/{m}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );
}

/** A escolha de onde o PE cai, e para onde vai o que não couber. */
function useOnde(vem: number) {
  const { s, up } = useFicha();
  const { toast } = usePalco();
  const { corpo, itens } = destinosDe(s);
  const guarda = escudoEmGuarda(s);
  const [onde, setOnde] = useState<Destino>(guarda >= 0 ? `item:${guarda}` : 'torso');
  const chega = peQueChega(s, vem);
  const qual = [...corpo, ...itens].find(({ k }) => k === onde);
  const passa = qual ? Math.max(0, qual.c + chega - qual.m) : 0;
  const cabeEm = corpo.filter(({ k, c, m }) => k !== onde && c < m);
  const [outra, setOutra] = useState<Parte | ''>('');
  const resto = (cabeEm.find(({ k }) => k === outra) ??
    [...cabeEm].sort((a, b) => b.m - b.c - (a.m - a.c))[0]) as { k: Parte } | undefined;
  return {
    chega,
    pode: !!chega && !!qual,
    sorteia: () => {
      const vivas = corpo.filter(({ c, m }) => c < m);
      const sorteada = vivas[Math.floor(Math.random() * vivas.length)];
      if (sorteada) setOnde(sorteada.k);
    },
    aplica: (mazelas: readonly string[] = []) => {
      up('dano', (antes) => comMazelas(sofre(antes, onde, vem, resto?.k), mazelas));
      toast(passa ? `${chega} PE, ${passa} em outra parte` : `${qual?.nome}: ${chega} PE`);
    },
    quadro: (
      <>
        {[
          { l: 'Corpo', quais: corpo },
          { l: 'Equipamento carregado', quais: itens },
        ].map(
          ({ l, quais }) =>
            quais.length > 0 && (
              <div key={l} role="group" aria-label={l}>
                <div className="sub">{l}</div>
                <div className="alvos">
                  {quais.map(({ k, nome, c, m }) => (
                    <button
                      key={k}
                      className={`alvo${onde === k ? ' on' : ''}`}
                      aria-pressed={onde === k}
                      onClick={() => setOnde(k)}
                    >
                      <b>{nome}</b>
                      <span>
                        {c}/{m}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ),
        )}
        {s.maz.carnefraca && <p className="texto warn">Carne Fraca: o dano dobra, e ela acaba.</p>}
        {passa > 0 && (
          <label className="linha">
            <span className="warn">Não cabe tudo ali. Os outros {passa} PE vão para</span>
            <select
              className="curto"
              aria-label="Para onde vai o que sobra"
              value={resto?.k ?? ''}
              onChange={(evento) => setOutra(evento.target.value as Parte)}
            >
              {!resto && <option value="">nenhuma: tudo cheio</option>}
              {cabeEm.map(({ k, curto, c, m }) => (
                <option key={k} value={k}>
                  {curto} {c}/{m}
                </option>
              ))}
            </select>
          </label>
        )}
      </>
    ),
  };
}

/** Sofre dano: quanto, e em que parte do corpo ou equipamento. */
export function SofreDano() {
  const { s } = useFicha();
  const { close } = usePalco();
  const [pe, setPe] = useState(1);
  const segura = salvaguarda(s);
  const [ataque, setAtaque] = useState(true);
  const { chega, pode, sorteia, aplica, quadro } = useOnde(ataque ? Math.max(0, pe - segura) : pe);
  return (
    <Janela
      t="Sofrer dano"
      pe={
        <>
          <button className="tbtn" onClick={close}>
            Cancelar
          </button>
          <button
            className="tbtn forte"
            disabled={!pode}
            onClick={() => {
              aplica();
              close();
            }}
          >
            Sofrer {chega} PE
          </button>
        </>
      }
    >
      <div className="linha">
        <Conta l="Quanto PE" v={pe} on={setPe} max={99}>
          <Numero className="curtinho" aria-label="Quanto PE" v={pe} on={setPe} />
        </Conta>
        <button className="espb largo" onClick={sorteia}>
          Sortear a região
        </button>
      </div>
      {quadro}
      {segura > 0 && (
        <button
          className={`espb largo${ataque ? ' on' : ''}`}
          aria-pressed={ataque}
          onClick={() => setAtaque(!ataque)}
        >
          É um ataque: a Companhia segura {segura}
        </button>
      )}
    </Janela>
  );
}

/** Um golpe acertou no palco: quem joga escolhe a região, ou o equipamento, que recebe. */
export function RecebeGolpe({ golpe, feito }: { golpe: GolpeNoAr; feito: () => void }) {
  const { close } = usePalco();
  const { s } = useFicha();
  const { chega, pode, sorteia, aplica, quadro } = useOnde(golpe.pe);
  const nomes = MAZELAS.filter(({ k }) => golpe.maz.includes(k)).map(({ n }) => n);
  return (
    <Janela
      t="Você foi atingido"
      pe={
        <>
          <button className="tbtn" onClick={close}>
            Ver a ficha antes
          </button>
          <button
            className="tbtn forte"
            disabled={!pode}
            onClick={() => {
              aplica(golpe.maz);
              feito();
            }}
          >
            Receber {chega} PE
          </button>
        </>
      }
    >
      <p className="texto">
        <b>{golpe.de}</b> usou <b>{golpe.g}</b> em você: {golpe.pe} PE
        {nomes.length > 0 && ` e ${nomes.join(', ')}`}. Onde você recebe?
      </p>
      <div className="linha">
        <button className="espb largo" onClick={sorteia}>
          Sortear a região
        </button>
        {escudoEmGuarda(s) >= 0 && (
          <span className="fraco">O escudo em Prontidão já está escolhido.</span>
        )}
      </div>
      {quadro}
    </Janela>
  );
}

/** Sofrer, curar com Coragem, cair e voltar. */
export function BotoesDoCorpo() {
  const { s, c, up } = useFicha();
  const { open, toast } = usePalco();
  const curar = useCura();
  const cheio = torsoCheio(s) || (c.pe >= c.total && c.total > 0);
  const caiu = estaFora(s);
  return (
    <div className="z linha botoesDoCorpo">
      <button className="tbtn forte" onClick={() => open(<SofreDano />)}>
        Sofrer dano
      </button>
      <button
        className="tbtn"
        disabled={!c.coragem || !c.pe}
        title={`Gasta 1 Coragem e recupera ${c.folego} PE`}
        onClick={() =>
          curar({
            t: 'Recuperar com Coragem',
            pe: c.folego,
            pa: 0,
            gasta: (antes) => comCoragem(antes, -1),
            soEmMim: true,
          })
        }
      >
        1 Coragem: curar {c.folego}
      </button>
      {cheio && !caiu && s.foa < 3 && (
        <button
          className="tbtn"
          onClick={() => {
            up('foa', foraDeAcao);
            toast('Fora de Ação: No Chão e Sem Reação. Role um Fardo.');
          }}
        >
          Cair Fora de Ação
        </button>
      )}
      {caiu && s.foa < 3 && (
        <button
          className="tbtn"
          onClick={() =>
            open(
              <Reparte
                t="Voltar a si"
                pe={curaDaVolta(s)}
                modo="cura"
                texto={`Recupera ${curaDaVolta(s)} PE. Continua No Chão até se mover.`}
                aplica={(vai) => up('foa', (antes) => volta(antes, vai))}
              />,
            )
          }
        >
          Voltar a si
        </button>
      )}
    </div>
  );
}

/** Combate ligado ou não, o próximo turno, e o que recomeça. */
export function Turno() {
  const { s, up } = useFicha();
  const { open, toast } = usePalco();
  const pe = peDoTurno(s);
  const passa = () => {
    const avisa = () => toast('Turno novo');
    if (!pe) {
      up('turno', proximoTurno);
      avisa();
      return;
    }
    const porque = [
      feridasDe(s) > 0 && `Ferida ${feridasDe(s) * 3}`,
      s.maz.pegandofogo && 'Pegando Fogo 2',
    ].filter(Boolean);
    open(
      <Reparte
        t="Fim do turno"
        pe={pe}
        modo="dano"
        texto={`${porque.join(' + ')}.`}
        aplica={(vai) => {
          up('turno', (antes) => proximoTurno(sofreEm(antes, vai)));
          avisa();
        }}
      />,
    );
  };
  return (
    <div className="z usos turno" role="group" aria-label="Turno e descanso">
      <button
        className={`espb largo${s.tensao ? ' on' : ''}`}
        aria-pressed={!!s.tensao}
        title="Em Combate ou Tensão, cada ação gasta PA"
        onClick={() => up('tensao', (antes) => ({ ...antes, tensao: !antes.tensao }))}
      >
        {s.tensao ? 'Em combate' : 'Fora de combate'}
      </button>
      {s.tensao && (
        <button className="espb largo forte" onClick={passa}>
          Próximo turno{pe ? ` (${pe} PE)` : ''}
        </button>
      )}
      {PERIODOS.map((periodo) => (
        <button
          key={periodo}
          className="espb largo"
          title={`Devolve os usos por ${periodo}`}
          onClick={() => {
            if (periodo === 'Descanso') {
              open(<Descansar />);
              return;
            }
            up('usos', (antes) => comecaOutra(antes, periodo));
            toast(`Usos por ${periodo} de volta`);
          }}
        >
          {periodo === 'Descanso' ? 'Descansar' : `Nova ${periodo}`}
        </button>
      ))}
    </div>
  );
}

/** A Cena de Descanso: a qualidade diz quanto cura. */
function Descansar() {
  const { s, up } = useFicha();
  const { open, close, toast } = usePalco();
  const fogueira = achaItem(s, 'Fogueira');
  const [usa, setUsa] = useState(false);
  const descansa = (vai: Partilha) =>
    up('descanso', (antes) => {
      const onde = usa ? achaItem(antes, 'Fogueira') : -1;
      return comecaOutra(cura(onde < 0 ? antes : gastaUso(antes, onde), vai), 'Descanso');
    });
  return (
    <Janela t="Descansar">
      <p className="texto">
        Cura o Estresse, tira a Lentidão e devolve os usos. Como foi o descanso?
        {s.maz.fome && ' A Fome corta a cura pela metade.'}
      </p>
      <div className="alvos">
        {DESCANSOS.map(([nome, soma, x]) => {
          const pe = curaDoDescanso(s, soma);
          return (
            <button
              key={nome}
              className="alvo"
              onClick={() =>
                open(
                  <Reparte
                    t={`Descanso ${nome}`}
                    pe={pe}
                    modo="cura"
                    aplica={(vai) => {
                      descansa(vai);
                      toast('Descansou: usos de volta');
                    }}
                  />,
                )
              }
            >
              <b>
                {nome}: {pe} PE
              </b>
              <span>{x}</span>
            </button>
          );
        })}
      </div>
      <div className="linha">
        {fogueira >= 0 && (
          <button
            className={`espb largo${usa ? ' on' : ''}`}
            aria-pressed={usa}
            onClick={() => setUsa(!usa)}
          >
            Gastar a Fogueira
          </button>
        )}
        <button
          className="espb largo"
          onClick={() => {
            descansa({});
            toast('Usos por Descanso de volta');
            close();
          }}
        >
          Só devolver os usos
        </button>
      </div>
      <p className="fraco miudo">
        No escuro ou num Buraco, só com Fogueira. Prótese e Amparo não curam com descanso.
      </p>
    </Janela>
  );
}

/** Escolhe em que equipamento, e qual modificação, até o fim da Cena. */
function Gambiarra({ aplica }: { aplica: (i: number, nome: string) => void }) {
  const { s } = useFicha();
  const { close } = usePalco();
  const quais = s.inv.flatMap((item, i) => modsDaGambiarra(item).map((mod) => ({ item, i, mod })));
  return (
    <Janela t="Gambiarra">
      <p className="texto">
        {quais.length
          ? 'Vale até o fim da Cena. Depois ela solta, e o equipamento sofre 2 PE.'
          : 'Nada carregado aceita uma modificação de custo até 2.'}
      </p>
      <div className="alvos">
        {quais.map(({ item, i, mod }) => (
          <button
            key={`${i}${mod.n}`}
            className="alvo"
            title={mod.ef}
            onClick={() => {
              aplica(i, mod.n);
              close();
            }}
          >
            <b>{mod.n}</b>
            <span>em {item.n || 'item'}</span>
          </button>
        ))}
        <button
          className="alvo"
          onClick={() => {
            aplica(-1, '');
            close();
          }}
        >
          <b>Em outra Persona</b>
          <span>só gasta o uso</span>
        </button>
      </div>
    </Janela>
  );
}

/** Escolhe a Mazela que sai. */
export function TiraMazela({ t, pa }: { t: string; pa: number }) {
  const { s } = useFicha();
  const { close } = usePalco();
  const acao = useAcao();
  const tem = MAZELAS.filter(({ k }) => s.maz[k] && k !== 'noescuro');
  return (
    <Janela t={t}>
      <p className="texto">
        {tem.length ? 'Qual Mazela sai?' : 'Você não tem Mazela que isso tire.'}
      </p>
      <div className="linha">
        {tem.map(({ k, n }) => (
          <button
            key={k}
            className="tbtn"
            onClick={() => {
              acao('mazela', pa, (antes) => semMazela(antes, k), `${n} saiu`);
              close();
            }}
          >
            {n}
          </button>
        ))}
        <button
          className="tbtn"
          onClick={() => {
            acao('mazela', pa, (antes) => antes, 'Diga à mesa qual Mazela saiu');
            close();
          }}
        >
          De outra Persona
        </button>
      </div>
    </Janela>
  );
}

/** Os PA das que só dizem o custo no texto. */
const PA_DO_TEXTO: Record<string, number> = {
  'Abrir Feridas': 2,
  'Dar uma Mãozinha': 1,
  'Repertório de Conhecimento': 1,
  'Recuperar os Ânimos': 1,
};
/** Acontecem sozinhas na hora de rolar. */
const SOZINHAS = ['Voracidade'];

/** Usa a Habilidade: gasta PA e o uso, e faz o que dá para fazer na ficha. */
export function UsarHabilidade({ n, comNome }: { n: string; comNome?: boolean }) {
  const { s, c, up } = useFicha();
  const { open } = usePalco();
  const { solta } = useRolagem();
  const acao = useAcao();
  const curar = useCura();
  const nome = n.replace(/\s*\(.*$/, '');
  const pa = Number(/\((\d)PA\)/.exec(n)?.[1] ?? PA_DO_TEXTO[nome] ?? 0);
  const uso = usosDe(s, c, n);
  if ((!pa && !uso) || SOZINHAS.includes(nome)) return null;
  const gasta = (antes: Ficha): Ficha =>
    uso ? comUsos(antes, uso.chave, (antes.usos?.[uso.chave] ?? 0) + 1) : antes;
  const soGasta = () => acao('usos', pa, gasta, nome);
  const curado = s.curado ?? 0;
  const faz: Record<string, () => unknown> = {
    'Ajudar os Necessitados': () =>
      curar({ t: nome, pe: metade(s.mente), pa, gasta, naProtese: true }),
    'Última Esperança': () => curar({ t: nome, pe: s.mente, pa, gasta, soEmMim: true }),
    Devoção: () => soGasta() && solta('Devoção, soma ao teste', '1d4'),
    Gambiarra: () =>
      open(
        <Gambiarra
          aplica={(i, qual) =>
            acao(
              'usos',
              pa,
              (antes) => (i < 0 ? gasta(antes) : comGambiarra(gasta(antes), i, qual)),
              i < 0 ? nome : `${qual} até o fim da Cena`,
            )
          }
        />,
      ),
    Bálsamo: () => open(<TiraMazela t={nome} pa={pa} />),
    'Lamber Feridas': () =>
      acao(
        'usos',
        pa,
        (antes) => comPe(gasta(antes), 'companhia', -quantoCura(antes, metade(antes.determinacao))),
        `Companhia: −${metade(s.determinacao)} PE`,
      ),
    'Abrir Feridas': () => soGasta() && solta('Dano a mais, Abrir Feridas', String(curado)),
    'Dar uma Mãozinha': () => {
      open(
        <Reparte
          t={nome}
          pe={2}
          modo="dano"
          texto="Sofra 2 PE para ajudar."
          aplica={(vai) =>
            acao('usos', pa, (antes) => sofreEm(gasta(antes), vai)) &&
            solta('Mãozinha: com 5 ou 6 vira sucesso', '1d6')
          }
        />,
      );
    },
    'Repertório de Conhecimento': () =>
      acao('usos', pa, gasta, `+${metade(s.mente)} num dado já rolado`),
  };
  const acabou = !!uso && uso.gastos >= uso.total;
  return (
    <div className="usos">
      <button
        className="espb largo forte"
        disabled={acabou || (nome === 'Abrir Feridas' && !curado)}
        aria-label={`Usar: ${nome}`}
        onClick={() => (faz[nome] ?? soGasta)()}
      >
        {comNome ? nome : 'Usar'}
        {pa ? ` (${custoEmPa(s, pa)} PA)` : ''}
      </button>
      {nome === 'Abrir Feridas' && (
        <span className="fraco">
          Curou {curado} PE de outros nesta Cena
          {curado > 0 && (
            <>
              {' '}
              <button
                className="espb largo"
                onClick={() => up('usos', ({ curado: _, ...antes }) => antes)}
              >
                Zerar
              </button>
            </>
          )}
        </span>
      )}
    </div>
  );
}
