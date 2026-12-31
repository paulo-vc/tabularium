/* O catálogo de equipamentos, numa janela com busca e filtros. */
import { useState } from 'react';
import { EQUIPAMENTOS, MODIFICACOES } from './equipamento';
import { useAcao } from './Vida';
import { comEconomia, comItem, custoDeFabricar, fabrica, faltaPara, quantosDe } from './itens';
import { contas, doCatalogo } from './regras';
import { acha, Desenho, Janela, useFicha, usePalco } from './ui';

const TIPOS = ['Consumíveis', 'Armas', 'Proteções', 'Utilidades'] as const;
const MODS = 'Modificações';

export const JanelaDoCatalogo = () => (
  <Janela t="Catálogo de Equipamentos" w={1080}>
    <Catalogo />
  </Janela>
);

export function Catalogo() {
  const { s, up } = useFicha();
  const { toast } = usePalco();
  const acao = useAcao();
  const recursos = quantosDe(s, 'Recurso');
  const podeFabricar = quantosDe(s, 'Kit de Ferramentas') > 0 || !!s.habsel['Forja Viva (Passivo)'];
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const { usados, espacos } = contas(s);
  const grupos = EQUIPAMENTOS.filter(([grupo]) => !tipo || grupo.startsWith(tipo))
    .map(([grupo, itens]) => {
      const [nome, regra] = grupo.split(/\s*\((.+)\)$/);
      return {
        nome,
        regra,
        grupo,
        itens: itens.filter(({ n, st, ef }) => acha(busca, n, st, ef, grupo)),
      };
    })
    .filter(({ itens }) => itens.length);
  const mods =
    !tipo || tipo === MODS ? MODIFICACOES.filter(({ n, em, ef }) => acha(busca, n, em, ef)) : [];
  return (
    <div className="cat">
      <div className="linha barra catTopo">
        <input
          type="search"
          placeholder="Buscar equipamento"
          aria-label="Buscar equipamento"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
        <span>
          Espaços:{' '}
          <b className={usados > espacos ? 'warn' : ''}>
            {usados}/{espacos}
          </b>
        </span>
        <div className="linha" role="group" aria-label="Tipo de equipamento">
          {['', ...TIPOS, MODS].map((nome) => (
            <button
              key={nome}
              className={`tbtn${tipo === nome ? ' on' : ''}`}
              aria-pressed={tipo === nome}
              onClick={() => setTipo(nome)}
            >
              {nome || 'Tudo'}
            </button>
          ))}
        </div>
      </div>
      {grupos.map(({ nome, regra, grupo, itens }) => (
        <section key={nome} aria-label={nome}>
          <h4 className="catGrupo">
            {nome} {regra && <small>{regra}</small>}
          </h4>
          <div className="catGrade">
            {itens.map((item) => {
              const falta = faltaPara(s, doCatalogo(item));
              const tenho = quantosDe(s, item.n);
              const cheio = custoDeFabricar({ item, grupo });
              const custo = cheio && comEconomia(s, grupo.split(' ')[0], cheio);
              return (
                <article key={item.n} className="catItem">
                  <Desenho n={item.img} />
                  <div>
                    <b>{item.n}</b>
                    <div className="catNumeros">
                      <span>
                        {item.esp} {item.esp === 1 ? 'espaço' : 'espaços'}
                      </span>
                      {item.st
                        .split(' · ')
                        .filter((cada) => cada !== '—')
                        .map((cada) => (
                          <span key={cada} className={/ PE$/.test(cada) ? 'dano' : ''}>
                            {cada
                              .replace(/^Alc /, 'Alcance ')
                              .replace(/^Estr /, 'Estresse ')
                              .replace(/^Prot /, 'Proteção ')
                              .replace(/\((\d)PA\)/, '($1 PA)')}
                          </span>
                        ))}
                    </div>
                    {falta && <p className="warn">{falta}. Você não tem.</p>}
                    <p>{item.ef}</p>
                  </div>
                  <button
                    className="tbtn forte"
                    aria-label={`Pôr na mochila: ${item.n}`}
                    onClick={() => {
                      up('item', (antes) => comItem(antes, doCatalogo(item)));
                      toast(`${item.n} na mochila`);
                    }}
                  >
                    + Pegar{tenho ? ` (tem ${tenho})` : ''}
                  </button>
                  {!!custo && (
                    <button
                      className="tbtn"
                      aria-label={`Fabricar: ${item.n}`}
                      disabled={!podeFabricar || recursos < custo}
                      title={
                        podeFabricar
                          ? `Depois de passar no teste de Engenhosidade. Você tem ${recursos} Recursos.`
                          : 'Precisa de um Kit de Ferramentas'
                      }
                      onClick={() =>
                        acao(
                          'item',
                          5,
                          (antes) => fabrica(antes, doCatalogo(item), custo),
                          `${item.n} fabricado`,
                        )
                      }
                    >
                      Fabricar: {custo} {custo === 1 ? 'Recurso' : 'Recursos'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {mods.length > 0 && (
        <section aria-label={MODS}>
          <h4 className="catGrupo">
            {MODS}{' '}
            <small>+1 espaço cada. Limite: Consumíveis 1, Leves 2, Médios 3, Pesados 4</small>
          </h4>
          <div className="catGrade">
            {mods.map(({ n, em, ef, img }) => (
              <article key={n} className="catItem">
                <Desenho n={img} />
                <div>
                  <b>{n}</b>
                  <div className="catNumeros">
                    <span>{em}</span>
                  </div>
                  <p>{ef}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {!grupos.length && !mods.length && <p className="texto fraco">Nada com esse filtro.</p>}
    </div>
  );
}
