/* O guia: monta a Persona passo a passo, já mudando a ficha. */
import { useState } from 'react';
import { MOTIVACOES, PAPEIS } from './papeis';
import { Companhia } from './Acoes';
import { Amparo, Protese } from './Corpo';
import { comKit, kitDe } from './kit';
import {
  ATRIBUTOS,
  comLimite,
  deCarne,
  devolveMembro,
  divideLimite,
  MEMBROS,
  NOME_DA_REGIAO,
  perdeMembro,
  perdeu,
  REGIOES,
  semItem,
} from './regras';
import { Catalogo } from './Catalogo';
import { CartaoDoPapel, SobreOPapel } from './TelaDePapeis';
import { CONHECIMENTOS, MENOS_REGIOES } from './textos';
import { Campo, Cartao, Conta, Desenho, Texto, useFicha, usePalco } from './ui';

const PASSOS = [
  'Papel',
  'Quem é',
  'Atributos',
  'Conhecimentos',
  'Habilidade',
  'Estresse',
  'Equipamento',
] as const;

export function Criador({ fim }: { fim: () => void }) {
  const { s, c, up } = useFicha();
  const { open } = usePalco();
  const unicas = c.papel.un.filter(([nome]) => s.habsel[nome]).length;
  const incompleta = MEMBROS.some((k) => !deCarne(s, k));
  const [passo, setPasso] = useState(0);
  const doPapel = c.papel.esp;
  const marcados = CONHECIMENTOS.filter(({ k }) => s.conh[k]).length;
  /** O que falta no passo, se faltar. */
  const falta = [
    '',
    s.nome.trim() ? '' : 'Falta o nome.',
    c.pontos === c.pontosTotais
      ? ''
      : c.pontos < c.pontosTotais
        ? `Faltam ${c.pontosTotais - c.pontos} pontos.`
        : `Passou ${c.pontos - c.pontosTotais} pontos.`,
    marcados === c.especialidades
      ? ''
      : marcados < c.especialidades
        ? `Faltam ${c.especialidades - marcados}.`
        : `Passou ${marcados - c.especialidades}.`,
    c.papel.un.some(([nome]) => s.habsel[nome]) ? '' : 'Nenhuma marcada.',
    c.distribuido === c.limite ? '' : `Distribuídos ${c.distribuido} de ${c.limite}.`,
    '',
  ];
  const vai = (qual: number) => {
    setPasso(qual);
    document.querySelector('.obl .guia')?.scrollIntoView({ block: 'start' });
  };
  const campo = (chave: 'nome' | 'jogador' | 'motivacao' | 'descricao') => ({
    v: s[chave],
    on: (valor: string) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor })),
  });
  return (
    <div className="guia">
      <nav className="passos" aria-label="Passos do guia">
        {PASSOS.map((nome, i) => (
          <button
            key={nome}
            className={`${i === passo ? 'on' : ''}${i < passo && !falta[i] ? ' feito' : ''}`}
            aria-current={i === passo ? 'step' : undefined}
            onClick={() => vai(i)}
          >
            {i + 1}. {nome}
          </button>
        ))}
      </nav>
      <Cartao t={PASSOS[passo]}>
        <div className="z">
          {passo === 0 && (
            <>
              <p className="texto">O que a sua Persona faz quando tudo dá errado?</p>
              <div className="duas">
                <div>
                  {PAPEIS.map((papel) => (
                    <CartaoDoPapel
                      key={papel.k}
                      papel={papel}
                      sel={s.papel === papel.k}
                      on={() => up('papel', (antes) => ({ ...antes, papel: papel.k }))}
                    />
                  ))}
                </div>
                <div className="sobre">
                  <div className="nomeDoPapel" style={{ color: c.papel.cor }}>
                    <Desenho n={c.papel.img} />
                    {c.papel.n}
                  </div>
                  <SobreOPapel papel={c.papel} />
                </div>
              </div>
            </>
          )}
          {passo === 1 && (
            <div className="grid">
              <Campo l="Nome">
                <Texto {...campo('nome')} autoFocus />
              </Campo>
              <Campo l="Jogador">
                <Texto {...campo('jogador')} />
              </Campo>
              <Campo l="Motivação">
                <Texto {...campo('motivacao')} placeholder="escreva a sua ou escolha abaixo" />
              </Campo>
              <div className="duas">
                {MOTIVACOES.map(([nome, texto]) => (
                  <button
                    key={nome}
                    className={`escolha${s.motivacao === nome ? ' on' : ''}`}
                    aria-pressed={s.motivacao === nome}
                    onClick={() => up('motivacao', (antes) => ({ ...antes, motivacao: nome }))}
                  >
                    <b>{nome}</b>
                    <span>{texto}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {passo === 2 && (
            <>
              <p className="texto">
                {c.pontosTotais} pontos para dividir. Restam{' '}
                <b className={c.pontos > c.pontosTotais ? 'warn' : 'badge'}>
                  {c.pontosTotais - c.pontos}
                </b>
                .
              </p>
              <div className="duas">
                <div className="grid">
                  {ATRIBUTOS.map(([chave, nome, , cor, img]) => (
                    <div key={chave} className="attr">
                      <Desenho n={img} className="aicon" />
                      <span className="nm" style={{ color: cor }}>
                        {nome}
                      </span>
                      <Conta
                        l={nome}
                        v={s[chave]}
                        max={s[chave] + Math.max(0, c.pontosTotais - c.pontos)}
                        on={(valor) =>
                          up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="grid">
                  {(
                    [
                      ['Fôlego', c.folego, 'Carne e Determinação', 'asp_folego'],
                      ['Dor', c.dor, 'Força e Prontidão', 'asp_dor'],
                      ['Coragem', c.coragem, 'Determinação e Mente', 'asp_coragem'],
                      ['Proteção', c.protecao, 'Carne e Prontidão', 'asp_protecao'],
                      ['Velocidade', c.velocidade, 'Prontidão e Determinação', 'asp_velocidade'],
                    ] as const
                  ).map(([nome, valor, de, img]) => (
                    <div key={nome} className="asp">
                      <span className="aspl">
                        <Desenho n={img} className="aicon" />
                        <span>
                          <span className="nm">{nome}</span>
                          <span className="fraco miudo bloco">metade de {de}</span>
                        </span>
                      </span>
                      <span className="vl">{valor}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
          {passo === 3 && (
            <>
              <p className="texto">
                Marque <b className="badge">{c.especialidades}</b>: 3 entre os do seu Papel e o
                resto entre todos. Marcados: {marcados}.
              </p>
              <div className="duas">
                {[...CONHECIMENTOS]
                  .sort((a, b) => Number(doPapel.includes(b.n)) - Number(doPapel.includes(a.n)))
                  .map(({ k, n, cor, x }) => (
                    <button
                      key={k}
                      className={`escolha${s.conh[k] ? ' on' : ''}`}
                      aria-pressed={!!s.conh[k]}
                      onClick={() =>
                        up('conh', (antes) => ({
                          ...antes,
                          conh: { ...antes.conh, [k]: !antes.conh[k] },
                        }))
                      }
                    >
                      <b style={{ color: cor }}>
                        <Desenho n={`con_${k}`} className="cicon" />
                        {n}
                        {doPapel.includes(n) && <i className="selo">Papel</i>}
                      </b>
                      <span>{x}</span>
                    </button>
                  ))}
              </div>
            </>
          )}
          {passo === 4 && (
            <>
              <p className="texto">
                Você já tem <b>{c.papel.ini[0]}</b>. Escolha <b>uma</b> Habilidade Única para
                começar. As outras vêm com as Evoluções das Missões, no botão Evoluir da folha.
              </p>
              <div className="duas">
                {c.papel.un.map(([nome, texto]) => (
                  <button
                    key={nome}
                    className={`escolha${s.habsel[nome] ? ' on' : ''}`}
                    aria-pressed={!!s.habsel[nome]}
                    onClick={() =>
                      up('hab', (antes) => ({
                        ...antes,
                        // Uma troca a outra. Quem já evoluiu e tem várias marca à vontade.
                        habsel:
                          unicas > 1
                            ? { ...antes.habsel, [nome]: !antes.habsel[nome] }
                            : { [nome]: !antes.habsel[nome] },
                      }))
                    }
                  >
                    <b>{nome}</b>
                    <span>{texto}</span>
                  </button>
                ))}
              </div>
              {s.papel === 'quem_comanda' && (
                <>
                  <div className="sub">Como é a sua Companhia?</div>
                  <Companhia />
                </>
              )}
            </>
          )}
          {passo === 5 && (
            <>
              <p className="texto">
                O limite é <b className="badge">{c.limite}</b> ({c.papel.lim} do Papel + Carne ou
                Determinação{c.aprimorado > 0 && ` + ${c.aprimorado} de Aprimoramento`}). Divida
                pelas regiões do corpo. Distribuídos: {c.distribuido}.
              </p>
              <div className="grid estreito">
                {REGIOES.filter(([k]) => deCarne(s, k)).map(([k]) => (
                  <div key={k} className="attr">
                    <Desenho n={`it_${k}`} className="aicon" />
                    <span className="nm">{NOME_DA_REGIAO[k]}</span>
                    <Conta
                      l={NOME_DA_REGIAO[k]}
                      v={s.estresse[k].m}
                      on={(valor) => up(`campo limite ${k}`, (antes) => comLimite(antes, k, valor))}
                    />
                  </div>
                ))}
                <button className="tbtn" onClick={() => up('limite', divideLimite)}>
                  Dividir por igual
                </button>
              </div>
              <div className="sub">Começa sem algum membro?</div>
              <p className="texto fraco">
                O limite do membro que falta vai para o resto do corpo. A prótese tem o dela, de 5.
              </p>
              <div className="grid estreito">
                {MEMBROS.map((k) => {
                  const falta = perdeu(s, k);
                  const protese = s.pros[k];
                  return (
                    <div key={k} className="attr" role="group" aria-label={NOME_DA_REGIAO[k]}>
                      <Desenho n={protese ? `it_pros_${k}` : `it_${k}`} className="aicon" />
                      <span className="nm">
                        {NOME_DA_REGIAO[k]}
                        {protese && <span className="fraco"> {protese}</span>}
                      </span>
                      <span className="linha">
                        <button
                          className={`espb largo${!falta && !protese ? ' on' : ''}`}
                          aria-pressed={!falta && !protese}
                          onClick={() =>
                            deCarne(s, k) || up('membro', (antes) => devolveMembro(antes, k))
                          }
                        >
                          Tem
                        </button>
                        <button
                          className={`espb largo${falta ? ' on' : ''}`}
                          aria-pressed={falta}
                          onClick={() => falta || up('membro', (antes) => perdeMembro(antes, k))}
                        >
                          Perdeu
                        </button>
                        <button
                          className={`espb largo${protese ? ' on' : ''}`}
                          aria-pressed={!!protese}
                          onClick={() => open(<Protese k={k} />)}
                        >
                          Prótese
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
              {incompleta && (
                <>
                  <div className="sub">Com menos regiões, escolha uma habilidade</div>
                  <div className="duas">
                    {MENOS_REGIOES.map(([nome, texto]) => {
                      const tem = s.habil.some(({ n }) => n === nome);
                      return (
                        <button
                          key={nome}
                          className={`escolha${tem ? ' on' : ''}`}
                          aria-pressed={tem}
                          onClick={() =>
                            up('hab', (antes) => ({
                              ...antes,
                              habil: [
                                ...antes.habil.filter(
                                  ({ n }) => !MENOS_REGIOES.some(([cada]) => cada === n),
                                ),
                                ...(tem ? [] : [{ n: nome, e: texto }]),
                              ],
                            }))
                          }
                        >
                          <b>{nome}</b>
                          <span>{texto}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
          {passo === 6 && (
            <>
              <p className="texto">
                O “+” põe na mochila. Espaços: {c.usados} de {c.espacos}. Combine com Quem Narra o
                que a Persona leva.
              </p>
              <div className="linha">
                <button
                  className="tbtn forte"
                  disabled={kitDe(s.papel).every((nome) => s.inv.some(({ n }) => n === nome))}
                  onClick={() => up('item', comKit)}
                >
                  Pegar o kit de {c.papel.n}
                </button>
                <span className="fraco">
                  Sugestão da ficha, não do livro: {kitDe(s.papel).join(', ')}.
                </span>
              </div>
              <Amparo />
              {s.inv.length > 0 && (
                <div className="linha">
                  {s.inv.map((item, i) => (
                    <button
                      key={i}
                      className="espb largo"
                      aria-label={`Tirar da mochila: ${item.n}`}
                      onClick={() => up('item', (antes) => semItem(antes, i))}
                    >
                      {item.n} ✕
                    </button>
                  ))}
                </div>
              )}
              <Catalogo />
            </>
          )}
        </div>
      </Cartao>
      <div className="linha fim rodape">
        <span className="fraco">{falta[passo]}</span>
        {passo > 0 && (
          <button className="tbtn" onClick={() => vai(passo - 1)}>
            Voltar
          </button>
        )}
        {passo < PASSOS.length - 1 ? (
          <button className="tbtn forte" onClick={() => vai(passo + 1)}>
            Continuar
          </button>
        ) : (
          <button className="tbtn forte" onClick={fim}>
            Abrir a folha
          </button>
        )}
      </div>
    </div>
  );
}
