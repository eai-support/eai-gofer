#!/usr/bin/env node

// Validates the consultant toolkit skills against the open Agent Skills format
// and the stricter limits shared by Claude and OpenAI surfaces. It also checks
// that every skill owns one distinct output, only hands off to real skills,
// stays a business consulting skill rather than a software delivery skill, and
// meets the method standard it shares with the Enterprise AI plugin: depth
// modes, judgment rules, a worked example, and a checked script contract.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const defaultToolkitRoot = path.resolve(
  path.dirname(scriptPath),
  '..',
  '.specify',
  'references',
  'consulting'
);
const isDirectRun = process.argv[1] ? path.resolve(process.argv[1]) === scriptPath : false;

export const TOOLKIT_LIMITS = {
  skillCount: 66,
  nameMaxChars: 64,
  // Codex shortens or drops skills when the startup list exceeds its budget
  // (8,000 characters when the context window is unknown).
  descriptionMaxBytes: 160,
  listBudgetBytes: 8000,
  // The entry file stays short; detail lives in reference files read on demand.
  skillFileMaxWords: 900,
  // Anthropic's skill authoring guidance: keep the SKILL.md body under 500 lines.
  skillFileMaxLines: 500,
  judgmentRules: { min: 5, max: 9 },
};

// Each install set must fit the list budget on its own. Sets group catalog
// phases; a catalog without phase headings is one set.
export const INSTALL_SETS = [
  { name: 'core', phases: [1, 2, 3, 4, 5, 6, 7] },
  { name: 'ai-value', phases: [8] },
];

// Every method has these sections in this order. "Compute and check" appears
// only when the method ships a script.
export const METHOD_SECTIONS = [
  'Input',
  'Depth',
  'Method',
  'Judgment rules',
  'Compute and check',
  'Output',
  'Quality bar',
  'Boundaries',
  'Rules',
];

export const WORKED_EXAMPLE = 'references/worked-example.md';
const WORKED_EXAMPLE_HEADINGS = [
  /^## The request$/m,
  /^## A first draft that is wrong$/m,
  /^## The same .+ done correctly$/m,
  /What is wrong with it:\n\n1\. \*\*/,
  /What makes this version right:/,
];

export const SHARED_RULES = [
  '- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.',
  '- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].',
];

const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED_NAME_WORDS = /claude|anthropic|openai/;
const NON_ASCII = /[^\t\n\r\x20-\x7e]/;
const HOST_SPECIFIC_TERMS =
  /\b(Claude|Anthropic|OpenAI|ChatGPT|Codex|Copilot|GPT-\d)\b|\$ARGUMENTS|allowed-tools/;
// Software delivery vocabulary marks an app development skill, not a consulting
// one. "Backlog" and "ticket" are left out: operations work uses both (a work
// backlog, a support ticket).
const SOFTWARE_DELIVERY_TERMS =
  /\b(sprints?|user stor(?:y|ies)|epics?|jira|deploy(?:s|ed|ment)?|repositor(?:y|ies)|pull requests?|codebases?|bugs?|devops|ci\/cd|code reviews?|unit tests?)\b/i;
// A method script opens with its purpose, runs through the shared command line,
// and imports only Node built-ins and the shared consulting lib.
const SCRIPT_OPENING = /^#!\/usr\/bin\/env node\n\/\/ /;
const SCRIPT_CLI = /runCli\(import\.meta\.url, "node scripts\//;
const SCRIPT_IMPORT = /^(?:import|export)\b[^\n]*\bfrom "([^"]+)"/gm;
const LIB_IMPORT = /^\.\.\/\.\.\/\.\.\/lib\/([a-z-]+\.mjs)$/;
// A file the entry names in inline code, such as `references/worked-example.md`.
// Anthropic's guidance keeps these one level below SKILL.md.
const BUNDLED_FILE = /`((?:references|scripts|assets)\/[^`\s]+)`/g;
const ONE_LEVEL = /^(?:references|scripts|assets)\/[^/]+$/;
const SKILL_REFERENCE = /`([a-z0-9]+(?:-[a-z0-9]+)+)`/g;
const CATALOG_ROW = /^\|\s*(\d+)\s*\|\s*`([a-z0-9-]+)`\s*\|\s*([^|]+?)\s*\|/;
const CATALOG_PHASE = /^###\s+(\d+)\./;

/**
 * Splits a SKILL.md file into its two allowed frontmatter fields and body.
 * Only `name` and a double-quoted `description` are allowed, because they are
 * the fields every Claude and OpenAI surface reads.
 * @param {string} content
 * @returns {{ name?: string, description?: string, body: string, errors: string[] }}
 */
export function parseSkillFile(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { body: content, errors: ['missing YAML frontmatter'] };

  const errors = [];
  const fields = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^(name|description): (.*)$/);
    if (!field) {
      errors.push(`unsupported frontmatter line: ${line}`);
      continue;
    }
    fields[field[1]] = field[2];
  }

  const quoted = fields.description?.match(/^"([^"]*)"$/);
  if (fields.description !== undefined && !quoted) {
    errors.push('description must be one double-quoted line without inner quotes');
  }

  return {
    name: fields.name,
    description: quoted ? quoted[1] : fields.description,
    body: match[2],
    errors,
  };
}

/**
 * @param {string} readme
 * @returns {Array<{ number: number, name: string, owns: string, phase?: number }>}
 */
export function parseCatalog(readme) {
  const rows = [];
  let phase;
  for (const line of readme.split('\n')) {
    const heading = line.match(CATALOG_PHASE);
    if (heading) phase = Number(heading[1]);
    const row = line.match(CATALOG_ROW);
    if (row) rows.push({ number: Number(row[1]), name: row[2], owns: row[3], phase });
  }
  return rows;
}

/**
 * Names the install set for a catalog phase. A catalog without phase headings
 * is one set; a phase outside every install set has no set.
 * @param {number | undefined} phase
 * @returns {string | undefined}
 */
export function installSetFor(phase) {
  if (phase === undefined) return 'all';
  return INSTALL_SETS.find((set) => set.phases.includes(phase))?.name;
}

/**
 * Returns the text under one `## ` heading, up to the next one.
 * @param {string} body
 * @param {string} heading
 */
function sectionText(body, heading) {
  return body.split(`\n## ${heading}\n`)[1]?.split('\n## ')[0] ?? '';
}

/**
 * Checks a method against the shared method standard: section order, depth
 * modes, judgment rules, its worked example, and the contract of each script.
 * @param {string} body
 * @param {{ workedExample?: string, scripts: Map<string, string>, libFiles: Set<string>, bundled: Set<string> }} files
 * @param {(message: string) => void} fail
 * @param {Set<string>} knownNames
 */
function checkMethodStandard(body, files, fail, knownNames) {
  const scripts = [...files.scripts.keys()];
  const expected = METHOD_SECTIONS.filter(
    (heading) => heading !== 'Compute and check' || scripts.length > 0
  );
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
  if (headings.join('|') !== expected.join('|')) {
    fail(`sections must be ${expected.join(', ')} in that order; found ${headings.join(', ')}`);
  }

  const depth = sectionText(body, 'Depth');
  if (!depth.includes('**Quick view**')) fail('Depth must offer a **Quick view**');
  if (!/\*\*Do not [^*]+\*\*/.test(depth)) fail('Depth must say when not to use the method');
  if (!/`[a-z-]+`/.test(depth)) fail('Depth must name the method to use in its place');
  for (const [, other] of depth.matchAll(/`([a-z-]+)`/g)) {
    if (!knownNames.has(other)) fail(`Depth names "${other}", which is not a method`);
  }

  const rules = [...sectionText(body, 'Judgment rules').matchAll(/^\d+\. \*\*/gm)].length;
  const { min, max } = TOOLKIT_LIMITS.judgmentRules;
  if (rules < min || rules > max) fail(`${rules} judgment rules; the standard is ${min} to ${max}`);

  if (files.workedExample === undefined) {
    fail(`missing ${WORKED_EXAMPLE}`);
  } else {
    if (!body.includes(WORKED_EXAMPLE)) fail(`must name ${WORKED_EXAMPLE}`);
    if (WORKED_EXAMPLE_HEADINGS.some((pattern) => !pattern.test(files.workedExample))) {
      fail('worked example must show the request, a wrong draft, and the corrected version');
    }
  }

  for (const [, file] of body.matchAll(BUNDLED_FILE)) {
    if (!ONE_LEVEL.test(file)) fail(`${file} must sit one level below SKILL.md`);
    else if (!files.bundled.has(file)) fail(`names ${file}, which does not exist`);
  }

  const computeAndCheck = sectionText(body, 'Compute and check');
  if (scripts.length > 0 && !computeAndCheck.includes('When you cannot run code')) {
    fail('Compute and check must say what to do when code cannot run');
  }
  for (const [script, code] of files.scripts) {
    if (!body.includes(`scripts/${script}`)) fail(`must name scripts/${script}`);
    if (!SCRIPT_OPENING.test(code)) fail(`scripts/${script} must open with its purpose`);
    if (!SCRIPT_CLI.test(code)) fail(`scripts/${script} must use the shared command line`);
    for (const [, from] of code.matchAll(SCRIPT_IMPORT)) {
      if (from.startsWith('node:')) continue;
      const lib = from.match(LIB_IMPORT)?.[1];
      if (!lib) fail(`scripts/${script} imports "${from}"; use Node built-ins and the shared lib`);
      else if (!files.libFiles.has(lib)) fail(`scripts/${script} imports missing lib/${lib}`);
    }
  }
}

function checkSkill(dirName, content, knownNames, files) {
  const errors = [];
  const fail = (message) => errors.push(`${dirName}: ${message}`);
  const { name, description, body, errors: parseErrors } = parseSkillFile(content);
  parseErrors.forEach(fail);

  const words = content.split(/\s+/).filter(Boolean).length;
  if (words > TOOLKIT_LIMITS.skillFileMaxWords) {
    fail(`SKILL.md is ${words} words; limit is ${TOOLKIT_LIMITS.skillFileMaxWords}`);
  }
  const lines = body.split('\n').length;
  if (lines > TOOLKIT_LIMITS.skillFileMaxLines) {
    fail(`SKILL.md body is ${lines} lines; limit is ${TOOLKIT_LIMITS.skillFileMaxLines}`);
  }
  if (NON_ASCII.test(content)) fail('use ASCII only, so byte and character limits agree');

  if (name !== dirName) fail(`name "${name}" must match the folder name`);
  if (name && !NAME_PATTERN.test(name))
    fail('name must be lowercase words joined by single hyphens');
  if (name && name.length > TOOLKIT_LIMITS.nameMaxChars) fail('name is too long');
  if (name && RESERVED_NAME_WORDS.test(name)) fail('name uses a reserved vendor word');

  const descriptionBytes = Buffer.byteLength(description ?? '', 'utf8');
  if (!description) {
    fail('description is missing');
  } else {
    if (descriptionBytes > TOOLKIT_LIMITS.descriptionMaxBytes) {
      fail(
        `description is ${descriptionBytes} bytes; limit is ${TOOLKIT_LIMITS.descriptionMaxBytes}`
      );
    }
    if (/[<>]/.test(description)) fail('description must not contain angle brackets');
    if (!/\. Use /.test(description)) fail('description must end with a "Use ..." trigger');
  }

  checkMethodStandard(body, files, fail, knownNames);
  for (const rule of SHARED_RULES) {
    if (!body.includes(rule)) fail('missing a shared rule line');
  }

  const hostTerm = body.match(HOST_SPECIFIC_TERMS);
  if (hostTerm) fail(`host-specific term "${hostTerm[0]}" breaks portability`);

  const deliveryTerm = content.match(SOFTWARE_DELIVERY_TERMS);
  if (deliveryTerm)
    fail(
      `software delivery term "${deliveryTerm[0]}"; keep skills in business consulting language`
    );

  for (const [, reference] of body.matchAll(SKILL_REFERENCE)) {
    if (reference === dirName) fail('references itself');
    else if (!knownNames.has(reference)) fail(`references unknown skill "${reference}"`);
  }

  return {
    errors,
    listBytes: Buffer.byteLength(dirName, 'utf8') + descriptionBytes,
    descriptionBytes,
    words,
  };
}

function checkCatalog(readme, skillNames) {
  const errors = [];
  const rows = parseCatalog(readme);
  const seenNames = new Map();
  const seenOwns = new Map();

  rows.forEach((row, index) => {
    if (row.number !== index + 1)
      errors.push(`catalog: row ${row.name} is numbered ${row.number}, expected ${index + 1}`);
    seenNames.set(row.name, (seenNames.get(row.name) ?? 0) + 1);
    const owns = row.owns.toLowerCase();
    if (seenOwns.has(owns)) {
      errors.push(`catalog: ${row.name} and ${seenOwns.get(owns)} both own "${row.owns}"`);
    } else {
      seenOwns.set(owns, row.name);
    }
  });

  for (const name of skillNames) {
    const count = seenNames.get(name) ?? 0;
    if (count !== 1) errors.push(`catalog: ${name} is listed ${count} times; expected once`);
  }
  for (const name of seenNames.keys()) {
    if (!skillNames.includes(name)) errors.push(`catalog: ${name} has no skill folder`);
  }
  return errors;
}

/**
 * Reads the worked example and scripts that sit beside a method's SKILL.md.
 * @param {string} skillDir
 * @param {Set<string>} libFiles
 */
async function readMethodFiles(skillDir, libFiles) {
  let workedExample;
  try {
    workedExample = await fs.readFile(path.join(skillDir, WORKED_EXAMPLE), 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  const scripts = new Map();
  const scriptNames = await listNames(path.join(skillDir, 'scripts'), (e) =>
    e.isFile() && e.name.endsWith('.mjs') ? e.name : null
  );
  for (const script of scriptNames.sort()) {
    scripts.set(script, await fs.readFile(path.join(skillDir, 'scripts', script), 'utf8'));
  }
  const bundled = new Set();
  for (const folder of ['references', 'scripts', 'assets']) {
    const names = await listNames(path.join(skillDir, folder), (e) => (e.isFile() ? e.name : null));
    for (const name of names) bundled.add(`${folder}/${name}`);
  }
  return { workedExample, scripts, libFiles, bundled };
}

async function listNames(dir, toName) {
  try {
    return (await fs.readdir(dir, { withFileTypes: true })).map(toName).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Counts how many stage-map rows name each skill in their method column.
 * @param {string} routing
 * @returns {Map<string, number>}
 */
export function countStageAssignments(routing) {
  const counts = new Map();
  const section = routing.split(/^## Stage Map$/m)[1]?.split(/^## /m)[0] ?? '';
  for (const line of section.split('\n')) {
    const cells = line.split('|').map((cell) => cell.trim());
    const method = cells[2];
    if (!line.startsWith('|') || !method || /^-+$/.test(method) || method === 'Consulting method')
      continue;
    for (const [, name] of method.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * Checks that the Gofer routing reference only names real owners: consulting
 * skills, Gofer specialist agents and skills (kebab-case), and Gofer commands
 * (snake-case stems in .specify/commands).
 * @param {string} routing
 * @param {string} toolkitRoot
 * @param {string[]} skillNames
 */
async function checkRouting(routing, toolkitRoot, skillNames) {
  const specifyRoot = path.resolve(toolkitRoot, '..', '..');
  const repoRoot = path.resolve(specifyRoot, '..');
  const commands = new Set(
    await listNames(path.join(specifyRoot, 'commands'), (e) =>
      e.isFile() && e.name.endsWith('.md') ? e.name.slice(0, -3) : null
    )
  );
  const kebabOwners = new Set([
    ...skillNames,
    ...(await listNames(path.join(repoRoot, '.claude', 'agents'), (e) =>
      e.isFile() && e.name.endsWith('.md') ? e.name.slice(0, -3) : null
    )),
    ...(await listNames(path.join(specifyRoot, 'skills'), (e) =>
      e.isDirectory() ? e.name : null
    )),
  ]);

  const errors = [];
  for (const [, token] of routing.matchAll(/`([a-z0-9]+(?:[-_][a-z0-9]+)+)`/g)) {
    const known = token.includes('_') ? commands.has(token) : kebabOwners.has(token);
    if (!known)
      errors.push(`routing: "${token}" is not a consulting skill, Gofer command, or Gofer agent`);
  }
  const stageCounts = countStageAssignments(routing);
  for (const name of skillNames) {
    const count = stageCounts.get(name) ?? 0;
    if (count !== 1)
      errors.push(`routing: ${name} has ${count} stages in the stage map; expected 1`);
  }
  return errors;
}

/**
 * @param {string} [toolkitRoot]
 * @param {{ expectedCount?: number, requireRouting?: boolean }} [options]
 */
export async function validateToolkit(toolkitRoot = defaultToolkitRoot, options = {}) {
  const expectedCount = options.expectedCount ?? TOOLKIT_LIMITS.skillCount;
  const skillsDir = path.join(toolkitRoot, 'skills');
  const entries = await fs.readdir(skillsDir, { withFileTypes: true });
  const skillNames = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const knownNames = new Set(skillNames);
  const errors = [];

  if (skillNames.length !== expectedCount) {
    errors.push(`expected ${expectedCount} skills, found ${skillNames.length}`);
  }

  const stats = {
    skillCount: skillNames.length,
    listBytes: 0,
    setBytes: {},
    maxDescriptionBytes: 0,
    maxWords: 0,
    scriptCount: 0,
  };
  const libFiles = new Set(
    await listNames(path.join(toolkitRoot, 'lib'), (e) =>
      e.isFile() && e.name.endsWith('.mjs') ? e.name : null
    )
  );
  const skillListBytes = new Map();
  for (const name of skillNames) {
    let content;
    try {
      content = await fs.readFile(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    } catch {
      errors.push(`${name}: missing SKILL.md`);
      continue;
    }
    const files = await readMethodFiles(path.join(skillsDir, name), libFiles);
    const result = checkSkill(name, content, knownNames, files);
    errors.push(...result.errors);
    stats.listBytes += result.listBytes;
    skillListBytes.set(name, result.listBytes);
    stats.maxDescriptionBytes = Math.max(stats.maxDescriptionBytes, result.descriptionBytes);
    stats.maxWords = Math.max(stats.maxWords, result.words);
    stats.scriptCount += files.scripts.size;
  }

  let catalog = [];
  try {
    const readme = await fs.readFile(path.join(toolkitRoot, 'README.md'), 'utf8');
    errors.push(...checkCatalog(readme, skillNames));
    catalog = parseCatalog(readme);
  } catch {
    errors.push('missing README.md catalog');
  }

  if (
    catalog.some((row) => row.phase !== undefined) &&
    catalog.some((row) => row.phase === undefined)
  ) {
    errors.push('catalog: every row needs a phase heading');
  }
  const phaseOf = new Map(catalog.map((row) => [row.name, row.phase]));
  for (const [name, bytes] of skillListBytes) {
    const phase = phaseOf.get(name);
    const set = installSetFor(phase);
    if (!set) {
      errors.push(`catalog: ${name} is in phase ${phase}, which is in no install set`);
      continue;
    }
    stats.setBytes[set] = (stats.setBytes[set] ?? 0) + bytes;
  }
  for (const [set, bytes] of Object.entries(stats.setBytes)) {
    if (bytes > TOOLKIT_LIMITS.listBudgetBytes) {
      errors.push(
        `install set ${set}: names and descriptions total ${bytes} bytes; budget is ${TOOLKIT_LIMITS.listBudgetBytes}`
      );
    }
  }

  // Routing applies only when the pack ships inside Gofer.
  try {
    const routing = await fs.readFile(path.join(toolkitRoot, 'routing.md'), 'utf8');
    errors.push(...(await checkRouting(routing, toolkitRoot, skillNames)));
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    if (options.requireRouting ?? toolkitRoot === defaultToolkitRoot) {
      errors.push('missing routing.md for Gofer');
    }
  }

  return { errors, stats };
}

if (isDirectRun) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : defaultToolkitRoot;
  const { errors, stats } = await validateToolkit(root);
  const sets = Object.entries(stats.setBytes)
    .map(([set, bytes]) => `${set} ${bytes}/${TOOLKIT_LIMITS.listBudgetBytes}`)
    .join(', ');
  console.log(
    `consultant-toolkit: ${stats.skillCount} skills, list bytes by install set: ${sets}, ` +
      `longest description ${stats.maxDescriptionBytes} bytes, longest SKILL.md ${stats.maxWords} words, ` +
      `${stats.scriptCount} method scripts`
  );
  if (errors.length > 0) {
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  console.log('consultant-toolkit: all checks passed');
}
