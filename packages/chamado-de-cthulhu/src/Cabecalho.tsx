import { EscolhaDeEpoca } from './TelaDeEpocas';
import { EscolhaDeOcupacao } from './TelaDeOcupacoes';
import { porque, escolheArquivo, leRetrato } from './arquivos';
import { Campo, Figura, Numero, Texto, useFicha } from './ui';

export function Cabecalho() {
  const { s, c, up, open, toast } = useFicha();
  const campo = (chave: 'nome' | 'jog' | 'sexo' | 'res' | 'nas', nome: string, classe = '') => (
    <Campo l={nome} className={classe}>
      <Texto
        v={s[chave]}
        on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
      />
    </Campo>
  );
  const trocaFoto = async () => {
    const arquivo = await escolheArquivo('image/*');
    if (arquivo) {
      try {
        const imagem = await leRetrato(arquivo);
        up('foto', (antes) => ({ ...antes, img: imagem }));
      } catch (erro) {
        toast(porque(erro));
      }
    }
  };
  return (
    <section className="cab">
      <button className="ft" onClick={trocaFoto} aria-label="Trocar a foto" title="Trocar a foto">
        {s.img ? <img src={s.img} alt="" /> : <Figura n="perfil" s={70} />}
      </button>
      <div className="mar">
        <Figura n={c.amb.ic} s={44} />
        <span className="fd">{c.amb.n}</span>
        <small>{c.amb.ano}</small>
        <button className="b s" onClick={() => open(<EscolhaDeEpoca />)}>
          Trocar
        </button>
      </div>
      <div className="cps">
        {campo('nome', 'Nome')}
        <Campo l="Ocupação">
          <button className="cmp" onClick={() => open(<EscolhaDeOcupacao />)}>
            {s.oc || 'Escolher'}
          </button>
        </Campo>
        {campo('jog', 'Jogador')}
        <Campo l="Idade">
          <Numero
            v={s.idade}
            max={120}
            on={(valor) => up('campo idade', (antes) => ({ ...antes, idade: valor }))}
          />
        </Campo>
        {campo('sexo', 'Gênero')}
        {campo('res', 'Residência')}
        {campo('nas', 'Nasceu em')}
      </div>
    </section>
  );
}
