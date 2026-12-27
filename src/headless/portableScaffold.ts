import { createHash } from 'node:crypto';

import { type GoferPortableFileInput, type GoferReleaseDescriptor } from './contracts.js';
import { assertGoferReleaseDescriptor } from './releaseDescriptor.js';

const COMMAND_FILES = [
  '.gitkeep',
  '0_gofer_start.md',
  '0a_problem_validation.md',
  '10_gofer_cloud.md',
  '1_gofer_research.md',
  '2_gofer_specify.md',
  '3_gofer_plan.md',
  '4_gofer_tasks.md',
  '5_gofer_implement.md',
  '6_gofer_validate.md',
  '7_gofer_save.md',
  '7a_stakeholder_comms.md',
  '8_gofer_branding.md',
  '9_gofer_tests.md',
  'gofer_bootstrap_workspace.md',
  'gofer_check_workspace.md',
  'gofer_constitution.md',
  'gofer_diagnose.md',
  'gofer_eai_first_run.md',
  'gofer_hydrate.md',
  'gofer_personality.md',
  'gofer_plan.md',
  'gofer_side.md',
  'gofer_spec_summary.md',
  'gofer_tdd.md',
  'gofer_vocabulary.md',
  'gofer_zoom_out.md',
] as const;

const HINT_FILES = [
  'README.md',
  'examples/README.md',
  'examples/error-handling.yaml',
  'examples/logging-pattern.yaml',
  'examples/testing-pattern.yaml',
  'examples/typescript-patterns.yaml',
  'global.md',
] as const;

const MEMORY_FILES = [
  'constitution.md',
  'context-profiles.yaml',
  'decisions/000-use-adr-for-decisions.md',
  'decisions/001-di-framework.md',
  'decisions/002-module-extraction.md',
  'decisions/003-error-handling.md',
  'decisions/004-cache-eviction.md',
  'decisions/005-constants-management.md',
  'decisions/README.md',
  'diagrams/di-container.mmd',
  'diagrams/extension-activation.mmd',
  'diagrams/module-dependencies.mmd',
  'gofer-model-policy.yaml',
  'lessons.md',
] as const;

const OUTPUT_FILES = ['.gitkeep', 'codex-config-fragment.toml'] as const;

const REFERENCE_FILES = [
  'delivery-lineage.md',
  'platform/README.md',
  'platform/deployment-repo.md',
  'platform/eai-app-template.md',
  'platform/eai-config-driven-ui.md',
  'platform/eai-error-catalog.yaml',
  'platform/eai-repo-contract.md',
  'platform/eai-service-patterns.md',
  'platform/eai.md',
  'platform/vertical-template.md',
] as const;

const SCRIPT_FILES = [
  'bash/check-context-health.sh',
  'bash/check-persona-pack.sh',
  'bash/check-prerequisites.sh',
  'bash/common.sh',
  'bash/create-new-feature.sh',
  'bash/install-optional-tools.sh',
  'bash/log-stage.sh',
  'bash/mark-task-complete.sh',
  'bash/pipeline-state.sh',
  'bash/read-failed-approaches.sh',
  'bash/read-session-memories.sh',
  'bash/save-checkpoint.sh',
  'bash/setup-plan.sh',
  'bash/sync-implementation-status.sh',
  'bash/update-agent-context.sh',
  'bash/validate-artifact.sh',
  'bash/verify-task.sh',
  'bash/write-failed-approach.sh',
  'bash/write-periodic-checkpoint.sh',
  'bash/write-session-memory.sh',
  'hooks/agent-stop.mjs',
  'hooks/log-stage-launch-time.mjs',
  'hooks/post-tool-use.mjs',
  'hooks/queued-input.mjs',
  'hooks/session-lifecycle.mjs',
  'hooks/user-prompt-submit.mjs',
  'node/canonical-descriptions.mjs',
  'node/check-version-alignment.mjs',
  'node/codex-doctor.mjs',
  'node/delivery-lineage-corpus.mjs',
  'node/generate-commands.mjs',
  'node/generate-issues.js',
  'node/gofer-closed-loop-audit.mjs',
  'node/gofer-loop-audit.mjs',
  'node/gofer-performance-report.mjs',
  'node/gofer-ui-preview.mjs',
  'node/gofer-workspace-bootstrap.mjs',
  'node/gofer-workspace-check.mjs',
  'node/lib/ai-leverage-tagger.mjs',
  'node/lib/assemble-stakeholder-pack.mjs',
  'node/lib/marp-deck.mjs',
  'node/lib/mermaid-tabular-fallback.mjs',
  'node/lib/render-visual.mjs',
  'node/lib/validate-aliases.mjs',
  'node/lib/visual-counts.mjs',
  'node/lib/visual-pass-pipeline.mjs',
  'node/mermaid-export.mjs',
  'node/package-agent-plugin.mjs',
  'node/parse-stage-command.mjs',
  'node/render-delivery-lineage.mjs',
  'node/schemas/.gitkeep',
  'node/schemas/stage-command.schema.json',
  'node/sync-extension-resources.mjs',
  'node/validate-v4-resource-contract.d.mts',
  'node/validate-v4-resource-contract.mjs',
  'node/workspace-bootstrap-lib.mjs',
  'powershell/install-optional-tools.ps1',
] as const;

const SKILL_FILES = ['gofer-documentation/SKILL.md'] as const;

const TEMPLATE_FILES = [
  'agent-file-template.md',
  'assumptions-template.md',
  'audit-history-template.md',
  'brand/brand-profile-template.json',
  'brand/document-style-template.md',
  'brand/marp-theme-template.css',
  'brownfield-analysis.md',
  'business-metrics-template.md',
  'business-owner-summary-template.md',
  'build-map-template.md',
  'checklist-template.md',
  'ciso-security-summary-template.md',
  'context-bundle-template.md',
  'contract-pack-template.md',
  'cto-architecture-summary-template.md',
  'discovery-template.md',
  'delivery-lineage-template.json',
  'eai-preflight-template.md',
  'goal-ledger-template.json',
  'gofer-model-policy.yaml',
  'issues-template.md',
  'journey/base-journey.md',
  'journey/industry-variants.yaml',
  'loop-contract-template.json',
  'plan-template.md',
  'problem-brief-template.md',
  'proposal-review-template.md',
  'research-template.md',
  'reuse-scan-template.md',
  'sequence-diagrams/option-spectrum.yaml',
  'service-fit-matrix-template.md',
  'session-handoff-template.md',
  'spec-summary-template.md',
  'spec-template.md',
  'stakeholder-comms-template.md',
  'stakeholder-review-index-template.md',
  'tasks-template.md',
  'ui-preview-brief-template.md',
  'ui-review-log-template.md',
  'ui-show-and-tell-template.md',
  'visuals/.gitkeep',
  'visuals/bounded-context-map.md',
  'visuals/bounded-context-template.md',
  'visuals/c4-container-template.md',
  'visuals/c4-container.md',
  'visuals/c4-context-template.md',
  'visuals/capability-heatmap-template.md',
  'visuals/data-model-erd-template.md',
  'visuals/erd.md',
  'visuals/impact-canvas.md',
  'visuals/risk-heatmap-template.md',
  'visuals/roi-projection.md',
  'visuals/value-stream-asis.md',
  'visuals/value-stream-tobe.md',
  'working-backwards-prfaq-template.md',
] as const;

function under(root: string, files: readonly string[]): string[] {
  return files.map((file) => `.specify/${root}/${file}`);
}

/** Historical inventory retained unchanged for existing pinned release consumers. */
export const GOFER_PORTABLE_SCAFFOLD_PATHS: readonly string[] = Object.freeze(
  [
    '.specify/.gofer-version',
    '.specify/README.md',
    '.specify/spec-schema.json',
    '.specify/specs/.gitkeep',
    '.specify/state/.gitkeep',
    ...under('commands', COMMAND_FILES),
    ...under('hints', HINT_FILES),
    ...under('memory', MEMORY_FILES),
    ...under('outputs', OUTPUT_FILES),
    ...under('references', REFERENCE_FILES),
    ...under('scripts', SCRIPT_FILES),
    ...under('skills', SKILL_FILES),
    ...under('templates', TEMPLATE_FILES),
  ].sort()
);

/** Previous inventory stays pinned for releases that already declared its digest. */
const GOFER_PRIORITY_PORTABLE_SCAFFOLD_PATHS: readonly string[] = Object.freeze(
  [
    ...GOFER_PORTABLE_SCAFFOLD_PATHS,
    ...under('references', [
      'blocker-mediation.md',
      'business-updates-and-goal-checks.md',
      'priority-outcome-protection.md',
    ]),
    ...under('scripts', [
      'node/gofer-blocker-control.mjs',
      'node/gofer-delivery-check.mjs',
      'node/gofer-priority-check.mjs',
      'node/gofer-response-check.mjs',
    ]),
    ...under('templates', ['priority-plan-template.json']),
  ].sort()
);

/** Business consulting skills that `/eai` routes to on the non-app path. */
const CONSULTING_SKILL_NAMES = [
  'action-titles',
  'ai-bootcamp-design',
  'ai-disruption-assessment',
  'ai-governance-controls',
  'ai-opportunity-scan',
  'ai-readiness-assessment',
  'ai-value-capture-plan',
  'ai-value-tracker',
  'ai-workflow-redesign',
  'ai-workforce-plan',
  'appendix-builder',
  'audience-brief',
  'business-case',
  'business-object-map',
  'change-plan',
  'chart-selection',
  'competitor-benchmark',
  'compliance-obligation-map',
  'customer-journey-map',
  'customer-segmentation',
  'data-storytelling',
  'data-visualization',
  'decision-memo',
  'deck-quality-check',
  'engagement-proposal',
  'executive-summary',
  'exhibit-builder',
  'financial-model',
  'five-forces',
  'growth-strategy',
  'hypothesis-map',
  'implementation-roadmap',
  'insight-synthesis',
  'interview-synthesis',
  'issue-tree',
  'kpi-dashboard',
  'market-sizing',
  'mece-check',
  'operating-model',
  'pestel-scan',
  'pilot-to-scale-review',
  'portfolio-matrix',
  'pricing-strategy',
  'problem-framing',
  'process-mapping',
  'pyramid-structure',
  'raci-builder',
  'recommendation-deck',
  'research-synthesis',
  'risk-assessment',
  'scenario-analysis',
  'scqa-storyline',
  'sensitivity-analysis',
  'slide-copy-editor',
  'slide-layout',
  'source-validation',
  'speaker-notes',
  'stakeholder-map',
  'status-report',
  'strategic-options',
  'survey-analysis',
  'swot-analysis',
  'unit-economics',
  'value-chain',
  'visual-consistency',
  'vrio-analysis',
];

/** Method scripts, each run from its skill folder, and the shared helpers they import. */
const CONSULTING_METHOD_SCRIPTS = [
  'ai-value-capture-plan/scripts/value-capture.mjs',
  'ai-value-tracker/scripts/value-tracker.mjs',
  'business-case/scripts/business-case.mjs',
  'business-object-map/scripts/business-object-map.mjs',
  'customer-segmentation/scripts/customer-segmentation.mjs',
  'financial-model/scripts/financial-model.mjs',
  'hypothesis-map/scripts/hypothesis-map.mjs',
  'implementation-roadmap/scripts/implementation-roadmap.mjs',
  'issue-tree/scripts/issue-tree.mjs',
  'kpi-dashboard/scripts/kpi-dashboard.mjs',
  'market-sizing/scripts/market-size.mjs',
  'mece-check/scripts/mece-check.mjs',
  'operating-model/scripts/operating-model.mjs',
  'portfolio-matrix/scripts/portfolio-matrix.mjs',
  'pricing-strategy/scripts/pricing-strategy.mjs',
  'problem-framing/scripts/problem-framing.mjs',
  'process-mapping/scripts/process-mapping.mjs',
  'pyramid-structure/scripts/pyramid-structure.mjs',
  'raci-builder/scripts/raci-builder.mjs',
  'risk-assessment/scripts/risk-assessment.mjs',
  'scenario-analysis/scripts/scenario-analysis.mjs',
  'scqa-storyline/scripts/scqa-storyline.mjs',
  'sensitivity-analysis/scripts/sensitivity-analysis.mjs',
  'stakeholder-map/scripts/stakeholder-map.mjs',
  'survey-analysis/scripts/survey-analysis.mjs',
  'unit-economics/scripts/unit-economics.mjs',
  'value-chain/scripts/value-chain.mjs',
];
const CONSULTING_LIB_FILES = ['cli.mjs', 'formula.mjs', 'outline.mjs', 'text.mjs', 'xlsx.mjs'];

/** Current inventory includes the verified runtime and its full import chain. */
export const GOFER_CURRENT_PORTABLE_SCAFFOLD_PATHS: readonly string[] = Object.freeze(
  [
    ...GOFER_PRIORITY_PORTABLE_SCAFFOLD_PATHS,
    ...under('config', ['object-type-routing.json']),
    ...under('contracts', ['object-type-routing-v1.json']),
    ...under('references', [
      'agent-catalog.json',
      'issue-and-pr-titles.md',
      'mvp-capability-validation.md',
      'platform/eai-auth-access.md',
      'platform/eai-support.md',
      'verified-agent-execution.md',
      'consulting/README.md',
      'consulting/routing.md',
      ...CONSULTING_SKILL_NAMES.flatMap((name) => [
        `consulting/skills/${name}/SKILL.md`,
        `consulting/skills/${name}/references/worked-example.md`,
      ]),
      ...CONSULTING_METHOD_SCRIPTS.map((file) => `consulting/skills/${file}`),
      ...CONSULTING_LIB_FILES.map((file) => `consulting/lib/${file}`),
    ]),
    ...under('scripts', [
      'bash/verify-object-type-routing-workspace.sh',
      'node/eai-app-template-readiness.mjs',
      'node/gofer-acceptance-check.mjs',
      'node/gofer-agent-catalog.mjs',
      'node/gofer-local-settings-cleanup.mjs',
      'node/gofer-pre-edit-check.mjs',
      'node/gofer-surface-update.mjs',
      'node/object-type-routing-phase-bundle.mjs',
      'node/validate-object-type-identifiers.mjs',
      'node/validate-object-type-routing-workspace.mjs',
      'node/gofer-host-capability.mjs',
      'node/gofer-live-routing.mjs',
      'node/gofer-local-isolation.mjs',
      'node/gofer-native-adapter.mjs',
      'node/gofer-native-runtime.mjs',
      'node/gofer-trusted-evaluator.mjs',
      'node/gofer-trusted-benchmark.mjs',
      'node/gofer-trust-bootstrap.mjs',
      'node/gofer-local-capability-issuer.mjs',
      'node/gofer-run-verified-task.mjs',
      'node/gofer-runtime-ledger.mjs',
      'node/gofer-verified-execution.mjs',
      'node/gofer-execution-recovery.mjs',
      'node/gofer-execution-metrics.mjs',
      'node/gofer-benchmark.mjs',
      'node/gofer-benchmark-signer.mjs',
      'node/gofer-benchmark-executor.mjs',
      'node/gofer-native-benchmark-dispatch.mjs',
      'node/gofer-independent-reviewer.mjs',
      'node/gofer-encrypted-key.mjs',
      'node/gofer-tty-prompt.mjs',
      'node/gofer-verifier-key-ceremony.mjs',
      'node/gofer-benchmark-sign.mjs',
      'node/gofer-claude-adapter.mjs',
      'node/gofer-grok-adapter.mjs',
      'node/gofer-worktree-layout.mjs',
      'node/gofer-heldout-corpus.mjs',
      'node/gofer-heldout-verifier.mjs',
      'node/gofer-heldout-snapshot.mjs',
      'node/gofer-semantic-drift.mjs',
      'node/gofer-typesafe-credentials.mjs',
      'node/gofer-reviewed-learning.mjs',
    ]),
    ...under('config', ['typesafe-semantic-review.json', 'typesafe-learning-review.json']),
    ...under('schemas', [
      'gofer-learning-trace-v1.json',
      'object-type-identifier-audit-v1.schema.json',
      'object-type-routing-phase-bundle-v1.schema.json',
    ]),
    ...under('templates', [
      'business-scenarios-template.json',
      'release-capability-ledger-template.md',
    ]),
  ].sort()
);

const PORTABLE_PATHS = new Set(GOFER_CURRENT_PORTABLE_SCAFFOLD_PATHS);
const RELEASE_INVENTORIES = new Map(
  [
    GOFER_PORTABLE_SCAFFOLD_PATHS,
    GOFER_PRIORITY_PORTABLE_SCAFFOLD_PATHS,
    GOFER_CURRENT_PORTABLE_SCAFFOLD_PATHS,
  ].map((paths) => [createGoferScaffoldInventoryDigest(paths), paths])
);

/** Hash the sorted newline-delimited path inventory used by scaffold consumers. */
export function createGoferScaffoldInventoryDigest(paths: readonly string[]): string {
  return createHash('sha256')
    .update(`${[...paths].sort().join('\n')}\n`)
    .digest('hex');
}

/** Select the known inventory pinned by the immutable release descriptor. */
export function getGoferPortableScaffoldPaths(
  goferRelease: Readonly<GoferReleaseDescriptor>
): readonly string[] {
  assertGoferReleaseDescriptor(goferRelease);
  const paths = RELEASE_INVENTORIES.get(goferRelease.inventoryDigest);
  if (!paths) {
    throw new Error(`Gofer ${goferRelease.ref} inventory digest does not match its descriptor.`);
  }
  return paths;
}

/** Distinguishes release-owned scaffold files from feature and runtime state. */
export function isPortableGoferScaffoldPath(path: string): boolean {
  return PORTABLE_PATHS.has(path);
}

/** Rejects runtime state and feature files that are not declared export evidence. */
export function assertPortableOrDeclaredGoferFiles(
  files: readonly GoferPortableFileInput[],
  declaredEvidencePaths: ReadonlySet<string>
): void {
  for (const file of files) {
    if (!isPortableGoferScaffoldPath(file.path) && !declaredEvidencePaths.has(file.path)) {
      throw new Error(`Gofer export contains undeclared runtime file: ${file.path}`);
    }
  }
}

/** Requires the exact runtime release inventory and matching root version marker. */
export function assertPortableGoferScaffold(
  files: readonly GoferPortableFileInput[],
  goferRelease: Readonly<GoferReleaseDescriptor>
): void {
  const inventory = getGoferPortableScaffoldPaths(goferRelease);

  const filesByPath = new Map(files.map((file) => [file.path, file]));
  for (const path of inventory) {
    if (!filesByPath.has(path)) {
      throw new Error(`Gofer ${goferRelease.ref} scaffold is missing ${path}`);
    }
  }

  const releasePaths = new Set(inventory);
  for (const file of files) {
    if (isPortableGoferScaffoldPath(file.path) && !releasePaths.has(file.path)) {
      throw new Error(`Gofer ${goferRelease.ref} scaffold does not declare ${file.path}`);
    }
  }

  const marker = filesByPath.get('.specify/.gofer-version');
  if (marker?.encoding !== 'utf8' || marker.content.trim() !== goferRelease.version) {
    throw new Error(`.specify/.gofer-version must contain ${goferRelease.version}.`);
  }
}
