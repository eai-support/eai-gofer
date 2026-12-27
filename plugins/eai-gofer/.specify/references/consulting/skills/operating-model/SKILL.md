---
name: operating-model
description: "Designs a target operating model: structure, processes, people, governance and technology. Use for organization redesign."
---

# Operating Model

Design how the organisation must work to deliver the strategy.

## Input

- The strategy, current organisation data, and design constraints.

## Depth

- **Quick view**: the person wants a first shape today. Write the principles and one line of current and target for each of the seven elements. Say what is still open.
- **Full design**: the model will be reviewed and decided. Do every step, run the script, and give the table and the diagram.
- **Do not design an operating model** when the request is who does what in one process or team (use `raci-builder`), or the plan to move from the current state to the target (use `implementation-roadmap`). Say so.

## Method

1. Write 5 to 7 design principles that come from the strategy.
2. Describe the current state and the target state for each element:
   - Structure: organisation type (functional, divisional, matrix), spans, and layers.
   - Processes: the key end-to-end processes. Map one process in detail with `process-mapping`.
   - People: roles, capabilities, and sizing.
   - Governance: run-state forums, decision rights, and cadence.
   - Technology and data: core systems and data ownership.
   - Locations and sourcing: in-house, shared services, or outsourced.
   - Performance management: how results are measured.
3. For structure choices, compare 2 to 3 options against the design principles.
4. List the gaps between current and target.

## Judgment rules

Check each one before you present.

1. **A principle must rule something out.** "Customer-centric" forbids nothing, so it settles no choice. Write each principle so that a named design option fails it.
2. **Design the work before the boxes.** A first draft starts with the organisation chart. Settle the processes and who decides first. Then draw the units that hold them.
3. **Describe current and target at the same grain.** "Branch processes" against "standard national processes" shows no gap that anyone can size. Count the teams, roles, systems and forums on both sides.
4. **An unchanged element needs a reason.** A target equal to the current state is a skipped element or a choice. Say which. A new structure on the old measures pulls people back to the old way.
5. **Every capability has one home.** A capability with no unit will not be built. A capability with two will be fought over.
6. **One forum takes each decision.** "A steering committee" assigns nothing. List the decisions the strategy turns on, and give each to one forum.
7. **A gap is a change that one person owns.** "Standardise the processes" repeats the target. State what moves, starts or stops, and name the owner.
8. **State what the chosen structure costs.** Score the options against each principle. Say which principle the recommended option serves least well.

## Compute and check

When you can run code, write the model to a JSON file and run the script in this skill's folder:

```bash
node scripts/operating-model.mjs model.json --out model-files
```

The header of `scripts/operating-model.mjs` gives the input format. The script checks that all seven elements are present, that each target differs from the current state, that each gap has an owner, that each target names a principle, that each principle says what it rules out and the list is within the limit, that each capability has a home in the structure, and that each key decision goes to one forum. It writes `operating-model.csv`, the model table, and `operating-model.mmd`, a Mermaid diagram.

- A `blocker` finding means do not present the model.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot judge whether a target is the right design. That stays with you.

When you cannot run code, apply the same checks by reading the table, one element at a time.

Read `references/worked-example.md` before a full design. It shows one model done wrongly and then correctly.

## Output

1. Operating model table: Element | Current | Target | Gap.
2. Structure options with trade-offs and the recommended option.
3. For a full design where code can run: the table and the diagram from the script, and its findings.

## Quality bar

- Every target choice traces to a design principle.
- Decision rights are stated at the forum level.
- The script reports no finding above minor.

## Boundaries

- Not for role-level responsibilities: use `raci-builder`.
- Not for the transition plan or programme governance: use `implementation-roadmap`.
- Not for the people transition: use `change-plan`.
- Not for how AI changes roles and skills: use `ai-workforce-plan`.
- Not for AI risk tiers and controls: use `ai-governance-controls`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
