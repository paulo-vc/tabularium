import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CRIMES,
  matches,
  money,
  OWN_SECTION,
  priceText,
  SECTIONS,
  slotsText,
  type Item,
  type Library,
} from './book';
import { useSac } from './context';
import { ItemEditor } from './Creations';
import { art } from './look';
import { Damage, NumberInput, Stepper } from './parts';
import { knows, stow } from './rules';
import { ADS, MOTTOS, RULES, SectionArt } from './section-art';

const WANTED = 'Procurados';
type Page =
  | { kind: 'capa' }
  | { kind: 'indice' }
  | { kind: 'avisos' }
  | {
      kind: 'secao';
      section: string;
      first: boolean;
      last: boolean;
      items: readonly Item[];
      crimes: readonly (typeof CRIMES)[number][];
    };

function pagesOf(library: Library): Page[] {
  const own = library.items.filter(({ id }) => library.isOwn(id));
  const pages: Page[] = [{ kind: 'capa' }, { kind: 'indice' }];
  for (const section of [...(own.length ? [OWN_SECTION] : []), ...SECTIONS, WANTED]) {
    const crimes = section === WANTED ? CRIMES : [];
    const items =
      section === OWN_SECTION
        ? own
        : library.items.filter((one) => one.section === section && !library.isOwn(one.id));
    const total = crimes.length + items.length;
    for (let at = 0, first = true; at < total; first = false) {
      const end = at + (first ? 9 : 15);
      pages.push({
        kind: 'secao',
        section,
        first,
        last: end >= total,
        items: items.slice(at, end),
        crimes: crimes.slice(at, end),
      });
      at = end;
    }
  }
  if (pages.length % 2) pages.push({ kind: 'avisos' });
  return pages;
}
const sectionAt = (page: Page | undefined) => (page?.kind === 'secao' ? page.section : '');

/** Se o livro abre em duas páginas: conta a largura dele, e não a da tela. */
function useSpread() {
  const book = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const element = book.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWide(entry.contentRect.width > 872);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [book, wide] as const;
}

/** A loja, num livro de folhear, com o balcão embaixo. */
export function Store() {
  const { character, library, open } = useSac();
  const pages = useMemo(() => pagesOf(library), [library]);
  const [book, wide] = useSpread();
  const [place, setPlace] = useState(0);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const step = wide ? 2 : 1;
  const at = Math.min(wide ? place - (place % 2) : place, pages.length - 1);
  const shown = pages.slice(at, at + step);
  const open_ = shown.map(sectionAt);
  const sections = [...new Set(pages.map(sectionAt).filter(Boolean))];
  const pageOf = (section: string) => pages.findIndex((page) => sectionAt(page) === section);
  const goTo = (page: number) => {
    setQuery('');
    setPlace(page);
  };
  const found = query.trim()
    ? library.items.filter((one) => matches(query, one.name, one.note))
    : null;
  const pick = (item: Item) => setSelected(item.id);
  const item = library.item(selected);
  const half = Math.ceil((found?.length ?? 0) / 2);
  const list = (items: readonly Item[]) => (
    <ul className="lst">
      {items.map((one) => (
        <li key={one.id}>
          <button
            type="button"
            className={one.id === selected ? 'on' : ''}
            aria-pressed={one.id === selected}
            onClick={() => pick(one)}
          >
            <span>{one.name}</span>
            <i />
            {one.damage && (
              <em>
                <Damage text={one.damage} />
              </em>
            )}
            <b>{priceText(one) || '—'}</b>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="lv2">
      <div className="ltp">
        <input
          type="search"
          aria-label="Procurar na loja"
          placeholder="Procurar na loja"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <nav aria-label="Seções da loja">
          {sections.map((section) => (
            <button
              key={section}
              type="button"
              className={!found && open_.includes(section) ? 'on' : ''}
              onClick={() => goTo(pageOf(section))}
            >
              {section}
            </button>
          ))}
        </nav>
        <button type="button" className="bt cmp" onClick={() => open(<ItemEditor kind="arma" />)}>
          Criar produto
        </button>
      </div>
      <div
        className="liv"
        onKeyDown={(event) => {
          const way = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          const next = at + way * step;
          if (way && !found && next >= 0 && next < pages.length) setPlace(next);
        }}
      >
        <button
          type="button"
          aria-label="Página anterior"
          disabled={found !== null || at === 0}
          onClick={() => setPlace(Math.max(0, at - step))}
        >
          ‹
        </button>
        <div className="lsp" ref={book}>
          {found ? (
            found.length === 0 ? (
              <div className="pg">
                <h3 className="ct">Achados</h3>
                <p className="nt">Nada com esse nome na loja.</p>
              </div>
            ) : (
              [found.slice(0, half), found.slice(half)].map((items, index) => (
                <div className="pg" key={index}>
                  <h3 className="ct">Achados</h3>
                  {list(items)}
                </div>
              ))
            )
          ) : (
            shown.map((page, index) => (
              <div
                className={`pg ${page.kind === 'capa' ? 'capa' : ''}`}
                key={`${at + index}-${step}`}
              >
                {page.kind === 'capa' ? (
                  <div>
                    <img src={art('fisico')} alt="" />
                    <h2>Armazém do Oeste</h2>
                    <p>Catálogo de armas, ferramentas, remédios e roupas</p>
                    <p className="rs">Compra-se, vende-se e fia-se nunca</p>
                  </div>
                ) : page.kind === 'indice' ? (
                  <>
                    <h2 className="tl">O que tem na loja</h2>
                    <ol className="idx">
                      {sections.map((section) => (
                        <li key={section}>
                          <button type="button" onClick={() => goTo(pageOf(section))}>
                            <span>{section}</span>
                            <i />
                            <b>{pageOf(section)}</b>
                          </button>
                        </li>
                      ))}
                    </ol>
                    <p className="nt">
                      Preços em réis: o menor e o maior que o lojista aceita. Na primeira compra,
                      com os 200 réis do começo, vale sempre o maior.
                    </p>
                  </>
                ) : page.kind === 'avisos' ? (
                  <>
                    <h2 className="tl">Avisos do balcão</h2>
                    <ul className="avz">
                      {RULES.map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    {page.first ? (
                      <div className="abre">
                        <SectionArt section={page.section} />
                        <div>
                          <h2 className="tl">{page.section}</h2>
                          <p>{MOTTOS[page.section]}</p>
                        </div>
                      </div>
                    ) : (
                      <h3 className="ct">{page.section}</h3>
                    )}
                    {list(page.items)}
                    {page.crimes.length > 0 && (
                      <ul className="lst">
                        {page.crimes.map(([crime, price]) => (
                          <li key={crime} className="linha">
                            <span>{crime}</span>
                            <i />
                            <b>{money(price)}</b>
                          </li>
                        ))}
                      </ul>
                    )}
                    {!page.first && page.last && page.items.length < 9 && (
                      <Ad section={page.section} onPick={pick} />
                    )}
                  </>
                )}
                {page.kind !== 'capa' && <footer>{at + index}</footer>}
              </div>
            ))
          )}
        </div>
        <button
          type="button"
          aria-label="Próxima página"
          disabled={found !== null || at + step >= pages.length}
          onClick={() => setPlace(at + step)}
        >
          ›
        </button>
      </div>
      <section className="blc preto" aria-label="Balcão">
        <div className="bolso">
          <b>Rs {money(character.money)}</b>
          <small>no bolso</small>
        </div>
        {item ? (
          <Counter key={item.id} item={item} />
        ) : (
          <p className="flex-1">Toque num produto para ver os detalhes e comprar.</p>
        )}
      </section>
    </div>
  );
}

function Ad({ section, onPick }: { section: string; onPick: (item: Item) => void }) {
  const { library } = useSac();
  const [name, words] = ADS[section] ?? [];
  const item = library.items.find((one) => one.section === section && one.name === name);
  if (!item?.price) return null;
  return (
    <button type="button" className="recl" onClick={() => onPick(item)}>
      <SectionArt section={section} />
      <span>
        <b>{item.name.replace(/ \(.*/, '')}</b>
        <small>{words}</small>
      </span>
      <strong>
        <small>Rs</small>
        {money(item.price[1])}
      </strong>
    </button>
  );
}

function Counter({ item }: { item: Item }) {
  const { character, sheet, library, update, newId, say, open } = useSac();
  const [low, high] = item.price ?? [0, 0];
  const [price, setPrice] = useState<number>(high);
  const [count, setCount] = useState(1);
  const smile = knows(sheet.abilities, 'sorrisao') && item.section !== 'Raras';
  const total = Math.round(price * count * (smile ? 0.75 : 1) * 100) / 100;
  const take = (label: string, paid: number) => {
    let where = '';
    update(`${label} ${item.name}`, (now) => {
      now.money = Math.round((now.money - paid) * 100) / 100;
      where = stow(now, item, count, newId);
    });
    say(`${where}.`);
  };
  return (
    <>
      <div className="lbi" aria-live="polite">
        <h3>{item.name}</h3>
        <p>
          {[
            item.damage && `Dano: ${item.damage}.`,
            item.range && `Alcance: ${item.range}${item.suggested ? ' (sugerido)' : ''}.`,
            item.text,
            item.note && `${item.note.replace(/\.$/, '')}.`,
            item.slots ? `Ocupa ${slotsText(item)}.` : 'Não ocupa espaço.',
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      </div>
      {item.price && (
        <div className="lbp">
          <label>
            <span className="lb">Preço{low < high && ` (${money(low)} a ${money(high)})`}</span>
            <NumberInput label="Preço" value={price} onChange={setPrice} />
          </label>
          <Stepper label="quantidade" value={count} min={1} max={50} onChange={setCount} />
        </div>
      )}
      <div className="lba">
        {item.price && (
          <button
            type="button"
            className="bt cmp"
            onClick={() => {
              if (total > character.money) {
                say(`Faltam Rs ${money(total - character.money)}.`);
                return;
              }
              take('Comprar', total);
            }}
          >
            Comprar por {money(total)}
          </button>
        )}
        <button type="button" className="bt" onClick={() => take('Pegar', 0)}>
          Pegar de graça
        </button>
        {library.isOwn(item.id) && (
          <button
            type="button"
            className="lk"
            onClick={() => open(<ItemEditor kind="arma" from={item} edit />)}
          >
            Mudar este produto
          </button>
        )}
        {smile && <small>Sorrisão: 25% de desconto já aplicado</small>}
      </div>
    </>
  );
}
