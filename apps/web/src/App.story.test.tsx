import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { noteEditor, writeNote } from './testing/note-editor';

let db: TabulaDatabase;
let services: Services;
let campaignId: string;

beforeEach(async () => {
  db = new TabulaDatabase(`ui-historia-${crypto.randomUUID()}`);
  services = createServices(db);
  const campaign = await services.campaigns.create({
    name: 'A Mina Perdida',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });
  campaignId = campaign.id;
});

afterEach(async () => {
  // Um aviso ainda na tela apareceria também no teste seguinte.
  toast.dismiss();
  cleanup();
  db.close();
  await db.delete();
});

async function openStory(part: 'Escrever' | 'Canvas' | 'Grafo' | 'Colunas') {
  window.location.hash = `#/campanhas/${campaignId}`;
  const user = userEvent.setup();
  render(<App services={services} />);
  await user.click(await screen.findByRole('link', { name: 'História' }));
  await user.click(await screen.findByRole('tab', { name: part }));
  return user;
}

async function createNote(title: string, body = '') {
  const created = await services.story.create(campaignId, { title });
  if (!created.ok) throw new Error(created.error.message);
  if (body) await services.story.update(campaignId, created.value.id, { body });
  return created.value.id;
}

const cards = (column: string) =>
  within(screen.getByRole('list', { name: `Cartões de ${column}` }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);

describe('colunas da história', () => {
  it('cria cartões em sequência, move pelo menu e tira do quadro sem apagar a nota', async () => {
    const user = await openStory('Colunas');
    await user.click(await screen.findByRole('button', { name: 'Novo cartão em Ideias' }));
    await user.keyboard('A capela{Enter}');
    await waitFor(() => expect(cards('Ideias')).toEqual(['A capela']));
    await user.keyboard('O rádio{Enter}{Escape}');
    await waitFor(() => expect(cards('Ideias')).toEqual(['A capela', 'O rádio']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Subir' }));
    await waitFor(() => expect(cards('Ideias')).toEqual(['O rádio', 'A capela']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Para Em jogo' }));
    await waitFor(() => expect(cards('Em jogo')).toEqual(['O rádio']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: /Tirar das colunas/ }));
    await waitFor(() => expect(cards('Em jogo')).toEqual([]));
    await user.click(screen.getByRole('tab', { name: 'Escrever' }));
    expect(await screen.findByRole('button', { name: 'O rádio' })).toBeInTheDocument();
  });

  it('um título que já está fora do quadro traz a nota; repetido no quadro, avisa', async () => {
    await createNote('Dona Marta', 'Viu a luz na mina.');
    const user = await openStory('Colunas');
    await user.click(await screen.findByRole('button', { name: 'Novo cartão em Preparar' }));
    await user.keyboard('dona marta{Enter}');
    await waitFor(() => expect(cards('Preparar')).toEqual(['Dona Marta']));
    await user.keyboard('Dona Marta{Enter}');
    expect(await screen.findByText(/Já existe uma nota chamada/)).toBeInTheDocument();
    expect(await services.story.list(campaignId)).toHaveLength(1);
  });

  it('o cartão abre a nota, e o que se escreve fica gravado ao fechar', async () => {
    await services.story.create(campaignId, { title: 'A capela', column: 'ideias' });
    const user = await openStory('Colunas');
    await user.click(await screen.findByRole('button', { name: 'A capela' }));
    const dialog = await screen.findByRole('dialog', { name: 'A capela' });
    writeNote(await within(dialog).findByLabelText('Texto'), 'O sino toca sozinho.');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.body).toBe('O sino toca sozinho.'),
    );
  });

  it('colunas: cria, renomeia, muda de lugar e apaga mantendo as notas', async () => {
    await services.story.create(campaignId, { title: 'A capela', column: 'ideias' });
    const user = await openStory('Colunas');
    await user.click(await screen.findByRole('button', { name: 'Nova coluna' }));
    await user.keyboard('Ganchos{Enter}');
    const names = () => screen.getAllByRole('list', { name: /Cartões de/ }).map((l) => l.ariaLabel);
    await screen.findByRole('list', { name: 'Cartões de Ganchos' });

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Ideias' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Renomear' }));
    const input = await screen.findByRole('textbox', { name: 'Nome da coluna' });
    await user.clear(input);
    await user.type(input, 'Baú{Enter}');
    await screen.findByRole('list', { name: 'Cartões de Baú' });

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Baú' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Mover para a direita' }));
    await waitFor(() =>
      expect(names().slice(0, 2)).toEqual(['Cartões de Preparar', 'Cartões de Baú']),
    );

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Baú' }));
    await user.click(await screen.findByRole('menuitem', { name: /as notas ficam/ }));
    await waitFor(() => expect(names()).not.toContain('Cartões de Baú'));
    await waitFor(async () => {
      const [note] = await services.story.list(campaignId);
      expect(note).toMatchObject({ title: 'A capela' });
      expect(note).not.toHaveProperty('place');
    });
  });
});

describe('notas da história', () => {
  it('liga notas, cria a que falta pela ligação e mostra quem cita', async () => {
    await createNote('A capela', 'Guardada por [[Dona Marta]].');
    const user = await openStory('Escrever');
    const note = await screen.findByRole('article', { name: 'A capela' });
    await within(note).findByLabelText('Texto');
    await user.click(await within(note).findByText('Dona Marta'));

    // Criada e aberta, com o cursor no título.
    const created = await screen.findByRole('article', { name: 'Dona Marta' });
    expect(within(created).getByLabelText('Título')).toHaveFocus();
    writeNote(await within(created).findByLabelText('Texto'), 'Zeladora.');
    const citing = await within(created).findByRole('region', { name: 'Citada em' });
    await user.click(within(citing).getByRole('button', { name: /^A capela/ }));
    expect(await screen.findByRole('article', { name: 'A capela' })).toBeInTheDocument();
  });

  it('trocar o título acompanha as ligações; um título repetido não vale', async () => {
    await createNote('A capela', 'Guardada por [[Marta|ela]] e [[marta]].');
    await createNote('Marta');
    const user = await openStory('Escrever');
    await user.click(await screen.findByRole('button', { name: 'Marta' }));
    const marta = await screen.findByRole('article', { name: 'Marta' });
    const title = within(marta).getByLabelText('Título');
    await user.clear(title);
    await user.type(title, 'Dona Marta');
    await user.tab();
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.body).toBe(
        'Guardada por [[Dona Marta|ela]] e [[Dona Marta]].',
      ),
    );

    await user.clear(title);
    await user.type(title, 'a capela');
    await user.tab();
    expect(await screen.findByText(/Já existe uma nota chamada/)).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveValue('Dona Marta'));
  });

  it('liga pela lista de sugestões e apaga com confirmação', async () => {
    await createNote('A capela');
    await createNote('Dona Marta');
    const user = await openStory('Escrever');
    const text = await screen.findByLabelText('Texto');
    writeNote(text, 'Ver ');
    await user.click(screen.getByRole('button', { name: 'Ligar' }));
    await user.click(await screen.findByRole('option', { name: /Dona Marta/ }));
    expect(noteEditor(text).state.doc.toString()).toBe('Ver [[Dona Marta]]');

    await user.click(screen.getByRole('button', { name: 'Apagar A capela' }));
    const confirm = await screen.findByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Apagar' }));
    await waitFor(async () =>
      expect((await services.story.list(campaignId)).map((n) => n.title)).toEqual(['Dona Marta']),
    );
  });

  it('marca a tarefa pela caixa, e o texto guarda a marca', async () => {
    await createNote('Sessão 1', '- [ ] Separar o mapa');
    const user = await openStory('Escrever');
    await user.click(await screen.findByRole('checkbox', { name: 'Feito' }));
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.body).toBe('- [x] Separar o mapa'),
    );
  });

  it('liga com um toque uma menção que estava só escrita', async () => {
    await createNote('Dona Marta');
    await createNote('A capela', 'A chave é da dona Marta.');
    const user = await openStory('Escrever');
    await user.click(await screen.findByRole('button', { name: 'Dona Marta' }));
    const mentions = await screen.findByRole('region', { name: 'Mencionada sem ligação' });
    await user.click(within(mentions).getByRole('button', { name: 'Ligar em A capela' }));
    expect(await screen.findByRole('region', { name: 'Citada em' })).toBeInTheDocument();
    const chapel = (await services.story.list(campaignId)).find((n) => n.title === 'A capela');
    expect(chapel?.body).toBe('A chave é da [[Dona Marta|dona Marta]].');
  });

  it('uma tag filtra as notas, e a busca mostra o trecho encontrado', async () => {
    await createNote('A capela', 'O sino toca. #mina');
    await createNote('Dona Marta', 'Guarda uma chave.');
    const user = await openStory('Escrever');
    const index = await screen.findByRole('navigation', { name: 'Índice da história' });
    await user.click(within(index).getByRole('button', { name: '#mina 1' }));
    await waitFor(() =>
      expect(within(index).queryByRole('button', { name: /^Dona Marta/ })).not.toBeInTheDocument(),
    );
    const search = within(index).getByLabelText('Buscar nas notas');
    expect(search).toHaveValue('#mina');
    await user.clear(search);
    await user.type(search, 'chave');
    expect(
      await within(index).findByRole('button', { name: /Dona Marta.*Guarda uma chave/ }),
    ).toBeInTheDocument();
  });

  it('Ctrl+O acha uma nota pelo nome ou cria a que falta; voltar leva à de antes', async () => {
    await createNote('A capela');
    await createNote('Dona Marta');
    const user = await openStory('Canvas');
    await user.keyboard('{Control>}o{/Control}');
    await user.type(await screen.findByRole('combobox', { name: 'Nome da nota' }), 'marta{Enter}');
    expect(await screen.findByRole('article', { name: 'Dona Marta' })).toBeInTheDocument();
    await user.keyboard('{Control>}o{/Control}');
    await user.type(await screen.findByRole('combobox', { name: 'Nome da nota' }), 'O rádio');
    await user.click(await screen.findByRole('option', { name: 'Criar "O rádio"' }));
    expect(await screen.findByRole('article', { name: 'O rádio' })).toBeInTheDocument();
    window.history.back();
    expect(await screen.findByRole('article', { name: 'Dona Marta' })).toBeInTheDocument();
  });

  it('o grafo mostra as notas, as que faltam e o que se liga', async () => {
    await createNote('A capela', 'Guardada por [[Dona Marta]]. Ver [[O rádio]].');
    await createNote('Dona Marta');
    const user = await openStory('Grafo');
    const graph = await screen.findByRole('region', { name: 'Grafo da história' });
    expect(within(graph).getByRole('button', { name: 'Criar O rádio' })).toBeInTheDocument();
    await user.click(within(graph).getByRole('button', { name: /^Dona Marta/ }));
    expect(await screen.findByRole('dialog', { name: 'Dona Marta' })).toBeInTheDocument();
  });

  it('excluir a campanha apaga a história dela', async () => {
    await createNote('A capela');
    await services.campaigns.delete(campaignId);
    expect(await services.story.list(campaignId)).toEqual([]);
  });
});

describe('capítulos', () => {
  const scenes = (chapter: string) =>
    within(screen.getByRole('list', { name: `Cenas de ${chapter}` }))
      .queryAllByRole('listitem')
      .map((item) => item.textContent);

  it('cria o capítulo e as cenas, muda a ordem e lê tudo de uma vez', async () => {
    const user = await openStory('Escrever');
    await user.click(await screen.findByRole('button', { name: 'Primeiro capítulo' }));
    await user.keyboard('A chegada{Enter}');
    await user.click(await screen.findByRole('button', { name: 'Nova cena em A chegada' }));
    await user.keyboard('O sino{Enter}');
    await waitFor(() => expect(scenes('A chegada')).toEqual(['O sino']));
    await user.keyboard('A pensão{Enter}{Escape}');
    await waitFor(() => expect(scenes('A chegada')).toEqual(['O sino', 'A pensão']));

    await user.click(screen.getByRole('button', { name: 'Mover A pensão' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Subir' }));
    await waitFor(() => expect(scenes('A chegada')).toEqual(['A pensão', 'O sino']));

    const [inn] = await services.story.list(campaignId);
    expect(inn).toMatchObject({ title: 'A pensão', category: 'Cena' });
    await services.story.update(campaignId, inn?.id ?? '', { body: 'Cheira a sopa.' });
    await user.click(screen.getByRole('button', { name: 'A chegada' }));
    const chapter = await screen.findByRole('article', { name: 'A chegada' });
    expect(await within(chapter).findByText('Cheira a sopa.')).toBeInTheDocument();
    expect(within(chapter).getByText(/2 notas · 3 palavras/)).toBeInTheDocument();
  });

  it('leva uma nota solta para o capítulo, e apagar o capítulo mantém a nota', async () => {
    await createNote('Dona Marta');
    await services.story.addChapter(campaignId, 'A chegada');
    const user = await openStory('Escrever');
    await user.click(await screen.findByRole('button', { name: 'Mover Dona Marta' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Para A chegada' }));
    await waitFor(() => expect(scenes('A chegada')).toEqual(['Dona Marta']));

    await user.click(screen.getByRole('button', { name: 'Opções do capítulo A chegada' }));
    await user.click(await screen.findByRole('menuitem', { name: /as notas ficam/ }));
    const loose = await screen.findByRole('region', { name: 'Fora dos capítulos' });
    expect(await within(loose).findByRole('button', { name: 'Dona Marta' })).toBeInTheDocument();
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]).not.toHaveProperty('chapter'),
    );
  });

  it('começa de um modelo e formata o trecho selecionado', async () => {
    await createNote('Dona Marta');
    const user = await openStory('Escrever');
    const text = await screen.findByLabelText('Texto');
    await user.click(screen.getByRole('button', { name: 'Pessoa' }));
    expect(noteEditor(text).state.doc.toString()).toMatch(/^## Aparência e jeito\n/);
    expect(screen.getByLabelText('Tipo')).toHaveValue('Pessoa');

    writeNote(text, 'Sabe do rádio', 0);
    noteEditor(text).dispatch({ selection: { anchor: 8, head: 13 } });
    await user.click(screen.getByRole('button', { name: 'Negrito' }));
    expect(noteEditor(text).state.doc.toString()).toBe('Sabe do **rádio**');
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]).toMatchObject({
        body: 'Sabe do **rádio**',
        category: 'Pessoa',
      }),
    );
  });
});

describe('canvas da história', () => {
  const canvasCards = () =>
    within(screen.getByRole('list', { name: 'Cartões do canvas' })).queryAllByRole('listitem');

  it('cria um cartão já aberto para escrever e traz uma nota que existe', async () => {
    await createNote('Dona Marta');
    const user = await openStory('Canvas');
    await user.click(await screen.findByRole('button', { name: 'Cartão' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Pista' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nova pista' });
    expect(within(dialog).getByLabelText('Tipo')).toHaveValue('Pista');
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'Trazer nota' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Dona Marta' }));
    await waitFor(() => expect(canvasCards()).toHaveLength(2));
    // O cartão trazido não cobre o que já estava lá.
    const spots = (await services.story.list(campaignId)).map((note) => note.spot);
    expect(spots[0]).not.toEqual(spots[1]);
  });

  it('liga dois cartões, escreve no fio e o corta', async () => {
    await services.story.create(campaignId, { title: 'A capela', spot: { x: 0, y: 0 } });
    await services.story.create(campaignId, { title: 'O rádio', spot: { x: 400, y: 0 } });
    const user = await openStory('Canvas');
    await user.click(await screen.findByRole('button', { name: 'Ligar com fio' }));
    await user.click(screen.getByRole('button', { name: 'A capela' }));
    expect(screen.getByRole('status')).toHaveTextContent('se liga a "A capela"');
    await user.click(screen.getByRole('button', { name: 'O rádio' }));
    await user.type(await screen.findByLabelText('O que liga os dois'), 'escondido atrás do altar');
    await user.keyboard('{Enter}');
    expect(
      await screen.findByRole('button', { name: 'escondido atrás do altar' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fio entre A capela e O rádio' }));
    await user.click(await screen.findByRole('button', { name: 'Cortar o fio' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Fio entre/ })).not.toBeInTheDocument(),
    );
  });

  it('move o cartão pelas setas e o tira do canvas sem apagar a nota', async () => {
    await services.story.create(campaignId, { title: 'A capela', spot: { x: 0, y: 0 } });
    const user = await openStory('Canvas');
    (await screen.findByRole('button', { name: 'A capela' })).focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.spot).toEqual({ x: 20, y: 0 }),
    );
    await user.click(screen.getByRole('button', { name: 'Opções de A capela' }));
    await user.click(await screen.findByRole('menuitem', { name: /Tirar do canvas/ }));
    expect(await screen.findByText('Canvas vazio')).toBeInTheDocument();
    const [note] = await services.story.list(campaignId);
    expect(note).toMatchObject({ title: 'A capela' });
    expect(note).not.toHaveProperty('spot');
  });
});
