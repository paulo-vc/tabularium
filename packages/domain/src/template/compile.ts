import { collectRefs, parseFormula, type FormulaNode } from '../formula';
import { parseDice } from '../dice/dice';
import { topologicalSort } from '../graph/topological-sort';
import { creatureProblems } from '../bestiary/check';
import { checkFormula } from './check-formula';
import { err, ok, type Issue, type Result } from '../result';
import { LIMITS } from '../schema/primitives';
import {
  MAX_MARKS,
  type FieldDef,
  type LayoutNode,
  type ListItemFieldDef,
  type SystemTemplate,
} from './schema';

/** Uma fórmula do template já analisada, pronta para ser avaliada. */
export interface CompiledFormula {
  fieldId: string;
  /** `value` para campos `computed`; `max` para o máximo de um `resource`. */
  target: 'value' | 'max';
  ast: FormulaNode;
}

/**
 * Template validado e pré-processado. Compilar uma vez, avaliar muitas vezes:
 * as fórmulas já estão analisadas e na ordem em que devem ser calculadas.
 */
export interface CompiledTemplate {
  template: SystemTemplate;
  fieldsById: ReadonlyMap<string, FieldDef>;
  fieldsByKey: ReadonlyMap<string, FieldDef>;
  /** Fórmulas em ordem topológica: cada uma vem depois das que ela referencia. */
  formulas: readonly CompiledFormula[];
}

/**
 * Tamanho máximo do sistema (JSON, em bytes). O Mestre o envia aos jogadores numa mensagem da
 * sessão (até 512 KB): o códice e o bestiário têm de caber junto com o resto.
 */
export const TEMPLATE_MAX_BYTES = 450 * 1024;

const issue = (code: string, path: Issue['path'], message: string): Issue => ({
  code,
  path,
  message,
});

/** Nó do grafo de dependências: `key` (campo calculado) ou `key.max` (máximo de recurso). */
const nodeName = (key: string, target: 'value' | 'max') => (target === 'max' ? `${key}.max` : key);

function validateFieldDefaults(
  field: FieldDef | ListItemFieldDef,
  path: Issue['path'],
  issues: Issue[],
) {
  if (field.type === 'number' && field.display === 'marcadores') {
    const { min, max, integer } = field;
    if (!integer || (min ?? 0) !== 0 || max === undefined || max < 1 || max > MAX_MARKS) {
      issues.push(
        issue(
          'marcadores-invalidos',
          [...path, 'display'],
          `Marcadores pedem um número inteiro de 0 até um máximo entre 1 e ${MAX_MARKS}`,
        ),
      );
    }
  }
  if (field.type === 'number') {
    const { min, max, integer } = field;
    if (min !== undefined && max !== undefined && min > max) {
      issues.push(issue('intervalo-invalido', [...path, 'min'], 'O mínimo é maior que o máximo'));
    }
    const value = field.default;
    if (value === undefined) return;
    if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
      issues.push(
        issue('padrao-fora-do-intervalo', [...path, 'default'], 'Valor padrão fora do intervalo'),
      );
    }
    if (integer && !Number.isInteger(value)) {
      issues.push(
        issue('padrao-nao-inteiro', [...path, 'default'], 'Valor padrão deve ser inteiro'),
      );
    }
  }
  if (field.type === 'select') {
    if (field.display === 'dado') {
      if (field.multiple) {
        issues.push(
          issue(
            'dado-de-passo-invalido',
            [...path, 'display'],
            'Dado de passo não pode permitir várias opções',
          ),
        );
      }
      const badOption = field.options.find(
        (option) =>
          option.number === undefined ||
          !Number.isInteger(option.number) ||
          option.number < 2 ||
          option.number > 100,
      );
      if (badOption) {
        issues.push(
          issue(
            'dado-de-passo-invalido',
            [...path, 'options'],
            'Cada opção de dado de passo precisa de um número inteiro de faces (de 2 a 100)',
          ),
        );
      }
    }
    const values = field.options.map((option) => option.value);
    const duplicated = values.find((value, index) => values.indexOf(value) !== index);
    if (duplicated !== undefined) {
      issues.push(
        issue('opcao-duplicada', [...path, 'options'], `Opção repetida: "${duplicated}"`),
      );
    }
    const value = field.default;
    if (value === undefined) return;
    const defaults = typeof value === 'string' ? [value] : value;
    if (Array.isArray(value) !== Boolean(field.multiple)) {
      const expected = field.multiple ? 'uma lista de opções' : 'uma única opção';
      issues.push(issue('padrao-invalido', [...path, 'default'], `O padrão deve ser ${expected}`));
    } else if (defaults.some((option) => !values.includes(option))) {
      issues.push(
        issue('padrao-invalido', [...path, 'default'], 'Padrão não está entre as opções'),
      );
    }
  }
}

function checkUnique(
  fields: readonly (FieldDef | ListItemFieldDef)[],
  path: Issue['path'],
  issues: Issue[],
) {
  const ids = new Set<string>();
  const keys = new Set<string>();
  fields.forEach((field, index) => {
    if (ids.has(field.id)) {
      issues.push(issue('id-duplicado', [...path, index, 'id'], `ID repetido: "${field.id}"`));
    }
    if (keys.has(field.key)) {
      issues.push(
        issue('key-duplicada', [...path, index, 'key'], `Apelido repetido: "@${field.key}"`),
      );
    }
    ids.add(field.id);
    keys.add(field.key);
  });
}

function validateLayout(
  nodes: readonly LayoutNode[],
  path: Issue['path'],
  fieldIds: ReadonlySet<string>,
  issues: Issue[],
) {
  const seen = new Set<string>();
  const visit = (list: readonly LayoutNode[], listPath: Issue['path'], depth: number) => {
    if (depth > LIMITS.layoutDepth) {
      issues.push(issue('layout-aninhado-demais', listPath, 'Seções aninhadas demais'));
      return;
    }
    list.forEach((node, index) => {
      const nodePath = [...listPath, index];
      if (node.kind === 'section') {
        visit(node.children, [...nodePath, 'children'], depth + 1);
        return;
      }
      const placed: [string, 'fieldId' | 'secondary'][] = [[node.fieldId, 'fieldId']];
      if (node.secondary !== undefined) placed.push([node.secondary, 'secondary']);
      if (node.secondary === node.fieldId) {
        issues.push(
          issue(
            'campo-repetido',
            [...nodePath, 'secondary'],
            'O campo não pode acompanhar a si mesmo',
          ),
        );
      }
      for (const [fieldId, property] of placed) {
        if (!fieldIds.has(fieldId)) {
          issues.push(
            issue('campo-inexistente', [...nodePath, property], `Campo inexistente: "${fieldId}"`),
          );
        } else if (seen.has(fieldId) && !(property === 'secondary' && fieldId === node.fieldId)) {
          issues.push(
            issue('campo-repetido', [...nodePath, property], 'O campo aparece mais de uma vez'),
          );
        }
        seen.add(fieldId);
      }
    });
  };
  visit(nodes, path, 1);
}

/**
 * Valida as regras que o schema sozinho não expressa (unicidade, referências, ciclos, layout)
 * e pré-processa as fórmulas. Assume um template que já passou por `SystemTemplateSchema`.
 */
export function compileTemplate(template: SystemTemplate): Result<CompiledTemplate, Issue[]> {
  const issues: Issue[] = [];
  const { fields } = template;

  checkUnique(fields, ['fields'], issues);
  fields.forEach((field, index) => {
    validateFieldDefaults(field, ['fields', index], issues);
    if (field.type === 'list') {
      checkUnique(field.itemFields, ['fields', index, 'itemFields'], issues);
      if (field.attack) {
        const typeOf = (id: string) => field.itemFields.find((item) => item.id === id)?.type;
        if (field.attack.bonus !== undefined && typeOf(field.attack.bonus) !== 'number') {
          issues.push(
            issue(
              'ataque-invalido',
              ['fields', index, 'attack', 'bonus'],
              'O bônus de ataque precisa ser um campo de número do item',
            ),
          );
        }
        if (field.attack.roll !== undefined && typeOf(field.attack.roll) !== 'dice') {
          issues.push(
            issue(
              'ataque-invalido',
              ['fields', index, 'attack', 'roll'],
              'A rolagem de ataque precisa ser um campo de dados do item',
            ),
          );
        }
        if (field.attack.damage !== undefined && typeOf(field.attack.damage) !== 'dice') {
          issues.push(
            issue(
              'ataque-invalido',
              ['fields', index, 'attack', 'damage'],
              'O dano precisa ser um campo de dados do item',
            ),
          );
        }
      }
      field.itemFields.forEach((item, itemIndex) =>
        validateFieldDefaults(item, ['fields', index, 'itemFields', itemIndex], issues),
      );
    }
  });

  const fieldsById = new Map(fields.map((field) => [field.id, field]));
  const fieldsByKey = new Map(fields.map((field) => [field.key, field]));

  // Dados do teste pelo valor de outro campo: um número ou calculado da ficha.
  fields.forEach((field, index) => {
    if (field.type !== 'computed') return;
    if (field.checkDiceFrom !== undefined && field.rollDiceFrom !== undefined) {
      issues.push(
        issue(
          'dados-invalidos',
          ['fields', index, 'rollDiceFrom'],
          'Não é possível combinar checkDiceFrom e rollDiceFrom no mesmo campo',
        ),
      );
    }
    if (field.checkDiceFrom !== undefined) {
      const source = fieldsById.get(field.checkDiceFrom);
      if (
        !source ||
        source.id === field.id ||
        (source.type !== 'number' && source.type !== 'computed')
      ) {
        issues.push(
          issue(
            'dados-invalidos',
            ['fields', index, 'checkDiceFrom'],
            'Os dados do teste precisam vir de outro campo de número ou calculado',
          ),
        );
      }
    }
    if (field.rollDiceFrom !== undefined) {
      for (const sourceId of field.rollDiceFrom) {
        const source = fieldsById.get(sourceId);
        const valid =
          source !== undefined &&
          source.id !== field.id &&
          (source.type === 'number' ||
            source.type === 'computed' ||
            (source.type === 'select' && !source.multiple));
        if (!valid) {
          issues.push(
            issue(
              'dados-invalidos',
              ['fields', index, 'rollDiceFrom'],
              `Os dados de passo precisam vir de campos de escolha única, número ou calculado (inválido: "${sourceId}")`,
            ),
          );
        }
      }
    }
  });

  // "Só aparece quando": o campo de referência é um sim/não da ficha, e não o próprio.
  fields.forEach((field, index) => {
    const when = field.visibleWhen;
    if (!when) return;
    const target = fieldsById.get(when.field);
    if (target?.type !== 'boolean' || target.id === field.id) {
      issues.push(
        issue(
          'condicao-invalida',
          ['fields', index, 'visibleWhen', 'field'],
          'A condição precisa ser outro campo sim/não da ficha',
        ),
      );
    }
  });

  // Fórmulas: análise sintática e referências.
  const formulas: CompiledFormula[] = [];
  const dependencies = new Map<string, string[]>();
  const byNode = new Map<string, CompiledFormula>();

  fields.forEach((field, index) => {
    const source =
      field.type === 'computed'
        ? { text: field.formula, target: 'value' as const, path: ['fields', index, 'formula'] }
        : field.type === 'resource' && field.max !== undefined
          ? { text: field.max, target: 'max' as const, path: ['fields', index, 'max'] }
          : undefined;
    if (!source) return;

    const parsed = parseFormula(source.text);
    if (!parsed.ok) {
      issues.push(
        issue(
          'formula-invalida',
          source.path,
          `${parsed.error.message} (caractere ${parsed.error.position + 1})`,
        ),
      );
      return;
    }
    const problems = checkFormula(parsed.value, fieldsByKey);
    for (const problem of problems) issues.push(issue(problem.code, source.path, problem.message));
    if (problems.length > 0) return;
    const refs = collectRefs(parsed.value);

    // Um campo que o jogador vê não pode depender de um secreto: o valor vazaria pelo
    // cálculo (e, no aparelho do jogador, que não tem o segredo, o resultado seria outro).
    if (field.visibility !== 'gm') {
      const secret = refs.find((ref) => fieldsByKey.get(ref.key)?.visibility === 'gm');
      if (secret) {
        issues.push(
          issue(
            'referencia-secreta',
            source.path,
            `@${secret.key} é visível só para o Mestre e não pode ser usado num campo que o jogador vê`,
          ),
        );
        return;
      }
    }

    const compiled: CompiledFormula = {
      fieldId: field.id,
      target: source.target,
      ast: parsed.value,
    };
    const node = nodeName(field.key, source.target);
    byNode.set(node, compiled);
    // Só `@campo_calculado` e `@recurso.max` (com fórmula) são nós; o resto é entrada.
    dependencies.set(
      node,
      refs.map((ref) =>
        nodeName(
          ref.key,
          ref.prop === 'max' && fieldsByKey.get(ref.key)?.type === 'resource' ? 'max' : 'value',
        ),
      ),
    );
  });

  const order = topologicalSort(dependencies);
  if (order.ok) {
    for (const node of order.value) formulas.push(byNode.get(node) as CompiledFormula);
  } else {
    const cycle = order.error.map((node) => `@${node}`).join(' → ');
    issues.push(issue('dependencia-circular', ['fields'], `Dependência circular: ${cycle}`));
  }

  const ids = new Set<string>();
  template.dice?.forEach((die, index) => {
    const id = die.id.toLowerCase();
    if (ids.has(id)) {
      issues.push(issue('dado-repetido', ['dice', index, 'id'], `Dado "d${die.id}" repetido`));
    }
    ids.add(id);
  });
  template.dice?.forEach((die, index) => {
    if (!die.duel) return;
    const rival = die.duel.against.toLowerCase();
    if (rival === die.id.toLowerCase() || !ids.has(rival)) {
      issues.push(
        issue(
          'dado-sem-rival',
          ['dice', index, 'duel', 'against'],
          `O dado "d${die.id}" compara com "d${die.duel.against}", que não é outro dado do sistema`,
        ),
      );
    }
  });

  if (template.checkDice !== undefined) {
    const dice = parseDice(template.checkDice, template.dice);
    if (!dice.ok) issues.push(issue('dado-de-teste-invalido', ['checkDice'], dice.error.message));
  }

  if (template.initiative !== undefined) {
    const field = fieldsById.get(template.initiative);
    const valid =
      field !== undefined &&
      (field.type === 'number' ||
        field.type === 'computed' ||
        (field.type === 'select' && field.display === 'dado'));
    if (!valid) {
      issues.push(
        issue(
          'iniciativa-invalida',
          ['initiative'],
          'A iniciativa precisa ser um campo de número, calculado ou dado de passo',
        ),
      );
    }
  }

  validateCodexAndBestiary(template, issues);

  // Layouts.
  const fieldIds = new Set(fieldsById.keys());
  validateLayout(template.layouts.full, ['layouts', 'full'], fieldIds, issues);
  if (template.layouts.compact) {
    validateLayout(template.layouts.compact, ['layouts', 'compact'], fieldIds, issues);
  }
  template.layouts.gmSummary?.forEach((fieldId, index) => {
    if (!fieldIds.has(fieldId)) {
      issues.push(
        issue(
          'campo-inexistente',
          ['layouts', 'gmSummary', index],
          `Campo inexistente: "${fieldId}"`,
        ),
      );
    }
  });

  if (issues.length > 0) return err(issues);
  return ok({ template, fieldsById, fieldsByKey, formulas });
}

function validateCodexAndBestiary(template: SystemTemplate, issues: Issue[]) {
  const pageIds = new Set<string>();
  const titles = new Set<string>();
  template.codex?.forEach((page, index) => {
    if (pageIds.has(page.id)) {
      issues.push(
        issue('pagina-repetida', ['codex', index, 'id'], `Página repetida: "${page.id}"`),
      );
    }
    pageIds.add(page.id);
    // Os links `[[Título]]` acham a página pelo título.
    const title = page.title.trim().toLowerCase();
    if (titles.has(title)) {
      issues.push(
        issue(
          'titulo-repetido',
          ['codex', index, 'title'],
          `Duas páginas do códice se chamam "${page.title}"`,
        ),
      );
    }
    titles.add(title);
  });

  const creatureIds = new Set<string>();
  template.bestiary?.forEach((creature, index) => {
    const path = ['bestiary', index];
    if (creatureIds.has(creature.id)) {
      issues.push(
        issue('criatura-repetida', [...path, 'id'], `Criatura repetida: "${creature.id}"`),
      );
    }
    creatureIds.add(creature.id);
    for (const problem of creatureProblems(creature, template.checkDice, template.dice)) {
      issues.push({ ...problem, path: [...path, ...problem.path] });
    }
  });

  const bytes = utf8Length(JSON.stringify(template));
  if (bytes > TEMPLATE_MAX_BYTES) {
    issues.push(
      issue(
        'sistema-grande-demais',
        [],
        `O sistema tem ${Math.ceil(bytes / 1024)} KB, mais que os ${TEMPLATE_MAX_BYTES / 1024} KB que a sessão consegue enviar. Encurte o códice, o bestiário ou o ícone.`,
      ),
    );
  }
}

/** Bytes do texto em UTF-8 (o domínio não depende do `TextEncoder` do navegador). */
function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}
