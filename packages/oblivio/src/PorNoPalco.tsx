/* Pôr alguém no palco com um toque: quem joga, uma Persona guardada ou uma Ameaça. */
import { Fragment, useState, type CSSProperties } from 'react';
import { CriadorDeAmeaca, Retrato } from './Bestiario';
import { AMEACAS, COR_DO_GRAU, GRAUS } from './ameacas';
import { poeAmeaca, poePersona, type Onde } from './cena';
import { geraAmeaca } from './gerador';
import { GeradorDeAmeaca } from './Geradores';
import { arteDe } from './imagens';
import { papelDe } from './regras';
import type { MudaMesa } from './Mestre';
import type { Ameaca, DaMesa, Guardada } from './tipos';
import { acha, Janela, usePalco } from './ui';

export type Quais = 'gente' | 'ameacas';

export function PorNoPalco({
  fichas,
  guardadas,
  naCena,
  set,
  onde,
  ini,
}: {
  /** Quem joga agora. */
  fichas: DaMesa[];
  /** As fichas do app neste aparelho. A cena usa uma cópia. */
  guardadas: readonly DaMesa[];
  /** As fichas que já estão na cena. */
  naCena: readonly (string | undefined)[];
  set: MudaMesa;
  /** O lugar escolhido. Sem ele, vai para o primeiro livre, e a janela fica aberta. */
  onde?: Onde | undefined;
  ini: Quais;
}) {
  const { hb, setHb, open, close, toast } = usePalco();
  const [parte, setParte] = useState(ini);
  const [busca, setBusca] = useState('');
  const [nivel, setNivel] = useState(0);
  const [postas, setPostas] = useState(naCena);
  const fim = (nome: string) => {
    toast(`${nome} no palco`);
    if (onde) close();
  };
  const ameaca = (b: Ameaca) => {
    set((antes) => poeAmeaca(antes, b, onde));
    fim(b.n);
  };
  /** As que ainda não têm cópia nem dona na mesa. */
  const doApp = guardadas.filter(({ id }) => ![...fichas, ...hb.fi].some((uma) => uma.id === id));
  const persona = ({ id, f }: Guardada) => {
    // A cópia tem o mesmo id: se a dona entrar na sessão, o lugar passa a ser dela.
    if (doApp.some((uma) => uma.id === id)) {
      setHb((antes) => ({ ...antes, fi: [...antes.fi, { id, f }] }));
    }
    set((antes) => poePersona(antes, id, f, onde));
    setPostas([...postas, id]);
    fim(f.nome || 'Sem nome');
  };
  const faltam = fichas.filter(({ id }) => !postas.includes(id));
  const serve = (b: Ameaca) => (!nivel || b.g === nivel) && acha(busca, b.n, b.tp);
  const grupos = [
    ['As que você criou', hb.am],
    ['Prontas', AMEACAS],
  ] as const;
  const gente = (titulo: string, quais: readonly Guardada[], vazio: string) => {
    const aqui = quais.filter(({ f }) => acha(busca, f.nome, papelDe(f.papel).n));
    return (
      <>
        <div className="sub">{titulo}</div>
        {!quais.length && <p className="texto fraco">{vazio}</p>}
        <div className="ameacas">
          {aqui.map((quem) => {
            const papel = papelDe(quem.f.papel);
            const presente = postas.includes(quem.id);
            return (
              <button
                key={quem.id}
                className="ameaca"
                style={{ '--gc': papel.cor } as CSSProperties}
                disabled={presente}
                onClick={() => persona(quem)}
              >
                <span className="foto">
                  <img src={quem.f.portrait || arteDe(papel.k)} alt="" />
                </span>
                <span className="diz">
                  <b>{quem.f.nome || 'Sem nome'}</b>
                  <small className="grau">{presente ? 'Já está no palco' : papel.n}</small>
                </span>
              </button>
            );
          })}
        </div>
      </>
    );
  };
  return (
    <Janela
      t={onde ? `Pôr no lugar ${onde.lugar}` : 'Pôr no palco'}
      w={820}
      pe={
        <button className="tbtn forte" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="linha barra">
        {(
          [
            ['gente', 'Personagens'],
            ['ameacas', 'Monstros'],
          ] as const
        ).map(([chave, nome]) => (
          <button
            key={chave}
            className={`tbtn${parte === chave ? ' on' : ''}`}
            aria-pressed={parte === chave}
            onClick={() => setParte(chave)}
          >
            {nome}
          </button>
        ))}
        <input
          type="search"
          className="cresce"
          placeholder="Buscar"
          aria-label="Buscar quem pôr"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
      </div>
      {parte === 'gente' ? (
        <>
          {!onde && faltam.length > 1 && (
            <button
              className="tbtn forte"
              onClick={() => {
                set((antes) => faltam.reduce((mesa, { id, f }) => poePersona(mesa, id, f), antes));
                toast('Todo mundo no palco');
                close();
              }}
            >
              Pôr todos os jogadores
            </button>
          )}
          {gente('Quem joga', fichas, 'Ninguém na mesa agora. Quem entrar na sessão aparece aqui.')}
          {doApp.length > 0 && (
            <>
              {gente('Fichas deste aparelho', doApp, '')}
              <p className="texto fraco">
                Entra uma cópia da ficha: o que acontece na cena não muda a original.
              </p>
            </>
          )}
          {gente('Personas guardadas', hb.fi, 'Nenhuma. Crie na aba Personas.')}
        </>
      ) : (
        <>
          <div className="linha" role="group" aria-label="Nível">
            {[0, ...GRAUS].map((g) => (
              <button
                key={g}
                className={`espb largo${nivel === g ? ' on' : ''}`}
                aria-pressed={nivel === g}
                style={g ? { color: COR_DO_GRAU[g - 1] } : undefined}
                onClick={() => setNivel(g)}
              >
                {g ? `Nível ${g}` : 'Todos'}
              </button>
            ))}
            <button
              className="espb largo forte"
              onClick={() => ameaca(geraAmeaca(nivel ? { g: nivel } : {}))}
            >
              Sortear um novo
            </button>
          </div>
          <div className="linha">
            <button className="tbtn forte" onClick={() => open(<CriadorDeAmeaca cena={ameaca} />)}>
              Criar monstro
            </button>
            <button className="tbtn" onClick={() => open(<GeradorDeAmeaca cena={ameaca} />)}>
              Gerar monstro
            </button>
          </div>
          {grupos.map(([titulo, quais]) => (
            <Fragment key={titulo}>
              <div className="sub">{titulo}</div>
              {!quais.length && (
                <p className="texto fraco">Nenhuma ainda. O que você criar fica guardado aqui.</p>
              )}
              <div className="ameacas">
                {quais.filter(serve).map((b) => (
                  <button
                    key={b.id}
                    className="ameaca"
                    style={{ '--gc': COR_DO_GRAU[b.g - 1] } as CSSProperties}
                    onClick={() => ameaca(b)}
                  >
                    <span className="foto">
                      <Retrato b={b} s={52} />
                    </span>
                    <span className="diz">
                      <b>{b.n}</b>
                      <small className="grau">
                        Nível {b.g} · {b.tp}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </Fragment>
          ))}
        </>
      )}
    </Janela>
  );
}
