import { useRef } from 'react';
import { leRetrato, porque } from './arquivos';
import { MOTIVACOES, PAPEIS } from './papeis';
import { arteDe } from './imagens';
import { caido } from './regras';
import { desenhoDoTema, temaDe } from './temas';
import { Campo, Cartao, Desenho, Texto, useFicha, usePalco } from './ui';

export function Persona() {
  const { s, c, up } = useFicha();
  const { toast } = usePalco();
  const arquivo = useRef<HTMLInputElement>(null);
  const tema = temaDe(s.tema);
  const desenho = desenhoDoTema(tema);
  const campo = (chave: 'nome' | 'jogador' | 'motivacao') => ({
    v: s[chave],
    on: (valor: string) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor })),
  });
  const letra = s.nome.trim().charAt(0).toUpperCase();
  return (
    <Cartao t="Persona">
      <div className="z">
        <div className="portwrap">
          <button
            className={`portrait${caido(s) ? ' dead' : ''}`}
            title="Trocar o retrato"
            aria-label="Trocar o retrato"
            style={s.portrait ? { backgroundImage: `url("${s.portrait}")` } : undefined}
            onClick={() => arquivo.current?.click()}
          >
            {!s.portrait && <img className="arteDoRetrato" src={arteDe(s.papel)} alt="" />}
          </button>
          {desenho && tema.img?.startsWith('sym_') && (
            <img className="i-themecrest" src={desenho} alt="" />
          )}
          {desenho && <img className="i-themeemblem" src={desenho} alt="" />}
        </div>
        <input
          ref={arquivo}
          type="file"
          accept="image/*"
          hidden
          onChange={(evento) => {
            const [foto] = evento.target.files ?? [];
            evento.target.value = '';
            if (!foto) return;
            leRetrato(foto).then(
              (portrait) => up('retrato', (antes) => ({ ...antes, portrait })),
              (erro: unknown) => toast(porque(erro)),
            );
          }}
        />
        <div className="grid" style={{ gap: 7 }}>
          <Campo l="Nome">
            <span className="nomerow">
              {letra && <span className="namecap">{letra}</span>}
              <Texto {...campo('nome')} />
            </span>
          </Campo>
          <Campo l="Jogador">
            <Texto {...campo('jogador')} />
          </Campo>
          <Campo l="Motivação">
            <Texto
              {...campo('motivacao')}
              list="obl-motivacoes"
              placeholder="o que move sua Persona"
            />
          </Campo>
          <datalist id="obl-motivacoes">
            {MOTIVACOES.map(([nome]) => (
              <option key={nome} value={nome} />
            ))}
          </datalist>
          <div>
            <Campo l="Papel">
              <select
                value={s.papel}
                onChange={(evento) => {
                  const { value } = evento.target;
                  up('papel', (antes) => ({ ...antes, papel: value }));
                }}
              >
                {PAPEIS.map(({ k, n }) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            </Campo>
            <Desenho n={c.papel.img} className="simbolo" />
          </div>
        </div>
      </div>
    </Cartao>
  );
}
