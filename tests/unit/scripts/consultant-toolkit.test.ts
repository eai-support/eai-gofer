/**
 * Validates the portable consultant toolkit: business consulting Agent Skills
 * that must load on Claude and OpenAI surfaces, own one distinct output each,
 * and hand off only to skills that exist.
 */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const validatorUrl = new URL('../../../scripts/verify-consultant-toolkit.mjs', import.meta.url);
const SKILLS_DIR = fileURLToPath(
  new URL('../../../.specify/references/consulting/skills', import.meta.url)
);

interface ToolkitStats {
  skillCount: number;
  listBytes: number;
  setBytes: Record<string, number>;
  maxDescriptionBytes: number;
  maxWords: number;
  scriptCount: number;
}

type ValidateToolkit = (
  root?: string,
  options?: { expectedCount?: number }
) => Promise<{ errors: string[]; stats: ToolkitStats }>;

let validateToolkit: ValidateToolkit;
let TOOLKIT_LIMITS: {
  skillCount: number;
  listBudgetBytes: number;
  descriptionMaxBytes: number;
  skillFileMaxWords: number;
  skillFileMaxLines: number;
};
let SHARED_RULES: string[];
const tempRoots: string[] = [];

beforeAll(async () => {
  const mod = await import(validatorUrl.href);
  validateToolkit = mod.validateToolkit;
  TOOLKIT_LIMITS = mod.TOOLKIT_LIMITS;
  SHARED_RULES = mod.SHARED_RULES;
});

afterEach(() => {
  for (const root of tempRoots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

const WORKED_EXAMPLE = [
  '# Worked example',
  '',
  '## The request',
  '',
  'A request.',
  '',
  '## A first draft that is wrong',
  '',
  'What is wrong with it:',
  '',
  '1. **A fault.** Why.',
  '',
  '## The same answer done correctly',
  '',
  'What makes this version right: it is right.',
  '',
].join('\n');

const JUDGMENT_RULES = [1, 2, 3, 4, 5].map((n) => `${n}. **Rule ${n}.** Why.`);

function skillFile(
  name: string,
  description: string,
  boundaries = '- Not for other work.',
  options: { judgmentRules?: string[]; computeAndCheck?: string[]; insteadOf?: string } = {}
): string {
  // Depth names the method to use in its place; the fixture pair name each other.
  const insteadOf = options.insteadOf ?? (name === 'alpha-skill' ? 'beta-skill' : 'alpha-skill');
  return [
    '---',
    `name: ${name}`,
    `description: "${description}"`,
    '---',
    '',
    `# ${name}`,
    '',
    '## Input',
    '',
    '- Input.',
    '',
    '## Depth',
    '',
    '- **Quick view**: one page.',
    `- **Do not use it for other work.** Use \`${insteadOf}\` instead.`,
    '',
    '## Method',
    '',
    '1. Step. Read `references/worked-example.md` first.',
    '',
    '## Judgment rules',
    '',
    ...(options.judgmentRules ?? JUDGMENT_RULES),
    '',
    ...(options.computeAndCheck
      ? ['## Compute and check', '', ...options.computeAndCheck, '']
      : []),
    '## Output',
    '',
    '- Output.',
    '',
    '## Quality bar',
    '',
    '- Bar.',
    '',
    '## Boundaries',
    '',
    boundaries,
    '',
    '## Rules',
    '',
    ...SHARED_RULES,
    '',
  ].join('\n');
}

function makeToolkit(
  skills: Record<string, string>,
  catalogRows: string[],
  extraFiles: Record<string, string> = {}
): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'consultant-toolkit-'));
  tempRoots.push(root);
  for (const [dir, content] of Object.entries(skills)) {
    fs.mkdirSync(path.join(root, 'skills', dir, 'references'), { recursive: true });
    fs.writeFileSync(path.join(root, 'skills', dir, 'SKILL.md'), content);
    fs.writeFileSync(
      path.join(root, 'skills', dir, 'references', 'worked-example.md'),
      WORKED_EXAMPLE
    );
  }
  for (const [rel, content] of Object.entries(extraFiles)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  }
  const catalog = [
    '| # | Skill | Owns (one output) |',
    '|---|-------|-------------------|',
    ...catalogRows,
  ];
  fs.writeFileSync(path.join(root, 'README.md'), catalog.join('\n') + '\n');
  return root;
}

const validPair = (): Record<string, string> => ({
  'alpha-skill': skillFile(
    'alpha-skill',
    'Does alpha work. Use for alpha.',
    '- Hand off to: `beta-skill`.'
  ),
  'beta-skill': skillFile('beta-skill', 'Does beta work. Use for beta.'),
});
const validRows = ['| 1 | `alpha-skill` | Alpha output |', '| 2 | `beta-skill` | Beta output |'];

describe('consultant toolkit skills', () => {
  it('ships every catalog skill and passes every portability and ownership check', async () => {
    const { errors, stats } = await validateToolkit();
    expect(errors).toEqual([]);
    expect(stats.skillCount).toBe(TOOLKIT_LIMITS.skillCount);
    // 27 methods compute or check their output with a script.
    expect(stats.scriptCount).toBe(27);
  });

  it('parses every frontmatter as YAML with only name and description', () => {
    for (const dir of fs.readdirSync(SKILLS_DIR)) {
      const { data } = matter(fs.readFileSync(path.join(SKILLS_DIR, dir, 'SKILL.md'), 'utf8'));
      expect(Object.keys(data), dir).toEqual(['name', 'description']);
      expect(data.name, dir).toBe(dir);
    }
  });

  it('keeps each install set inside the Codex fallback budget', async () => {
    const { stats } = await validateToolkit();
    expect(Object.keys(stats.setBytes).sort()).toEqual(['ai-value', 'core']);
    for (const bytes of Object.values(stats.setBytes)) {
      expect(bytes).toBeLessThanOrEqual(TOOLKIT_LIMITS.listBudgetBytes);
    }
    expect(stats.maxDescriptionBytes).toBeLessThanOrEqual(TOOLKIT_LIMITS.descriptionMaxBytes);
  });

  it('counts the list budget per install set from the catalog phases', async () => {
    const long = `Does long work ${'x'.repeat(120)}. Use for it.`;
    const skills: Record<string, string> = {};
    const coreRows = ['### 1. Frame', ''];
    const aiRows = ['### 8. AI value', ''];
    for (let i = 0; i < 60; i += 1) {
      const name = `core-skill-${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`;
      skills[name] = skillFile(name, long);
      coreRows.push(`| ${i + 1} | \`${name}\` | Core output ${i} |`);
    }
    skills['ai-skill'] = skillFile('ai-skill', 'Does AI work. Use for AI.');
    aiRows.push('| 61 | `ai-skill` | AI output |');
    const root = makeToolkit(skills, [...coreRows, ...aiRows]);
    const { errors, stats } = await validateToolkit(root, { expectedCount: 61 });
    expect(stats.setBytes['ai-value']).toBeLessThan(TOOLKIT_LIMITS.listBudgetBytes);
    expect(stats.setBytes.core).toBeGreaterThan(TOOLKIT_LIMITS.listBudgetBytes);
    expect(errors.some((e) => e.startsWith('install set core:'))).toBe(true);
    expect(errors.some((e) => e.startsWith('install set ai-value:'))).toBe(false);
  });

  it('rejects a catalog phase that is in no install set, and rows without a phase', async () => {
    const rows = ['### 9. Unplaced', '', ...validRows];
    const { errors } = await validateToolkit(makeToolkit(validPair(), rows), { expectedCount: 2 });
    expect(errors).toContain('catalog: alpha-skill is in phase 9, which is in no install set');
    const mixed = [validRows[0], '### 1. Frame', '', validRows[1]];
    const result = await validateToolkit(makeToolkit(validPair(), mixed), { expectedCount: 2 });
    expect(result.errors).toContain('catalog: every row needs a phase heading');
  });

  it('accepts a minimal valid toolkit', async () => {
    const root = makeToolkit(validPair(), validRows);
    const { errors } = await validateToolkit(root, { expectedCount: 2 });
    expect(errors).toEqual([]);
  });

  it('rejects a name that does not match its folder', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-other', 'Does beta work. Use for beta.');
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => e.includes('must match the folder name'))).toBe(true);
  });

  it('rejects long, tagged, or trigger-less descriptions', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-skill', `Has a <tag> and no trigger ${'x'.repeat(200)}`);
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => e.includes('bytes; limit is'))).toBe(true);
    expect(errors.some((e) => e.includes('angle brackets'))).toBe(true);
    expect(errors.some((e) => e.includes('"Use ..." trigger'))).toBe(true);
  });

  it('rejects extra frontmatter fields that some surfaces do not read', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.').replace(
      'name: beta-skill\n',
      'name: beta-skill\nallowed-tools: Bash\n'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => e.includes('unsupported frontmatter line'))).toBe(true);
  });

  it('rejects hand-offs to skills that do not exist', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile(
      'beta-skill',
      'Does beta work. Use for beta.',
      '- Use `gamma-skill`.'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors).toContain('beta-skill: references unknown skill "gamma-skill"');
  });

  it('rejects product-specific instructions in a skill body', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile(
      'beta-skill',
      'Does beta work. Use for beta.',
      '- Ask ChatGPT.'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => e.includes('host-specific term "ChatGPT"'))).toBe(true);
  });

  it('rejects software delivery language in a consulting skill', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile(
      'beta-skill',
      'Does beta work. Use for beta.',
      '- Add it to the sprint backlog.'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => e.includes('software delivery term "sprint"'))).toBe(true);
  });

  it('allows backlog and ticket in their business sense', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile(
      'beta-skill',
      'Does beta work. Use for beta.',
      '- Not for clearing a work backlog or a support ticket queue.'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors).toEqual([]);
  });

  it('holds each method to the method standard', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.', undefined, {
      judgmentRules: ['1. **Only rule.** Why.'],
      insteadOf: 'counsel',
    })
      .replace('- **Quick view**: one page.\n', '')
      .replace('## Output\n', '## Results\n');
    const root = makeToolkit(skills, validRows);
    fs.rmSync(path.join(root, 'skills', 'alpha-skill', 'references', 'worked-example.md'));
    const { errors } = await validateToolkit(root, { expectedCount: 2 });
    expect(errors).toContain('alpha-skill: missing references/worked-example.md');
    expect(errors).toContain('beta-skill: Depth must offer a **Quick view**');
    expect(errors).toContain('beta-skill: 1 judgment rules; the standard is 5 to 9');
    expect(errors).toContain('beta-skill: Depth names "counsel", which is not a method');
    expect(errors.some((e) => e.startsWith('beta-skill: sections must be Input, Depth'))).toBe(
      true
    );
  });

  it('rejects an entry file over the word limit', async () => {
    const skills = validPair();
    const padding = `- ${'word '.repeat(TOOLKIT_LIMITS.skillFileMaxWords)}`;
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.', padding);
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors.some((e) => /^beta-skill: SKILL\.md is \d+ words; limit is 900$/.test(e))).toBe(
      true
    );
  });

  it('rejects an entry body over the line limit in Anthropic skill guidance', async () => {
    const skills = validPair();
    const padding = `${'\n'.repeat(TOOLKIT_LIMITS.skillFileMaxLines)}- Not for other work.`;
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.', padding);
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(
      errors.some((e) => /^beta-skill: SKILL\.md body is \d+ lines; limit is 500$/.test(e))
    ).toBe(true);
  });

  it('rejects a named bundled file that is missing or nested below one level', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile(
      'beta-skill',
      'Does beta work. Use for beta.',
      '- Read `references/glossary.md` and `references/deep/notes.md`.'
    );
    const { errors } = await validateToolkit(makeToolkit(skills, validRows), { expectedCount: 2 });
    expect(errors).toEqual(
      expect.arrayContaining([
        'beta-skill: names references/glossary.md, which does not exist',
        'beta-skill: references/deep/notes.md must sit one level below SKILL.md',
      ])
    );
  });

  it('accepts a method script that keeps the script contract', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.', undefined, {
      computeAndCheck: [
        'Run `node scripts/beta.mjs input.json`.',
        '',
        'When you cannot run code, show the working.',
      ],
    });
    const script = [
      '#!/usr/bin/env node',
      '// Computes beta.',
      'import { writeFileSync } from "node:fs";',
      'import { runCli } from "../../../lib/cli.mjs";',
      'runCli(import.meta.url, "node scripts/beta.mjs input.json");',
      '',
    ].join('\n');
    const root = makeToolkit(skills, validRows, {
      'skills/beta-skill/scripts/beta.mjs': script,
      'lib/cli.mjs': 'export const runCli = () => {};\n',
    });
    expect((await validateToolkit(root, { expectedCount: 2 })).errors).toEqual([]);
  });

  it('rejects a method script that breaks the script contract', async () => {
    const skills = validPair();
    skills['beta-skill'] = skillFile('beta-skill', 'Does beta work. Use for beta.', undefined, {
      computeAndCheck: ['Run the script.'],
    });
    const script = [
      'import lodash from "lodash";',
      'import { helper } from "../../../lib/missing.mjs";',
      '',
    ].join('\n');
    const root = makeToolkit(skills, validRows, { 'skills/beta-skill/scripts/beta.mjs': script });
    const { errors } = await validateToolkit(root, { expectedCount: 2 });
    expect(errors).toEqual(
      expect.arrayContaining([
        'beta-skill: Compute and check must say what to do when code cannot run',
        'beta-skill: must name scripts/beta.mjs',
        'beta-skill: scripts/beta.mjs must open with its purpose',
        'beta-skill: scripts/beta.mjs must use the shared command line',
        'beta-skill: scripts/beta.mjs imports "lodash"; use Node built-ins and the shared lib',
        'beta-skill: scripts/beta.mjs imports missing lib/missing.mjs',
      ])
    );
  });

  it('rejects two skills that own the same output', async () => {
    const rows = ['| 1 | `alpha-skill` | Shared output |', '| 2 | `beta-skill` | Shared output |'];
    const { errors } = await validateToolkit(makeToolkit(validPair(), rows), { expectedCount: 2 });
    expect(errors).toContain('catalog: beta-skill and alpha-skill both own "Shared output"');
  });

  it('rejects a skill missing from the catalog', async () => {
    const { errors } = await validateToolkit(makeToolkit(validPair(), [validRows[0]]), {
      expectedCount: 2,
    });
    expect(errors).toContain('catalog: beta-skill is listed 0 times; expected once');
  });
});

describe('consulting routing in Gofer', () => {
  const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

  it('rejects unknown owners and skills with zero or several stages', async () => {
    const root = makeToolkit(validPair(), validRows);
    const routing = [
      '## Stage Map',
      '',
      '| Stage | Consulting method | Stage output |',
      '| --- | --- | --- |',
      '| start | `alpha-skill`, `gamma-skill` | Brief |',
      '| research | `alpha-skill` | Findings |',
      '',
      '## Rules',
      '',
      '- `beta-skill` is named here but has no stage.',
    ].join('\n');
    fs.writeFileSync(path.join(root, 'routing.md'), routing);
    const { errors } = await validateToolkit(root, { expectedCount: 2 });
    expect(errors).toContain(
      'routing: "gamma-skill" is not a consulting skill, Gofer command, or Gofer agent'
    );
    expect(errors).toContain('routing: alpha-skill has 2 stages in the stage map; expected 1');
    expect(errors).toContain('routing: beta-skill has 0 stages in the stage map; expected 1');
  });

  // Every surface Gofer delivers to reaches the consulting skills through `eai`.
  const ENTRY_POINTS = [
    '.claude/skills/eai/SKILL.md',
    '.claude/commands/eai.md',
    '.agents/skills/eai/SKILL.md',
    '.system/skills/eai/SKILL.md',
    '.github/skills/eai/SKILL.md',
    '.grok/skills/eai/SKILL.md',
    'skills/eai/SKILL.md',
    'plugin-skills/eai/SKILL.md',
    'plugins/eai-gofer/skills/eai/SKILL.md',
    'extension/resources/claude-skills/eai/SKILL.md',
    'extension/resources/github-skills/eai/SKILL.md',
  ];

  it.each(ENTRY_POINTS)('%s routes business consulting to the consulting skills', (rel) => {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    expect(content).toContain('## Business Consulting Route');
    expect(content).toContain('.specify/references/consulting/routing.md');
    // Journey State runs before the route section, so it must not send consulting into the pipeline.
    expect(content).toContain(
      'For business consulting, follow the Business Consulting Route section and skip steps 4 to 6.'
    );
  });

  it.each([
    'plugins/eai-gofer/.specify/references/consulting',
    'extension/resources/references/consulting',
  ])('%s ships the routing reference and every skill', (rel) => {
    const root = path.join(REPO_ROOT, rel);
    expect(fs.existsSync(path.join(root, 'routing.md'))).toBe(true);
    expect(fs.readdirSync(path.join(root, 'skills'))).toHaveLength(TOOLKIT_LIMITS.skillCount);
  });

  it.each([
    'plugins/eai-gofer/.specify/references/consulting',
    'plugins/eai-gofer/plugins/eai-gofer/.specify/references/consulting',
    'extension/resources/references/consulting',
  ])('%s ships every method file as the source holds it', (rel) => {
    const source = path.join(REPO_ROOT, '.specify/references/consulting');
    const files = (dir: string): string[] =>
      fs
        .readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
        .sort();
    const shipped = path.join(REPO_ROOT, rel);
    expect(files(shipped)).toEqual(files(source));
    for (const file of files(source)) {
      expect(fs.readFileSync(path.join(shipped, file), 'utf8'), file).toBe(
        fs.readFileSync(path.join(source, file), 'utf8')
      );
    }
  });
});
