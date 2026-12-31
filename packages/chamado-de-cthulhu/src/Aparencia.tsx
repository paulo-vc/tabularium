import type { ReactNode } from 'react';
import type { Tema } from './tipos';
import { useState } from 'react';
import { porque, escolheArquivo, leFundo } from './arquivos';
import { FUNDOS } from './fundos';
import {
  AMOSTRA,
  CORES,
  DETALHES,
  ESTILOS,
  LETRAS_DE_TEXTO,
  LETRAS_DE_TITULO,
  MOLDURAS,
  NOMES_DE_FUNDO,
  PADRAO,
  PARTES,
  partesVisiveis,
  temaDaEpoca,
} from './temas';
import { BotaoIcone, Campo, Janela, Texto, useFicha } from './ui';

const ABAS: readonly (readonly [string, string])[] = [
  ['est', 'Estilo'],
  ['cor', 'Cores'],
  ['fun', 'Fundo'],
  ['let', 'Letras'],
  ['par', 'Partes'],
  ['meu', 'Meus temas'],
];

export function Aparencia() {
  const { s, c, up, close, hb, setHb, toast } = useFicha();
  const [aba, setAba] = useState<string>('est');
  const [nome, setNome] = useState('');
  const base = temaDaEpoca(c.amb);
  const tema = s.tm;
  const muda = (parte: Partial<Tema>) =>
    up('campo tema', (antes) => {
      const cheios = Object.entries({ ...antes.tm, ...parte }).filter(
        ([, valor]) => valor !== undefined && valor !== '',
      );
      return { ...antes, tm: Object.fromEntries(cheios) as Tema };
    });
  const fundo = tema.fun ?? base.fun;
  const estilo = tema.sk ?? ESTILOS[0][0];
  const ordem = partesVisiveis({ ord: tema.ord });
  const escondidas = tema.esc ?? [];
  const tirados = tema.det ?? [];
  const regua = (nome: string, chave: keyof Tema, valor: number, menor: number, maior: number) => (
    <Campo l={`${nome}: ${valor}`}>
      <input
        type="range"
        min={menor}
        max={maior}
        value={valor}
        aria-label={nome}
        onChange={(evento) => muda({ [chave]: +evento.target.value })}
      />
    </Campo>
  );
  const escolha = (
    nome: string,
    opcoes: readonly (readonly [string, string])[],
    atual: string,
    aoEscolher: (valor: string) => void,
  ) => (
    <div>
      <p className="lab">{nome}</p>
      <div className="flex flex-wrap gap-1.5">
        {opcoes.map(([chave, nome]) => (
          <button
            key={chave}
            className={`b s${atual === chave ? ' sel' : ''}`}
            aria-pressed={atual === chave}
            onClick={() => aoEscolher(chave)}
          >
            {nome}
          </button>
        ))}
      </div>
    </div>
  );
  const alterna = (lista: string[], valor: string) => {
    const nova = lista.includes(valor) ? lista.filter((item) => item !== valor) : [...lista, valor];
    if (nova.length) {
      return nova;
    } else {
      return undefined;
    }
  };
  const sobe = (onde: number, passo: number) => {
    const nova = [...ordem];
    const [parte] = nova.splice(onde, 1);
    nova.splice(onde + passo, 0, parte);
    muda({ ord: nova });
  };
  const meus = hb.tem ?? [];
  const abas: Record<string, ReactNode> = {
    est: (
      <>
        <div className="grid gap-1.5">
          {ESTILOS.map(([chave, nome, resumo, tema]) => (
            <button
              key={chave}
              className={`opt est${estilo === chave ? ' sel' : ''}`}
              aria-pressed={estilo === chave}
              onClick={() =>
                up('estilo', (antes) => ({
                  ...antes,
                  tm:
                    chave === ESTILOS[0][0] && !Object.keys(tema).length
                      ? {}
                      : {
                          ...tema,
                          sk: chave,
                          ...(antes.tm.fi ? { fi: antes.tm.fi } : {}),
                          ...(antes.tm.ord ? { ord: antes.tm.ord } : {}),
                          ...(antes.tm.esc ? { esc: antes.tm.esc } : {}),
                          ...(antes.tm.car ? { car: antes.tm.car } : {}),
                          ...(antes.tm.tam ? { tam: antes.tm.tam } : {}),
                        },
                }))
              }
            >
              <i
                style={{
                  background: `linear-gradient(135deg,hsl(${tema.h ?? base.h} ${tema.s ?? base.s}% 18%) 55%,${tema.ac ?? base.ac} 55%)`,
                }}
              />
              <span>
                <b style={{ fontFamily: `'${tema.ft ?? base.tit}'`, fontWeight: 400 }}>{nome}</b>
                <span className="block dim2 text-[.9rem]">{resumo}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="dim text-[.88rem] mt-2">
          Depois de escolher, dá para mudar cada parte nas outras abas.
        </p>
      </>
    ),
    cor: (
      <>
        <div>
          <p className="lab">Cores prontas</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              className={`b s${tema.h === undefined ? ' sel' : ''}`}
              onClick={() => muda({ h: undefined, s: undefined, ac: undefined })}
            >
              {base.n}
            </button>
            {CORES.map(([nome, matiz, forca, cor]) => (
              <button
                key={nome}
                className={`b s${tema.h === matiz && tema.ac === cor ? ' sel' : ''}`}
                onClick={() => muda({ h: matiz, s: forca, ac: cor })}
              >
                <span
                  style={{
                    width: 22,
                    height: 14,
                    background: `linear-gradient(90deg,hsl(${matiz} ${forca}% 24%) 60%,${cor} 60%)`,
                  }}
                />
                {nome}
              </button>
            ))}
          </div>
        </div>
        {regua('Cor de fundo', 'h', tema.h ?? base.h, 0, 360)}
        {regua('Força da cor', 's', tema.s ?? base.s, 0, 90)}
        {regua('Claridade', 'cl', tema.cl ?? PADRAO.cl, 3, 14)}
        <Campo l="Cor dos detalhes">
          <input
            type="color"
            value={tema.ac ?? base.ac}
            onChange={(evento) => muda({ ac: evento.target.value })}
            style={{ padding: 3 }}
          />
        </Campo>
      </>
    ),
    fun: (
      <>
        <div className="fus">
          {NOMES_DE_FUNDO.map((item) => (
            <button
              key={item}
              className={!tema.fi && fundo === item ? 'sel' : ''}
              aria-pressed={!tema.fi && fundo === item}
              aria-label={item === 'nada' ? 'Sem desenho' : `Desenho ${item}`}
              onClick={() => muda({ fun: item, fi: undefined })}
            >
              <i style={{ background: FUNDOS[item], backgroundSize: 'auto 60px' }} />
              {item === 'nada' && 'Liso'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            className={`b s${tema.fi ? ' sel' : ''}`}
            onClick={async () => {
              const arquivo = await escolheArquivo('image/*');
              if (arquivo) {
                try {
                  muda({ fi: await leFundo(arquivo) });
                } catch (erro) {
                  toast(porque(erro));
                }
              }
            }}
          >
            {tema.fi ? 'Trocar minha imagem' : 'Usar uma imagem minha'}
          </button>
          {tema.fi && (
            <button className="b s g" onClick={() => muda({ fi: undefined })}>
              Tirar
            </button>
          )}
        </div>
        {regua('Força do fundo', 'op', tema.op ?? (tema.fi ? 35 : PADRAO.op), 0, 90)}
      </>
    ),
    let: (
      <>
        <div>
          <p className="lab">Letra dos títulos</p>
          <div className="flex flex-wrap gap-1.5">
            {LETRAS_DE_TITULO.map((item) => (
              <button
                key={item}
                className={`b s${(tema.ft ?? base.tit) === item ? ' sel' : ''}`}
                style={{ fontFamily: `'${item}'`, fontWeight: 400, fontSize: '1.05rem' }}
                onClick={() => muda({ ft: item })}
              >
                {AMOSTRA}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="lab">Letra dos textos</p>
          <div className="flex flex-wrap gap-1.5">
            {LETRAS_DE_TEXTO.map(([letra, nome]) => (
              <button
                key={letra}
                className={`b s${(tema.fb ?? PADRAO.fb) === letra ? ' sel' : ''}`}
                style={{ fontFamily: `'${letra}'` }}
                onClick={() => muda({ fb: letra })}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
        {regua('Tamanho da letra (%)', 'tam', tema.tam ?? 100, 85, 130)}
      </>
    ),
    par: (
      <>
        <div>
          <p className="lab">Ordem da página principal</p>
          <div className="grid gap-1.5">
            {ordem.map((pessoa, i) => (
              <div
                key={pessoa}
                className={`flex items-center gap-1.5 cd !py-1${escondidas.includes(pessoa) ? ' opacity-50' : ''}`}
              >
                <span className="flex-1">{PARTES.find((parte) => parte[0] === pessoa)?.[1]}</span>
                <button
                  className="b s"
                  aria-label={`Subir ${pessoa}`}
                  disabled={!i}
                  onClick={() => sobe(i, -1)}
                >
                  ↑
                </button>
                <button
                  className="b s"
                  aria-label={`Descer ${pessoa}`}
                  disabled={i === ordem.length - 1}
                  onClick={() => sobe(i, 1)}
                >
                  ↓
                </button>
                <button className="b s" onClick={() => muda({ esc: alterna(escondidas, pessoa) })}>
                  {escondidas.includes(pessoa) ? 'Mostrar' : 'Esconder'}
                </button>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="lab">Mostrar</p>
          <div className="flex flex-wrap gap-1.5">
            {DETALHES.map(([chave, nome]) => (
              <button
                key={chave}
                className={`b s${tirados.includes(chave) ? '' : ' sel'}`}
                aria-pressed={!tirados.includes(chave)}
                onClick={() => muda({ det: alterna(tirados, chave) })}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
        {escolha(
          'Barras',
          [
            ['', 'Com brilho'],
            ['s', 'Em blocos'],
            ['f', 'Finas'],
            ['l', 'Lisas'],
          ],
          tema.ba ?? '',
          (valor) => muda({ ba: valor || undefined }),
        )}
        {escolha(
          'Espaço',
          [
            ['c', 'Apertado'],
            ['', 'Normal'],
            ['f', 'Folgado'],
          ],
          tema.den ?? '',
          (valor) => muda({ den: valor || undefined }),
        )}
        {escolha('Foto', MOLDURAS, tema.mol ?? '', (valor) => muda({ mol: valor || undefined }))}
        {regua('Cantos arredondados', 'cr', tema.cr ?? 0, 0, 18)}
        {escolha(
          'Símbolos das barras',
          [
            ['', 'Coloridos'],
            ['li', 'De uma cor só'],
          ],
          tema.ic ?? '',
          (valor) => muda({ ic: valor === 'li' ? 'li' : undefined }),
        )}
      </>
    ),
    meu: (
      <>
        <div className="flex gap-1.5">
          <Texto aria-label="Nome do tema" placeholder="Nome do tema" v={nome} on={setNome} />
          <button
            className="b p"
            disabled={!nome.trim()}
            onClick={() => {
              const { fi, ...resto } = tema;
              setHb((mesa) => ({
                ...mesa,
                tem: [
                  { n: nome.trim(), tm: resto },
                  ...(mesa.tem ?? []).filter((tema) => tema.n !== nome.trim()),
                ],
              }));
              setNome('');
              toast('Tema guardado');
            }}
          >
            Guardar este
          </button>
        </div>
        {meus.map((tema) => (
          <div key={tema.n} className="flex items-center gap-1.5">
            <button
              className="opt est flex-1"
              onClick={() =>
                up('estilo', (antes) => ({
                  ...antes,
                  tm: { ...tema.tm, ...(antes.tm.fi ? { fi: antes.tm.fi } : {}) },
                }))
              }
            >
              <i
                style={{
                  background: `linear-gradient(135deg,hsl(${tema.tm.h ?? base.h} ${tema.tm.s ?? base.s}% 18%) 55%,${tema.tm.ac ?? base.ac} 55%)`,
                }}
              />
              <b>{tema.n}</b>
            </button>
            <BotaoIcone
              n="x"
              t={`Apagar ${tema.n}`}
              on={() =>
                setHb((mesa) => ({
                  ...mesa,
                  tem: (mesa.tem ?? []).filter((tema2) => tema2.n !== tema.n),
                }))
              }
            />
          </div>
        ))}
        {!meus.length && (
          <p className="dim">Guarde o que montou para usar em outra ficha deste aparelho.</p>
        )}
      </>
    ),
  };
  return (
    <Janela
      t="Aparência"
      w={440}
      foot={
        <>
          <button
            className="b mr-auto"
            onClick={() => up('estilo', (antes) => ({ ...antes, tm: {} }))}
          >
            Voltar ao original
          </button>
          <button className="b p" onClick={close}>
            Pronto
          </button>
        </>
      }
    >
      <div className="tmm">
        <nav className="flex flex-wrap gap-1.5 mb-4" aria-label="Partes da aparência">
          {ABAS.map(([chave, nome]) => (
            <button
              key={chave}
              className={`b s${aba === chave ? ' sel' : ''}`}
              aria-current={aba === chave}
              onClick={() => setAba(chave)}
            >
              {nome}
            </button>
          ))}
        </nav>
        <div className="grid gap-4">{abas[aba]}</div>
      </div>
    </Janela>
  );
}
