/* A mesa de Quem Narra: as Ameaças, as Personas guardadas e a cena. */
import { useState, type ReactNode } from 'react';
import { escolheArquivo, nomeDeArquivo, salvaArquivo } from './arquivos';
import { Bestiario } from './Bestiario';
import { Cena } from './MesaDaCena';
import { poeAmeaca, poePersona } from './cena';
import { confirma } from './Confirmacao';
import { Escudo } from './Escudo';
import { MissaoConcluida } from './Evoluir';
import { GeradorDeAmeaca, GeradorDePersona } from './Geradores';
import { emTexto, leArquivo } from './guarda';
import { contas, novoId } from './regras';
import type { Ameaca, DaMesa, Ficha, Mesa } from './tipos';
import { Desenho, usePalco } from './ui';

export type MudaMesa = (muda: (antes: Mesa) => Mesa) => void;
export type MudaFicha = (id: string, ficha: Ficha) => void;

export function MesaDeQuemNarra({
  m,
  set,
  fichas,
  aoMudarFicha,
  abre,
  mostravel,
  acoes,
  ini = 'am',
  aoIr,
  guardadas = [],
  escolhem = [],
}: {
  m: Mesa;
  set: MudaMesa;
  /** Quem joga agora. */
  fichas: DaMesa[];
  aoMudarFicha: MudaFicha;
  /** Abre a folha de uma Persona guardada. */
  abre: (id: string) => void;
  mostravel?: boolean | undefined;
  acoes?: ReactNode;
  ini?: string | undefined;
  /** Mudou de aba. */
  aoIr?: ((aba: string) => void) | undefined;
  /** As fichas do app, que entram na cena como cópia. */
  guardadas?: DaMesa[] | undefined;
  /** De quem escolhe, na própria ficha, onde recebe os golpes. */
  escolhem?: readonly string[] | undefined;
}) {
  const { hb, open } = usePalco();
  const [aba, mudaAba] = useState(ini);
  const setAba = (qual: string) => {
    mudaAba(qual);
    aoIr?.(qual);
  };
  const poe = (b: Ameaca) => set((antes) => poeAmeaca(antes, b));
  const poeFicha = (id: string, f: Ficha) => set((antes) => poePersona(antes, id, f));
  return (
    <>
      <div className="mesatopo">
        <div className="gtitle">Quem Narra</div>
        <div className="linha">{acoes}</div>
      </div>
      <nav className="tabs" aria-label="Partes">
        {[
          ['am', 'Ameaças'],
          ['fi', `Personas${hb.fi.length ? ` (${hb.fi.length})` : ''}`],
          ['es', 'Escudo'],
          ['ce', `Cena${m.ps.length ? ` (${m.ps.length})` : ''}`],
        ].map(([chave, nome]) => (
          <button
            key={chave}
            className={aba === chave ? 'on' : ''}
            aria-current={aba === chave}
            onClick={() => setAba(chave)}
          >
            {nome}
          </button>
        ))}
      </nav>
      {aba === 'am' ? (
        <Bestiario cena={poe} />
      ) : aba === 'es' ? (
        <Escudo
          gera={
            <>
              <button className="tbtn forte" onClick={() => open(<GeradorDeAmeaca cena={poe} />)}>
                Gerar Ameaça
              </button>
              <button
                className="tbtn forte"
                onClick={() => open(<GeradorDePersona abre={abre} poe={poeFicha} />)}
              >
                Gerar NPC
              </button>
              <button
                className="tbtn forte"
                onClick={() =>
                  open(<MissaoConcluida fichas={fichas} aoMudarFicha={aoMudarFicha} />)
                }
              >
                Missão concluída
              </button>
            </>
          }
        />
      ) : aba === 'fi' ? (
        <Personas m={m} abre={abre} poe={poeFicha} />
      ) : (
        <Cena
          m={m}
          set={set}
          fichas={fichas}
          aoMudarFicha={aoMudarFicha}
          mostravel={mostravel}
          ir={setAba}
          guardadas={guardadas}
          escolhem={escolhem}
          abre={abre}
        />
      )}
    </>
  );
}

/** NPCs e fichas prontas, guardados neste aparelho. */
function Personas({
  m,
  abre,
  poe,
}: {
  m: Mesa;
  abre: (id: string) => void;
  poe: (id: string, f: Ficha) => void;
}) {
  const { hb, setHb, open, toast } = usePalco();
  const carrega = async () => {
    const arquivo = await escolheArquivo('.json,application/json');
    if (!arquivo) return;
    const lidas = leArquivo(await arquivo.text())?.fichas ?? [];
    if (!lidas.length) {
      toast('Esse arquivo não tem ficha de Oblívio.');
      return;
    }
    setHb((antes) => ({ ...antes, fi: [...antes.fi, ...lidas.map((f) => ({ id: novoId(), f }))] }));
    toast(lidas.length > 1 ? `${lidas.length} Personas guardadas` : 'Persona guardada');
  };
  return (
    <>
      <div className="linha barra">
        <span className="texto cresce">
          NPCs e fichas de playtest ficam aqui, só no seu aparelho.
        </span>
        <button className="tbtn" onClick={() => void carrega()}>
          Carregar JSON
        </button>
        <button className="tbtn" onClick={() => open(<GeradorDePersona abre={abre} poe={poe} />)}>
          Gerar NPC
        </button>
        <button className="tbtn forte" onClick={() => abre('')}>
          Criar Persona
        </button>
      </div>
      <div className="ameacas largas">
        {hb.fi.map(({ id, f }) => {
          const c = contas(f);
          const nome = f.nome || 'Sem nome';
          const presente = m.ps.some(({ ficha }) => ficha === id);
          return (
            <div
              key={id}
              className="ameaca persona"
              style={{ '--gc': c.papel.cor } as React.CSSProperties}
            >
              <span
                className="foto"
                style={f.portrait ? { backgroundImage: `url("${f.portrait}")` } : undefined}
              >
                {!f.portrait && <Desenho n={c.papel.img} />}
              </span>
              <span className="diz">
                <b>{nome}</b>
                <small className="grau">{c.papel.n}</small>
                <small>
                  Estresse {c.pe}/{c.total} · Proteção {c.protecao}
                </small>
                <span className="linha">
                  <button className="espb largo forte" onClick={() => abre(id)}>
                    Abrir
                  </button>
                  <button className="espb largo" disabled={presente} onClick={() => poe(id, f)}>
                    {presente ? 'Na cena' : 'Pôr na cena'}
                  </button>
                  <button
                    className="espb largo"
                    onClick={() => salvaArquivo(`${nomeDeArquivo(nome)}.oblivio.json`, emTexto(f))}
                  >
                    Salvar
                  </button>
                  <button
                    className="espb largo"
                    aria-label={`Apagar ${nome}`}
                    onClick={async () => {
                      if (
                        await confirma({
                          title: `Apagar ${nome}?`,
                          message: 'Não dá para desfazer.',
                          confirmLabel: 'Apagar',
                          danger: true,
                        })
                      ) {
                        setHb((antes) => ({
                          ...antes,
                          fi: antes.fi.filter((cada) => cada.id !== id),
                        }));
                      }
                    }}
                  >
                    ✕
                  </button>
                </span>
              </span>
            </div>
          );
        })}
      </div>
      {!hb.fi.length && (
        <p className="texto fraco">
          Nenhuma ainda. Carregue o JSON de uma ficha ou crie uma do zero.
        </p>
      )}
    </>
  );
}
