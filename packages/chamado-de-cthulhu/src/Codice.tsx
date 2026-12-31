import { useState } from 'react';
import { Bestiario } from './Bestiario';
import { Criacoes } from './Criacoes';
import { ResumoDaOcupacao } from './TelaDeOcupacoes';
import { EPOCAS } from './epocas';
import { ARMAS } from './equipamento';
import { OCUPACOES } from './ocupacoes';
import { descricaoDaPericia, nomeNaEpoca } from './pericias';
import { FOBIAS, MANIAS, REGRAS, SURTOS, TALENTOS } from './textos';
import { Busca, Dobra, Painel, acha, useFicha } from './ui';

export function Codice({ ini = 'reg' }: { ini?: string }) {
  const { c, hb } = useFicha();
  const [parte, setParte] = useState(ini);
  const [busca, setBusca] = useState('');
  const PARTES = [
    ['cri', 'Criar o seu'],
    ['reg', 'Regras'],
    ['pe', 'Perícias'],
    ['oc', 'Ocupações'],
    ['ar', 'Armas'],
    ['su', 'Surtos'],
    ['fo', 'Fobias e manias'],
    ['ta', 'Talentos pulp'],
    ['be', 'Bestiário'],
    ['am', 'Ambientações'],
    ['li', 'Licença'],
  ];
  return (
    <div className="grid lg:grid-cols-[190px_minmax(0,1fr)] gap-4 items-start">
      <nav className="flex flex-wrap lg:flex-col gap-1.5" aria-label="Códice">
        {PARTES.map(([chave, nome]) => (
          <button
            key={chave}
            className={`b s lg:justify-start${parte === chave ? ' sel' : ''}`}
            onClick={() => setParte(chave)}
          >
            {nome}
          </button>
        ))}
      </nav>
      <Painel t={PARTES.find((parte2) => parte2[0] === parte)?.[1] ?? ''}>
        {['oc', 'ar', 'pe'].includes(parte) && (
          <div className="mb-2">
            <Busca v={busca} on={setBusca} />
          </div>
        )}
        {parte === 'be' ? (
          <Bestiario amb={EPOCAS.some((epoca) => epoca.k === c.amb.k) ? c.amb.k : ''} />
        ) : parte === 'cri' ? (
          <Criacoes />
        ) : parte === 'pe' ? (
          c.ps
            .filter((pessoa) =>
              acha(busca, nomeNaEpoca(pessoa.k, c.amb), descricaoDaPericia(pessoa.k)),
            )
            .map((pessoa) => (
              <p key={pessoa.k} className="mb-2.5">
                <b>{nomeNaEpoca(pessoa.k, c.amb)}</b>{' '}
                <span className="dim">
                  {'base '}
                  {pessoa.b}
                </span>
                <br />
                <span className="dim2">
                  {descricaoDaPericia(
                    pessoa.k,
                    (hb.per ?? []).find((criada) => criada[0] === pessoa.k)?.[2],
                  ) || 'Sem descrição.'}
                </span>
              </p>
            ))
        ) : parte === 'reg' ? (
          <>
            {REGRAS.map(([nome, texto]) => (
              <Dobra key={nome} t={<b>{nome}</b>}>
                {texto}
              </Dobra>
            ))}
            <p className="dim mt-3">Resumo para a mesa. O livro manda quando houver dúvida.</p>
          </>
        ) : parte === 'oc' ? (
          [...hb.oc, ...OCUPACOES]
            .filter((ocupacao) => acha(busca, ocupacao.n, ocupacao.x))
            .map((ocupacao) => (
              <Dobra key={ocupacao.n} t={<b>{ocupacao.n}</b>}>
                <ResumoDaOcupacao o={ocupacao} a={c.amb} />
              </Dobra>
            ))
        ) : parte === 'ar' ? (
          ARMAS.filter((arma) => acha(busca, arma.n, arma.sk)).map((arma) => (
            <Dobra
              key={arma.n}
              t={
                <>
                  <b>{arma.n}</b> <span className="dim">{arma.d.replace('DX', 'dano extra')}</span>
                </>
              }
            >
              {arma.sk}
              {'. Alcance '}
              {arma.al}
              {', '}
              {arma.at}
              {' por rodada'}
              {arma.mu ? `, ${arma.mu} de munição` : ''}
              {arma.df ? `, defeito ${arma.df}` : ''}
              {arma.im ? ', perfura' : ''}.
            </Dobra>
          ))
        ) : parte === 'su' ? (
          SURTOS.map(([nome, efeito], i) => (
            <p key={nome} className="mb-2">
              <b>
                {i + 1}
                {'. '}
                {nome}.
              </b>{' '}
              {efeito}
            </p>
          ))
        ) : parte === 'fo' ? (
          <div className="grid sm:grid-cols-2 gap-x-6">
            <div>
              {FOBIAS.map((nome) => (
                <p key={nome}>{nome}</p>
              ))}
            </div>
            <div>
              {MANIAS.map((nome) => (
                <p key={nome}>{nome}</p>
              ))}
            </div>
          </div>
        ) : parte === 'ta' ? (
          TALENTOS.map(([nome, efeito]) => (
            <p key={nome} className="mb-2">
              <b>{nome}.</b> {efeito}
            </p>
          ))
        ) : parte === 'am' ? (
          [...EPOCAS, ...hb.amb].map((epoca) => (
            <Dobra
              key={epoca.k}
              t={
                <>
                  <b>{epoca.n}</b> <span className="dim">{epoca.ano}</span>
                </>
              }
            >
              <p>{epoca.f}</p>
              {epoca.poe.length > 0 && (
                <p className="mt-1">
                  {'Perícias próprias: '}
                  {epoca.poe.map((pericia) => `${pericia[0]} ${pericia[1]}`).join(', ')}.
                </p>
              )}
              {epoca.tira.length > 0 && (
                <p className="mt-1">
                  {'Não tem: '}
                  {epoca.tira.join(', ')}.
                </p>
              )}
            </Dobra>
          ))
        ) : (
          <div className="grid gap-3 dim2">
            <p>
              This character sheet uses trademarks and/or copyrights owned by Chaosium Inc/Moon
              Design Publications LLC, which are used under Chaosium Inc’s Fan Material Policy. We
              are expressly prohibited from charging you to use or access this content. This
              character sheet is not published, endorsed, or specifically approved by Chaosium Inc.
              For more information about Chaosium Inc’s products, please visit www.chaosium.com.
            </p>
            <p>
              Em português: esta ficha usa marcas e direitos da Chaosium pela política de material
              de fãs. É proibido cobrar pelo uso ou pelo acesso. Ela não foi publicada nem aprovada
              pela Chaosium.
            </p>
            <p>
              Os textos, as ambientações, as listas de perícias de cada ocupação e os resumos de
              regra foram escritos para esta ficha. Não substituem o livro. No bestiário, as
              criaturas do Mito vêm de contos em domínio público e do folclore, com números e
              descrições montados aqui.
            </p>
            <p>
              Figuras de game-icons.net, por Lorc, Delapouite e outros, licença CC BY 3.0. Símbolos
              de Vida, Sanidade, Magia e Sorte e desenhos das características feitos com IA por
              Oliver. Fontes com licença SIL OFL. Fundos próprios.
            </p>
          </div>
        )}
      </Painel>
    </div>
  );
}
