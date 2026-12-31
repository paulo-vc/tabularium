import { useState } from 'react';
import { Bestiario } from './Bestiario';
import { Criacoes } from './Criacoes';
import { Mundo } from './TelaDeEpocas';
import { ResumoDaOcupacao } from './TelaDeOcupacoes';
import { EPOCAS } from './epocas';
import { OCUPACOES } from './ocupacoes';
import { descricaoDaPericia } from './regras';
import { FONTES, REGRAS, TRANSTORNOS } from './textos';
import { Busca, Dobra, Painel, acha, useFicha } from './ui';

export function Codice({ ini = 'op' }: { ini?: string }) {
  const { c, hb } = useFicha();
  const [parte, setParte] = useState(ini);
  const [busca, setBusca] = useState('');
  const PARTES = [
    ['op', 'Operação'],
    ['reg', 'Regras'],
    ['cri', 'Criar o seu'],
    ['be', 'Bestiário'],
    ['pe', 'Perícias'],
    ['pr', 'Profissões'],
    ['tr', 'Transtornos'],
    ['li', 'Licença'],
  ];
  return (
    <div className="grid lg:grid-cols-[180px_minmax(0,1fr)] gap-4 items-start">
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
      <Painel t={PARTES.find(([chave]) => chave === parte)?.[1] ?? ''}>
        {['pe', 'pr'].includes(parte) && (
          <div className="mb-3">
            <Busca v={busca} on={setBusca} />
          </div>
        )}
        {parte === 'op' ? (
          <Mundo />
        ) : parte === 'reg' ? (
          <>
            <NiveisDoTeste />
            {REGRAS.map(([nome, texto]) => (
              <Dobra key={nome} t={<b>{nome}</b>}>
                {texto}
              </Dobra>
            ))}
            <p className="dim mt-3">Resumo para a mesa. O livro manda quando houver dúvida.</p>
          </>
        ) : parte === 'cri' ? (
          <Criacoes />
        ) : parte === 'be' ? (
          <Bestiario amb={EPOCAS.some((epoca) => epoca.k === c.op.k) ? c.op.k : ''} />
        ) : parte === 'pe' ? (
          c.ps
            .filter((pessoa) => acha(busca, pessoa.k, descricaoDaPericia(pessoa.k, hb)))
            .map((pessoa) => (
              <p key={pessoa.k} className="mb-2.5">
                <b>{pessoa.k}</b>{' '}
                <span className="dim">
                  {'base '}
                  {pessoa.b}
                </span>
                <br />
                <span className="dim2">{descricaoDaPericia(pessoa.k, hb) || 'Sem descrição.'}</span>
              </p>
            ))
        ) : parte === 'pr' ? (
          [...hb.pro, ...OCUPACOES]
            .filter((ocupacao) => acha(busca, ocupacao.n, ocupacao.x))
            .map((ocupacao) => (
              <Dobra key={ocupacao.n} t={<b>{ocupacao.n}</b>}>
                <ResumoDaOcupacao o={ocupacao} />
              </Dobra>
            ))
        ) : parte === 'tr' ? (
          (['v', 'd', 'a'] as const).map((fonte) => (
            <p key={fonte} className="mb-2">
              <b>{FONTES[fonte]}.</b> {TRANSTORNOS[fonte].join(', ')}.
            </p>
          ))
        ) : (
          <Licenca />
        )}
      </Painel>
    </div>
  );
}

export function NiveisDoTeste() {
  const { s, up } = useFicha();
  const usa = (dobras: boolean) =>
    up('rolagem', (antes) => ({ ...antes, rol: dobras ? 'd' : undefined }));
  const opcoes: [boolean, string, string][] = [
    [
      false,
      'Cinco níveis',
      'Falha crítica de 96 a 100, falha, sucesso, sucesso bom até a metade e extremo de 01 a 05.',
    ],
    [
      true,
      'Rolagem do livro',
      'Crítico com 01 ou dados iguais que passam. Falha crítica com dados iguais que falham, ou 100.',
    ],
  ];
  return (
    <div className="grid sm:grid-cols-2 gap-1.5 mb-4" role="group" aria-label="Níveis do teste">
      {opcoes.map(([dobras, nome, resumo]) => {
        const escolhida = (s.rol === 'd') === dobras;
        return (
          <button
            key={nome}
            className={`opt${escolhida ? ' sel' : ''}`}
            aria-pressed={escolhida}
            onClick={() => usa(dobras)}
          >
            <span>
              <b>{nome}</b>
              <span className="block dim2 text-[.92rem]">{resumo}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const Licenca = () => (
  <div className="grid gap-3 dim2">
    <p>
      <b>Ficha particular, feita por fã, para uso na própria mesa.</b>
      {' Sem cobrança, sem distribuição e sem ligação com a editora do jogo.'}
    </p>
    <p>
      Delta Green é marca e direito da Delta Green Partnership. Esta ficha não foi licenciada nem
      aprovada por ela. A política deles para material de fã não permite publicar aplicativos nem
      material feito com IA, então não coloque esta ficha em site aberto.
    </p>
    <p>
      Nenhum logo, arte, texto ou cenário oficial está aqui. As épocas, ganchos, criaturas próprias
      e resumos de regra foram escritos para esta ficha. Números de regra vieram de memória e de
      resumos públicos: confira no livro.
    </p>
    <p>
      Ícones de game-icons.net (CC BY 3.0), de Lorc, Delapouite e outros, sem alteração além da cor.
      Letras do Google Fonts (OFL).
    </p>
  </div>
);
