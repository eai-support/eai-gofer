/**
 * Shared stage contracts, templates and scripts ship in every plugin edition
 * (Claude, ChatGPT/Codex, Grok Build and others). They must not speak as if
 * one host were the only AI app.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CONTEXT_HEALTH_SCRIPT = path.join(REPO_ROOT, '.specify/scripts/bash/check-context-health.sh');

function read(relativePath: string): string {
  return readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');
}

let workspace = '';

// A fresh, untracked context-health-state.json would override the default
// limits, so run the script in an isolated git workspace.
beforeAll(() => {
  workspace = mkdtempSync(path.join(os.tmpdir(), 'gofer-context-health-'));
  execFileSync('git', ['init', '-q'], { cwd: workspace });
  writeFileSync(path.join(workspace, 'AGENTS.md'), '# Agents\n'.repeat(50));
});

afterAll(() => {
  if (workspace) rmSync(workspace, { recursive: true, force: true });
});

function runContextHealth(args: string[]): { status: number | null; stdout: string } {
  const result = spawnSync('bash', [CONTEXT_HEALTH_SCRIPT, ...args], {
    cwd: workspace,
    encoding: 'utf8',
  });
  return { status: result.status, stdout: result.stdout };
}

describe('host-neutral shared stage wording', () => {
  it('names the host AI app, not one product, as validation reviewer', () => {
    const validate = read('.specify/commands/6_gofer_validate.md');

    expect(validate).not.toMatch(/^(reviewer|validator): Claude$/m);
    expect(validate.match(/^reviewer: \[host AI app\]$/gm)).toHaveLength(2);
    expect(validate).toMatch(/^validator: \[host AI app\]$/m);
    expect(validate).not.toContain('Claude-specific illustrations');
  });

  it('states effective context without assuming one AI app', () => {
    const save = read('.specify/commands/7_gofer_save.md');

    expect(save).not.toContain('Effective context for Claude');
    expect(save).toContain("The AI app's effective context");
  });

  it('leaves authorship placeholders for the AI app to fill', () => {
    expect(read('.specify/commands/gofer_constitution.md')).toContain(
      '| 1.0     | [date] | Initial constitution | [author] |'
    );
    expect(read('.specify/templates/assumptions-template.md')).toContain(
      '| {{ISO-date}} | {{who}}  | Initial assumption capture |'
    );
  });

  it('keeps context-health limits while using host-neutral guidance', () => {
    const help = runContextHealth(['--help']).stdout;
    expect(help).not.toMatch(/Claude|Sonnet|Opus|Gemini/);
    expect(help).toContain('--advertised        Use advertised context limit (default: 200000)');

    expect(JSON.parse(runContextHealth(['--json']).stdout).contextLimit).toBe(120000);
    expect(JSON.parse(runContextHealth(['--advertised', '--json']).stdout).contextLimit).toBe(
      200000
    );

    const critical = runContextHealth(['--limit', '1']);
    expect(critical.status).toBe(1);
    expect(critical.stdout).toContain('Start a new session in your AI app');
    expect(critical.stdout).not.toContain('Claude Code session');
  });
});
