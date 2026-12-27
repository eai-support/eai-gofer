---
name: pyramid-structure
description: "Structures an argument as a Minto pyramid: governing thought, MECE key lines and support. Use to organize a recommendation."
---

# Pyramid Structure

Arrange the argument top-down, so the answer comes first and every point supports the one above it.

## Input

- The answer (from `insight-synthesis`) and the supporting findings.

## Depth

- **Quick view**: the person wants the shape of the argument today. Give the governing thought and the key lines, and say which key line still lacks evidence.
- **Full pyramid**: a document will be built on it. Do every step, run the script, and give the pyramid, the logic check and the diagram.
- **Do not build a pyramid** when the findings have no answer yet (use `insight-synthesis`), or when the person wants only the opening (use `scqa-storyline`). Say so.

## Method

1. Put the governing thought at the top: the answer from `insight-synthesis`, worded for this audience.
2. Ask the question the governing thought raises (why, how, or what).
3. Answer it with 3 to 5 key lines. Prefer an inductive group (parallel reasons). Use a deductive chain only when the logic must build step by step.
4. Under each key line, add 2 to 4 supporting points with evidence.
5. Vertical check: each level answers the question the level above raises.
6. Horizontal check: each group is MECE, of the same kind, and in a deliberate order (time, structure, or importance).
7. Each key line must be a summary statement, not a topic label.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **The top is an answer the reader can refuse.** "Review of the claims model" cannot be refused, so it says nothing. Write the sentence the reader must say yes or no to.
2. **One question, one kind of answer.** "Why?" gets reasons. "How?" gets steps. A group with three reasons and one step answers two questions. Move the step to its own level.
3. **Section names are not key lines.** "Background", "Risks" and "Next steps" are containers from a deck. Write what each one proves, as a sentence. Background belongs in the opening, not in the pyramid.
4. **A key line adds the "because".** A key line that says the governing thought again in other words proves nothing. Each one must be new to a reader who has read the top.
5. **Summarise the support, do not list it.** A key line states what its points show together. If the key line is only its first point, or if one point can go with no loss, rewrite the group.
6. **Put the objection in.** Read the key lines alone as the reader with most to lose. If that reader's first objection has no key line, the pyramid is not complete.
7. **Support is evidence.** Each support point is a fact with a figure or a source. An opinion under a key line is another key line with no support.
8. **Choose the order and say it.** Order by importance, by time or by structure. An order that only follows the sequence of the work tells the reader nothing.

## Compute and check

When you can run code, write the pyramid to a file and run the script in this skill's folder:

```bash
node scripts/pyramid-structure.mjs pyramid.md --out pyramid.mmd
```

The header of `scripts/pyramid-structure.mjs` gives the input format. The script checks that the governing thought is one sentence and is an answer, that there are 2 to 5 key lines, that each key line is a full sentence, that no group mixes reasons and steps, that each key line has support, and that no key line repeats the top or another key line. It writes a Mermaid diagram of the pyramid.

- A `blocker` finding means the top is not an answer. Do not present the pyramid.
- Fix each `major` finding.
- A `minor` finding is a point to consider, such as support with no figure.

The script reads words and shape. It tells a step from a reason by the first word, so check that result. It cannot judge whether the key lines prove the governing thought. Rules 5 and 6 stay with you.

When you cannot run code, apply the same checks by reading the pyramid, one level at a time.

Read `references/worked-example.md` before a full pyramid. It shows one pyramid done wrongly and then correctly.

## Output

1. Indented pyramid with each level labelled: governing thought, key lines, support with evidence.
2. Logic check: vertical and horizontal results, and fixes made.
3. For a full pyramid where code can run: the diagram from the script, and its findings.

## Quality bar

- Reading only the key lines proves the governing thought.
- No key line overlaps another.
- The script reports no finding above minor.

## Boundaries

- Not for the opening: use `scqa-storyline`.
- Not for a stand-alone structure audit: use `mece-check`.
- Hand off to: `recommendation-deck`, `executive-summary`, `decision-memo`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
