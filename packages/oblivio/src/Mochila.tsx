/* A mochila: o que está no corpo, a grade dos espaços e a janela de cada item. */
import { useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import { leRetrato, porque } from './arquivos';
import { JanelaDoCatalogo } from './Catalogo';
import { figuraDoItem } from './imagens';
import {
  alcanceDoItem,
  cabemMods,
  carrega,
  catalogoDe,
  comItem,
  comMod,
  comEconomia,
  custoDaMod,
  danoDoItem,
  faltaPara,
  modsPara,
  moveItem,
  mudaItem,
  naMao,
  presoNoCorpo,
  ondeFicou,
  nomeNoCatalogo,
  protecaoDoItem,
  quantosDe,
  quantosTem,
  quebrado,
  regioesMinimas,
  semMod,
  tamanhoDe,
  tipoDe,
  tirosDoItem,
  usosDoItem,
  type Tipo,
} from './itens';
import { EQUIPAMENTOS, MODIFICACOES } from './equipamento';
import { doCatalogo, itemNovo, NOME_DA_REGIAO, semItem, FALHAS_DA_PROTESE } from './regras';
import { useRolagem } from './Rolagem';
import type { Item } from './tipos';
import { Area, Conta, Desenho, Dobra, Janela, Numero, Texto, useFicha, usePalco } from './ui';
import { estresseDo, lugarDo, mudaEstresse, useUsosDo } from './Usar';
import { useAcao } from './Vida';

/** A foto do item. Sem ela, o desenho do catálogo. */
const fundo = (item: Item): CSSProperties | undefined => {
  const img = item.img || catalogoDe(item)?.item.img;
  return img ? { backgroundImage: `url("${figuraDoItem(img)}")` } : undefined;
};
const nomeDo = (item: Item) => item.n || 'item';

/** Muda, tira ou põe um item. */
function useItens() {
  const { up } = useFicha();
  return {
    muda: (i: number, parte: Partial<Item>) =>
      up(`campo item ${i} ${Object.keys(parte).join()}`, (antes) =>
        mudaItem(antes, i, (item) => ({ ...item, ...parte })),
      ),
    tira: (i: number) => up('item', (antes) => semItem(antes, i)),
    poe: (item: Item) => up('item', (antes) => ({ ...antes, inv: [...antes.inv, item] })),
  };
}

function Foto({ i, item, className }: { i: number; item: Item; className: string }) {
  const { muda } = useItens();
  const { toast } = usePalco();
  const arquivo = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        className={className}
        style={fundo(item)}
        title="Trocar a foto"
        aria-label={`Trocar a foto de ${nomeDo(item)}`}
        onClick={() => arquivo.current?.click()}
      >
        {!fundo(item) && 'img'}
      </button>
      <input
        ref={arquivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(evento) => {
          const [foto] = evento.target.files ?? [];
          evento.target.value = '';
          if (!foto) return;
          leRetrato(foto, 90).then(
            // Com outra foto, o nome no catálogo é o que diz o que ele é.
            (img) => muda(i, { img, cat: nomeNoCatalogo(item) }),
            (erro: unknown) => toast(porque(erro)),
          );
        }}
      />
    </>
  );
}

/** Os quadradinhos: cheios, o que já foi. */
function Marcas({ de, cheias, tom }: { de: number; cheias: number; tom: 'pe' | 'uso' }) {
  return (
    <span className={`marcas ${tom}`} aria-hidden="true">
      {Array.from({ length: Math.min(de, 12) }, (_, i) => (
        <i key={i} className={i < cheias ? 'on' : ''} />
      ))}
    </span>
  );
}

const TOM: Record<Tipo, string> = {
  arma: 'arma',
  bomba: 'arma',
  escudo: 'protege',
  veste: 'protege',
  protese: 'protege',
  consumivel: 'consome',
  outro: '',
};
/** Quantas casas de largura e de altura: 4 é um quadrado, e o resto é uma tira. */
const casasDe = (tamanho: number): CSSProperties =>
  tamanho === 4
    ? { gridColumn: 'span 2', gridRow: 'span 2' }
    : tamanho > 4
      ? { gridColumn: '1 / -1' }
      : tamanho > 1
        ? { gridColumn: `span ${tamanho}` }
        : {};

/** O desenho de um item, com o Estresse ou os usos dele. */
function Peca({ i, casas, arrasta }: { i: number; casas?: CSSProperties; arrasta: Arrasta }) {
  const { s } = useFicha();
  const { open } = usePalco();
  const item = s.inv[i];
  const { c, m } = estresseDo(s, item);
  const usos = usosDoItem(item);
  const tiros = tirosDoItem(item);
  const quebrou = m > 0 && c >= m;
  const quantos = quantosTem(item);
  const estado = [
    m > 0 && `Estresse ${c} de ${m}`,
    quebrou && 'quebrado',
    usos && usos.total > 1 && `${usos.resta} de ${usos.total} usos`,
    tiros && `${tiros.resta} de ${tiros.total} ataques até recarregar`,
    quantos > 1 && `${quantos} iguais`,
  ].filter(Boolean);
  return (
    <button
      className={`peca ${TOM[tipoDe(item)]}${quebrou ? ' quebrada' : ''}${item.ac ? ' acesa' : ''}${item.gu ? ' guarda' : ''}`}
      style={casas}
      title={[nomeDo(item), ...estado].join('. ')}
      aria-label={[nomeDo(item), ...estado].join(', ')}
      onClick={() => open(<FichaDoItem i={i} />)}
      draggable={!presoNoCorpo(item)}
      {...arrasta(i)}
    >
      <span className="desenho" style={fundo(item)} />
      <span className="nomeDaPeca" lang="pt-BR">
        {nomeDo(item)}
      </span>
      {quantos > 1 && <span className="canto">×{quantos}</span>}
      {!!item.mods?.length && <span className="canto esq">✦{item.mods.length}</span>}
      {m > 0 ? (
        <Marcas de={m} cheias={c} tom="pe" />
      ) : (
        usos && usos.total > 1 && <Marcas de={usos.total} cheias={usos.resta} tom="uso" />
      )}
      {quebrou && <span className="rachou">quebrado</span>}
    </button>
  );
}

type Arrasta = (i: number) => {
  onDragStart: (evento: DragEvent) => void;
  onDragOver: (evento: DragEvent) => void;
  onDrop: (evento: DragEvent) => void;
};

const VISTA = 'oblivio-itens';

export function Mochila() {
  const { s, c, up } = useFicha();
  const { open } = usePalco();
  const { poe } = useItens();
  const { solta } = useRolagem();
  const acao = useAcao();
  const levando = useRef(-1);
  const [grade, setGrade] = useState(() => localStorage.getItem(VISTA) !== 'lista');
  const ve = (nova: boolean) => {
    setGrade(nova);
    localStorage.setItem(VISTA, nova ? 'grade' : 'lista');
  };
  const todos = s.inv.map((item, i) => ({ item, i }));
  const noCorpo = todos.filter(({ item }) => naMao(item));
  const guardados = todos.filter(({ item }) => !naMao(item));
  const livres = Math.max(0, c.espacos - c.usados);
  const passou = c.usados > c.espacos;

  /** Solta na área do corpo, ou na mochila. */
  const area = (eq: boolean) => ({
    onDragOver: (evento: DragEvent) => evento.preventDefault(),
    onDrop: (evento: DragEvent) => {
      evento.preventDefault();
      const de = levando.current;
      levando.current = -1;
      const item = s.inv.at(de);
      if (de < 0 || !item || item.eq === eq) return;
      acao(
        'pegar',
        2,
        (antes) => carrega(antes, de, eq),
        `${nomeDo(item)}: ${eq ? 'à mão' : 'na mochila'}`,
      );
    },
  });
  const arrasta: Arrasta = (i) => ({
    onDragStart: (evento) => {
      levando.current = i;
      evento.dataTransfer.effectAllowed = 'move';
      evento.dataTransfer.setData('text/plain', nomeDo(s.inv[i]));
    },
    onDragOver: (evento) => evento.preventDefault(),
    onDrop: (evento) => {
      const de = levando.current;
      // Entre o corpo e a mochila, quem resolve é a área.
      if (de < 0 || de === i || s.inv[de].eq !== s.inv[i].eq) return;
      evento.stopPropagation();
      evento.preventDefault();
      levando.current = -1;
      up('item', (antes) => moveItem(antes, de, i));
    },
  });
  const novo = () => {
    poe(itemNovo());
    open(<FichaDoItem i={s.inv.length} />);
  };
  return (
    <div className="mochila">
      <div className="linha">
        <span className="cresce">
          Espaços{' '}
          <b className={passou ? 'warn' : ''}>
            {c.usados}/{c.espacos}
          </b>
        </span>
        {[['▦ Grade', true] as const, ['☰ Lista', false] as const].map(([nome, qual]) => (
          <button
            key={nome}
            className={`espb largo${grade === qual ? ' on' : ''}`}
            aria-pressed={grade === qual}
            onClick={() => ve(qual)}
          >
            {nome}
          </button>
        ))}
      </div>
      <div
        className={`enche${passou ? ' passou' : ''}`}
        role="meter"
        aria-label="Espaços usados"
        aria-valuenow={c.usados}
        aria-valuemin={0}
        aria-valuemax={c.espacos}
      >
        <i style={{ width: `${Math.min(100, (c.usados / c.espacos) * 100)}%` }} />
      </div>
      {passou && (
        <p className="texto warn">
          Passou {c.usados - c.espacos} do que cabe. Guarde menos, ou carregue algo.
        </p>
      )}
      <div className="sub comBotao">
        No corpo
        {c.doEquipamento > 0 && <span className="badge">+{c.doEquipamento} Proteção</span>}
      </div>
      <div className={grade ? 'corpoDaMochila' : 'lista'} {...area(true)}>
        {noCorpo.map(({ i }) =>
          grade ? <Peca key={i} i={i} arrasta={arrasta} /> : <Linha key={i} i={i} />,
        )}
        {!noCorpo.length && (
          <p className="texto fraco">Nada carregado. Abra um item e toque em Carregar.</p>
        )}
      </div>
      <div className="sub">Na mochila</div>
      <div className={grade ? 'gradeDaMochila' : 'lista'} {...area(false)}>
        {guardados.map(({ item, i }) =>
          grade ? (
            <Peca key={i} i={i} casas={casasDe(tamanhoDe(item))} arrasta={arrasta} />
          ) : (
            <Linha key={i} i={i} />
          ),
        )}
        {grade && Array.from({ length: livres }, (_, i) => <span key={`l${i}`} className="casa" />)}
      </div>
      <div className="linha">
        <button className="tbtn forte" onClick={() => open(<JanelaDoCatalogo />)}>
          Catálogo
        </button>
        <button className="tbtn" onClick={novo}>
          Item em branco
        </button>
        <button
          className="tbtn"
          title="Depois de passar em Rastro: rola 1d4 e põe os Recursos na mochila"
          onClick={() => {
            if (!acao('vasculhar', 3, (antes) => antes)) return;
            const q = solta('Vasculhar: Recursos', '1d4');
            const recurso = EQUIPAMENTOS.flatMap(([, itens]) => itens).find(
              ({ n }) => n === 'Recurso',
            );
            if (recurso) {
              up('item', (antes) =>
                comItem(antes, { ...doCatalogo(recurso), ...(q > 1 ? { q } : {}) }),
              );
            }
          }}
        >
          Vasculhar: 1d4 Recursos
        </button>
      </div>
      <p className="fraco miudo">
        O tamanho de cada item é o espaço dele. O que está no corpo não ocupa. No computador dá para
        arrastar.
      </p>
    </div>
  );
}

/** Um item na lista. */
function Linha({ i }: { i: number }) {
  const { s, up } = useFicha();
  const { open } = usePalco();
  const item = s.inv[i];
  const { c, m } = estresseDo(s, item);
  const usos = usosDoItem(item);
  return (
    <div className={`linhaDoItem ${TOM[tipoDe(item)]}${m > 0 && c >= m ? ' quebrada' : ''}`}>
      <button
        className="abre"
        aria-label={`Abrir ${nomeDo(item)}`}
        onClick={() => open(<FichaDoItem i={i} />)}
      >
        <span className="desenho" style={fundo(item)} />
        <span className="cresce">
          <b>
            {nomeDo(item)}
            {quantosTem(item) > 1 && ` ×${quantosTem(item)}`}
          </b>
          <small>
            {[
              danoDoItem(item) && `${danoDoItem(item)} PE`,
              protecaoDoItem(item) > 0 && `Proteção +${protecaoDoItem(item)}`,
              usos && `${usos.resta}/${usos.total} ${usos.total > 1 ? 'usos' : 'uso'}`,
              !naMao(item) && `${tamanhoDe(item)} esp.`,
              item.em && NOME_DA_REGIAO[item.em],
              item.na && `na prótese: ${NOME_DA_REGIAO[item.na]}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </span>
      </button>
      {m > 0 && (
        <Conta
          l={`Estresse de ${nomeDo(item)}`}
          v={c}
          max={m}
          on={(valor) => up('pe item', (antes) => mudaEstresse(antes, i, valor - c))}
        >
          {c}/{m}
        </Conta>
      )}
    </div>
  );
}

const Numerozinho = ({ children }: { children: ReactNode }) => <span>{children}</span>;

/** Abre um item, e segue ele se a mochila mudar de lugar: usar um pode acabar com outro. */
function FichaDoItem({ i: abriu }: { i: number }) {
  const { s, up } = useFicha();
  const { close, toast } = usePalco();
  const { muda, tira } = useItens();
  const [visto, setVisto] = useState({ i: abriu, inv: s.inv });
  if (visto.inv !== s.inv) setVisto({ i: ondeFicou(visto.inv, s.inv, visto.i), inv: s.inv });
  const { i } = visto;
  const usa = useUsosDo(i);
  const item = i < 0 ? undefined : s.inv.at(i);
  if (!item) {
    return (
      <Janela t="Acabou">
        <p className="texto">Esse item foi gasto e saiu da mochila.</p>
        <button className="tbtn forte" onClick={close}>
          Fechar
        </button>
      </Janela>
    );
  }
  const { c, m } = estresseDo(s, item);
  const usos = usosDoItem(item);
  const tipo = tipoDe(item);
  const dano = danoDoItem(item);
  const falta = faltaPara(s, item);
  const minimo = regioesMinimas(item);
  const vagas = cabemMods(item) - (item.mods?.length ?? 0);
  const recursos = quantosDe(s, 'Recurso');
  const cresceTudo = nomeNoCatalogo(item) === 'Recurso' || usos?.total === 1;
  return (
    <Janela t={nomeDo(item)}>
      <div className="fichaDoItem">
        <Foto i={i} item={item} className="mimg" />
        <div className="cresce">
          <div className="catNumeros">
            <Numerozinho>{lugarDo(item)}</Numerozinho>
            {!naMao(item) && (
              <Numerozinho>
                {tamanhoDe(item)} {tamanhoDe(item) === 1 ? 'espaço' : 'espaços'}
              </Numerozinho>
            )}
            {dano && <span className="dano">{dano} PE</span>}
            {dano && <Numerozinho>Alcance {alcanceDoItem(item)}</Numerozinho>}
            {protecaoDoItem(item) > 0 && (
              <Numerozinho>Proteção +{protecaoDoItem(item)}</Numerozinho>
            )}
            {minimo > 1 && <Numerozinho>Arrisca {minimo} regiões</Numerozinho>}
            {!!item.ac && <Numerozinho>Acesa: {item.ac} rodadas</Numerozinho>}
            {!!item.fe && (
              <span className="dano">
                {item.fe} de {FALHAS_DA_PROTESE} Falhas Extremas
              </span>
            )}
          </div>
          {falta && <p className="texto warn">{falta}.</p>}
        </div>
      </div>
      {m > 0 && (
        <div className="estresseDoItem" role="group" aria-label="Estresse do equipamento">
          <span className="ml">Estresse</span>
          <Marcas de={m} cheias={c} tom="pe" />
          <Conta
            l="Estresse"
            v={c}
            max={m}
            on={(valor) => up('pe item', (antes) => mudaEstresse(antes, i, valor - c))}
          >
            {c}/{m}
          </Conta>
          {c >= m && <span className="warn">Quebrado</span>}
        </div>
      )}
      {usos && usos.total > 1 && (
        <div className="estresseDoItem" role="group" aria-label="Usos do item">
          <span className="ml">Usos</span>
          <Marcas de={usos.total} cheias={usos.resta} tom="uso" />
          <Conta
            l="Usos"
            v={usos.resta}
            max={usos.total}
            on={(resta) => muda(i, { u: usos.total - resta })}
          >
            {usos.resta}/{usos.total}
          </Conta>
        </div>
      )}
      {cresceTudo && (
        <div className="estresseDoItem">
          <span className="ml">Quantos</span>
          <Conta l="Quantos" v={quantosTem(item)} min={1} on={(q) => muda(i, { q })} />
        </div>
      )}
      <div className="linha usosDoItem">
        {usa.map(({ n, faz, nao, forte }) => (
          <button
            key={n}
            className={`tbtn${forte ? ' forte' : ''}`}
            disabled={!!nao}
            title={nao || undefined}
            onClick={faz}
          >
            {n}
            {nao && <small>{nao}</small>}
          </button>
        ))}
      </div>
      {item.ef && <p className="texto">{item.ef}</p>}
      {(vagas > 0 || !!item.mods?.length) && (
        <div role="group" aria-label="Modificações">
          <div className="sub">
            Modificações {item.mods?.length ?? 0}/{cabemMods(item)}
          </div>
          {item.mods?.map((nome) => {
            const mod = MODIFICACOES.find(({ n }) => n === nome);
            return (
              <div key={nome} className="opt modificacao">
                {mod && <Desenho n={mod.img} />}
                <span className="cresce">
                  <b>{nome}</b>: {mod?.ef}
                </span>
                <button
                  className="x"
                  aria-label={`Tirar ${nome}`}
                  onClick={() => up('mod', (antes) => semMod(antes, i, nome))}
                >
                  ✕
                </button>
              </div>
            );
          })}
          {vagas > 0 && (
            <Dobra t="Pôr uma modificação">
              <p className="fraco miudo">
                Você tem {recursos} Recursos. Fabricar pede 5 PA e um teste de Engenhosidade.
              </p>
              {modsPara(item).map((mod) => {
                const custo = comEconomia(s, 'Modificações', custoDaMod(mod));
                const poeMod = (preco: number) => {
                  up('mod', (antes) => comMod(antes, i, mod.n, preco));
                  toast(`${mod.n} em ${nomeDo(item)}`);
                };
                return (
                  <div key={mod.n} className="opt modificacao">
                    <Desenho n={mod.img} />
                    <span className="cresce">
                      <b>{mod.n}</b>: {mod.ef}
                    </span>
                    <button
                      className="espb largo forte"
                      disabled={recursos < custo}
                      onClick={() => poeMod(custo)}
                    >
                      {custo} Recursos
                    </button>
                    <button className="espb largo" onClick={() => poeMod(0)}>
                      De graça
                    </button>
                  </div>
                );
              })}
            </Dobra>
          )}
        </div>
      )}
      <Dobra t="Mudar os dados do item">
        <label>
          <span className="ml">Nome</span>
          <Texto
            v={item.n}
            on={(n) =>
              muda(i, { n, ...(nomeNoCatalogo(item) ? { cat: nomeNoCatalogo(item) } : {}) })
            }
          />
        </label>
        <div className="mrow">
          <label style={{ flex: 1 }}>
            <span className="ml">Espaços</span>
            <Numero v={item.t} on={(t) => muda(i, { t })} />
          </label>
          <label style={{ flex: 1 }}>
            <span className="ml">Limite de Estresse</span>
            <Numero
              v={item.dm}
              aria-label="Limite de Estresse (0 = sem)"
              on={(dm) => muda(i, { dm, dc: Math.max(0, dm - (item.dm - item.dc)) })}
            />
          </label>
        </div>
        {tipo !== 'arma' && (
          <label className="mlchk">
            <input
              type="checkbox"
              checked={item.pros}
              onChange={(evento) => muda(i, { pros: evento.target.checked })}
            />
            ⚙ É prótese (ocupa uma Região do corpo)
          </label>
        )}
        <label>
          <span className="ml">Efeito</span>
          <Area style={{ minHeight: 60 }} v={item.ef} on={(ef) => muda(i, { ef })} />
        </label>
        <p className="fraco miudo">
          A ficha lê do efeito: "1d6 PE" é dano, "Alc 3" alcance, "Prot +2" Proteção e "5 usos
          (2PA)" usos.
        </p>
      </Dobra>
      <button
        className="mdel"
        onClick={() => {
          tira(i);
          close();
        }}
      >
        ✕ {quebrado(item) ? 'Jogar fora' : 'Remover item'}
      </button>
    </Janela>
  );
}
