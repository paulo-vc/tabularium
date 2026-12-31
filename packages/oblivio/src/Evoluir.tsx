/* Gastar Evoluções em Habilidades, e a Missão concluída, de Quem Narra. */
import { useState } from 'react';
import {
  aprende,
  comEvolucoes,
  DIFICULDADES,
  escolhasDe,
  escolheDepois,
  ehDaPratica,
  evolui,
  maximoDe,
  quantasTem,
} from './evolucao';
import type { MudaFicha } from './Mestre';
import { GERAIS, PAPEIS } from './papeis';
import { ATRIBUTOS, PONTOS_DE_ATRIBUTO } from './regras';
import type { DaMesa, Habilidade } from './tipos';
import { Conta, Desenho, Dobra, Janela, useFicha, usePalco } from './ui';

/** Na folha: quantas tem, e o que fazer com elas. */
export function Evolucoes() {
  const { s, c, up } = useFicha();
  const { open } = usePalco();
  const tem = s.evol ?? 0;
  const pontos = Math.max(0, c.pontosTotais - c.pontos);
  return (
    <div className="z evolucoes" role="group" aria-label="Evoluções">
      <span className="nome">Evoluções</span>
      <Conta
        l="Evoluções para gastar"
        v={tem}
        on={(v) => up('evol', (a) => comEvolucoes(a, v - (a.evol ?? 0)))}
      />
      <button
        className={`tbtn${tem || (c.pontosTotais > PONTOS_DE_ATRIBUTO && pontos) ? ' forte' : ''}`}
        onClick={() => open(<Evoluir />)}
      >
        {tem ? `Evoluir (${tem})` : 'Evoluir'}
      </button>
    </div>
  );
}

/** Os pontos que o Aumento de Atributo deu, até acabarem. */
export function PontosDeAtributo() {
  const { s, c, up } = useFicha();
  const pontos = c.pontosTotais - c.pontos;
  if (pontos <= 0 || c.pontosTotais === PONTOS_DE_ATRIBUTO) return null;
  return (
    <div className="recebe" role="group" aria-label="Pontos de atributo">
      <b className="tit">
        {pontos} {pontos === 1 ? 'ponto' : 'pontos'} de atributo para distribuir
      </b>
      <div className="duas">
        {ATRIBUTOS.map(([chave, nome, , cor, img]) => (
          <div key={chave} className="attr">
            <Desenho n={img} className="aicon" />
            <span className="nm" style={{ color: cor }}>
              {nome}
            </span>
            <Conta
              l={`${nome}, na evolução`}
              v={s[chave]}
              max={Math.max(s[chave], Math.min(10, s[chave] + pontos))}
              on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function Evoluir() {
  const { s, c, up } = useFicha();
  const { close, toast } = usePalco();
  const tem = s.evol ?? 0;
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const Cartao = ({ hab }: { hab: Habilidade }) => {
    const [nome, texto] = hab;
    const ja = quantasTem(s, nome);
    const maximo = maximoDe(nome);
    const opcoes = escolheDepois(nome) ? [] : escolhasDe(s, nome);
    const escolha = opcoes.includes(escolhas[nome]) ? escolhas[nome] : '';
    return (
      <article className={`evo${ja ? ' on' : ''}`}>
        <b>{nome}</b>
        <p>{texto}</p>
        <div className="linha">
          {opcoes.length > 0 && ja < maximo && (
            <select
              className="cresce"
              aria-label={`${nome}: qual`}
              value={escolha}
              onChange={(evento) => setEscolhas({ ...escolhas, [nome]: evento.target.value })}
            >
              <option value="">qual?</option>
              {opcoes.map((opcao) => (
                <option key={opcao}>{opcao}</option>
              ))}
            </select>
          )}
          {ja > 0 && (
            <span className="fraco">
              {maximo === 1 ? 'Já tem' : `Tem ${ja}${maximo < 9 ? ` de ${maximo}` : ''}`}
            </span>
          )}
          {ja < maximo && (
            <button
              className="tbtn forte"
              aria-label={`Obter: ${nome}`}
              disabled={!tem || (opcoes.length > 0 && !escolha)}
              onClick={() => {
                up('evoluir', (antes) => evolui(antes, hab, escolha));
                toast(`${nome}: obtida`);
              }}
            >
              Obter
            </button>
          )}
        </div>
      </article>
    );
  };
  return (
    <Janela
      t="Evoluir"
      w={900}
      pe={
        <button className="tbtn forte" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="linha evoluir">
        <span className="cresce">
          Você tem <b className={tem ? 'badge' : ''}>{tem}</b>{' '}
          {tem === 1 ? 'Evolução' : 'Evoluções'}. Cada uma vira uma Habilidade.
        </span>
        <span className="fraco">Concluiu uma Missão?</span>
        {DIFICULDADES.map(([nome, quantas]) => (
          <button
            key={nome}
            className="espb largo"
            onClick={() => up('evol', (antes) => comEvolucoes(antes, quantas))}
          >
            {nome} +{quantas}
          </button>
        ))}
      </div>
      <PontosDeAtributo />
      <div className="sub">Únicas de {c.papel.n}</div>
      <div className="evos">{c.papel.un.map((hab) => Cartao({ hab }))}</div>
      <div className="sub">Gerais</div>
      <div className="evos">
        {GERAIS.filter(([nome]) => !ehDaPratica(nome)).map((hab) => Cartao({ hab }))}
      </div>
      <Dobra t="Aprender com a Prática: a Habilidade de alguém que esteve com você na última Missão">
        {PAPEIS.filter(({ k }) => k !== c.papel.k).map(({ k, n, cor, un }) => (
          <div key={k} className="linha">
            <span style={{ color: cor }}>{n}:</span>
            {un.map((hab) => (
              <button
                key={hab[0]}
                className="espb largo"
                title={hab[1]}
                disabled={!tem || quantasTem(s, hab[0]) > 0}
                onClick={() => {
                  up('evoluir', (antes) => aprende(antes, hab));
                  toast(`${hab[0]}: aprendida`);
                }}
              >
                {hab[0]}
              </button>
            ))}
          </div>
        ))}
      </Dobra>
    </Janela>
  );
}

/** A Missão acabou: cada um de quem joga recebe as Evoluções. */
export function MissaoConcluida({
  fichas,
  aoMudarFicha,
}: {
  fichas: DaMesa[];
  aoMudarFicha: MudaFicha;
}) {
  const { close, toast } = usePalco();
  const [fora, setFora] = useState<string[]>([]);
  const vao = fichas.filter(({ id }) => !fora.includes(id));
  return (
    <Janela t="Missão concluída">
      <p className="texto">
        Cada um recebe 1 Evolução, mais o nível de dificuldade da Missão. Elas aparecem na folha,
        para gastar em Habilidades.
      </p>
      {fichas.length ? (
        <div className="linha" role="group" aria-label="Quem recebe">
          {fichas.map(({ id, f }) => {
            const vai = !fora.includes(id);
            return (
              <button
                key={id}
                className={`espb largo${vai ? ' on' : ''}`}
                aria-pressed={vai}
                onClick={() => setFora(vai ? [...fora, id] : fora.filter((cada) => cada !== id))}
              >
                {f.nome || 'Sem nome'}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="texto warn">
          Ninguém na mesa agora. Com a sessão aberta, dá para entregar daqui; sem ela, cada um soma
          na própria folha, em Evoluir.
        </p>
      )}
      {DIFICULDADES.map(([nome, quantas]) => (
        <button
          key={nome}
          className="mbig"
          disabled={!vao.length}
          onClick={() => {
            for (const { id, f } of vao) aoMudarFicha(id, comEvolucoes(f, quantas));
            toast(
              `${quantas} Evoluções para ${vao.length === 1 ? vao[0].f.nome || 'a Persona' : `${vao.length} Personas`}`,
            );
            close();
          }}
        >
          {nome}: {quantas} Evoluções
        </button>
      ))}
    </Janela>
  );
}
