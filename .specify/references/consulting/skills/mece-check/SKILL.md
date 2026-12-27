---
name: mece-check
description: "Audits any list, tree, segmentation or framework for overlaps, gaps and mixed logic. Use to test a structure before use."
---

# MECE Check

Test a structure for Mutually Exclusive and Collectively Exhaustive logic, and fix it.

## Input

- Any structure: a list, issue tree, pyramid, segmentation, set of options, or slide sections.

## Depth

- **Quick view**: the structure is one short list. Do the exclusive and exhaustive tests, give the verdict and the two or three issues that matter.
- **Full audit**: the structure will drive work or a document. Do every step, run the script, and give the issue table and the revised structure.
- **Do not audit** when there is no structure yet. To build one, use `issue-tree`, `pyramid-structure` or `customer-segmentation`. Say so.

## Method

1. Name the parent: what the set must fully cover.
2. Name the split dimension of each level.
3. Exclusive test: for each pair, can one item belong to both? If yes, record an overlap.
4. Exhaustive test: does the set fully cover the parent? If an "other" bucket would be large, record a gap.
5. Level test: are all items at the same level of detail?
6. Dimension test: does one level mix two logics, such as region and product?
7. Phrasing test: are items parallel in form?
8. Propose the smallest change that fixes each issue.

## Judgment rules

These are the errors a first audit makes most often. Check each one before you present.

1. **Name the dimension before you test.** Write what each level splits by, in two or three words, such as "by cost type". If you cannot, mixed logic is the main finding, and the overlaps follow from it.
2. **Test with a real case, not with the labels.** Take one real member, such as one cost line or one customer, and place it. Two labels that read differently can hold the same member. Two that read alike can be distinct.
3. **Renaming "other" does not close a gap.** List what sits in it. A member that is large, or that could change the decision, gets its own branch.
4. **Read the parent's limits.** The set must cover the parent as worded: its period, its units, its places. Most gaps are a case the parent includes and no item does.
5. **The verdict follows the worst issue.** One true overlap or gap means Not MECE. Keep "Minor issues" for level and phrasing faults.
6. **Repair, do not rebuild.** Keep the author's items and intent. Move, merge, split or reword. A new structure is another method's work.
7. **Ask whether the set must be MECE.** A set that will be summed, assigned to owners or used to split work must be. A list of examples must not repeat, and need not be complete. Say which case this is.
8. **A clean script run is not a verdict.** The script reads words. Rules 2 and 4 are tests of meaning, and they stay with you.

## Compute and check

When you can run code, write the structure to a file and run the script in this skill's folder:

```bash
node scripts/mece-check.mjs structure.md --out audit
```

The header of `scripts/mece-check.mjs` gives the input format. The script reports two items with nearly the same words (as siblings or under two branches), a child that repeats its parent, an "other" branch, a level with one branch, a level whose items start or end with different words, uneven depth, and an item that joins two things. It writes `findings.csv`, the start of the issue table, and `structure.mmd`, a Mermaid diagram that marks the items with findings.

- A `blocker` finding means the numbering is broken. Fix the input first.
- A `major` finding is a likely overlap or gap. Confirm it with a real case, then report it.
- A `minor` finding is a sign of mixed logic or uneven level. Consider it.

The script cannot judge whether two items with different words hold the same members, or whether a level covers its parent. It says so in its output. Say so in yours.

When you cannot run code, apply the same checks by reading the structure, one level at a time.

Read `references/worked-example.md` before a full audit. It shows one audit done wrongly and then correctly.

## Output

1. Verdict: MECE, Minor issues, or Not MECE.
2. Issue table: Item | Issue (overlap, gap, level, mixed logic, phrasing) | Evidence | Fix.
3. The revised structure.
4. For a full audit where code can run: the findings table and the diagram from the script, and what you tested by judgment.

## Quality bar

- Every issue cites the items involved.
- Fixes keep the original intent.
- The script reports no finding above minor on the revised structure.

## Boundaries

- Not for building a new structure from nothing: use `issue-tree`, `pyramid-structure`, or `customer-segmentation`.
- Not for a full deck review: use `deck-quality-check`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
