---
name: issue-tree
description: "Breaks a key question into a MECE logic tree of answerable sub-questions. Use after framing and before planning analyses."
---

# Issue Tree

Split one key question into a tree of sub-questions. Each leaf must be answerable by one analysis.

## Input

- One key question with scope (from `problem-framing`).

## Depth

- **Quick view**: the person wants a structure today. Give the outline to three levels, the leaf table, and the split logic note.
- **Full tree**: the tree will drive a workplan. Do every step, run the script, and give the diagram and the leaf table as files.
- **Do not build a tree** when the question is not yet agreed (use `problem-framing`), or when the person already holds an answer and wants it tested (use `hypothesis-map`). Say so.

## Method

1. Choose the tree type: diagnostic ("Why is X happening?") or solution ("How could we achieve X?").
2. Choose one split logic per level, for example: profit = revenue - cost; revenue = price x volume; customer segments; process steps. Do not mix logics in one level.
3. Split each node into 2 to 5 branches. Go 3 to 4 levels deep.
4. Phrase every node as a question. The children must fully answer the parent.
5. Test each level for overlaps and gaps before going deeper.
6. Prune branches that cannot change the decision.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Split by arithmetic first.** When the question is about a number, the first level is the terms that make the number, such as volume and price, or customers kept and customers lost. A list of departments or topics is not a split.
2. **Do not start with causes you already believe.** "Pricing, product, service, competition" is a list of hypotheses. It overlaps, and it has gaps. Hypotheses belong at the leaves, and in `hypothesis-map`.
3. **Test each level two ways.** Overlap: can one fact sit under two branches? Gap: name a cause that fits under no branch. If you can, the level fails.
4. **A leaf names its analysis.** If you cannot say what data answers a leaf, split it again or remove it.
5. **Uneven depth is correct.** Go deeper only where the answer can change the decision.
6. **"Other" is a warning.** A branch named "other factors" means the split logic is wrong.
7. **One question per node.** A node with "and" is usually two nodes.

## Compute and check

When you can run code, write the outline to a file and run the script in this skill's folder:

```bash
node scripts/issue-tree.mjs tree.md --out tree-files
```

The header of `scripts/issue-tree.mjs` gives the input format. The script checks the structure: every node is a question, each split has 2 to 5 branches, the numbering is complete, the depth is 3 to 4 levels, and no two branches under one parent use nearly the same words. It writes `tree.mmd`, a Mermaid diagram, and `leaves.csv`, the leaf table to fill in.

The script cannot judge whether a level is exclusive and complete. That is rule 3, and it stays with you.

When you cannot run code, apply the same checks by reading the outline, one level at a time.

Read `references/worked-example.md` before a full tree. It shows one tree done wrongly and then correctly.

## Output

1. A numbered, indented outline (1, 1.1, 1.1.1).
2. A table: Leaf question | Why it matters | Data needed.
3. A note on the split logic used at each level.
4. For a full tree where code can run: the diagram and the leaf table from the script.

## Quality bar

- Each level is mutually exclusive and collectively exhaustive.
- One split logic per level.
- Leaves are specific enough to assign to one analysis.
- The script reports no finding above minor.

## Boundaries

- Not for hypotheses or the workplan per leaf: use `hypothesis-map`.
- Not for auditing a tree that already exists: use `mece-check`.
- Hand off to: `hypothesis-map`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
