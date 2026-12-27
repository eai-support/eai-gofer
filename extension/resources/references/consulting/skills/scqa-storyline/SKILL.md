---
name: scqa-storyline
description: "Writes the Situation, Complication, Question, Answer opening of a storyline. Use to start any deck, memo or presentation."
---

# SCQA Storyline

Write the opening that makes the audience want the answer, then gives it.

## Input

- The answer (from `insight-synthesis`), the context, and the audience (from `audience-brief` if available).

## Depth

- **Quick view**: the person wants an opening for an email or a short note. Give the four parts in one short paragraph and the one-sentence version.
- **Full opening**: the opening will start a deck or a memo. Do every step, run the script on the working draft, and give all three outputs.
- **Do not finish the opening** when there is no answer yet. Draft the first three parts, mark the answer as open, and use `insight-synthesis`. Do not invent a recommendation. For the argument under the answer, use `pyramid-structure`. Say so.

## Method

1. Situation: a fact the audience already accepts. Keep it short and uncontroversial.
2. Complication: what changed, or the tension that makes the situation unstable.
3. Question: the question the complication raises. It may stay implied.
4. Answer: the governing thought. Take it from `insight-synthesis` and refine only the wording.
5. Choose the order:
   - Standard (S-C-Q-A) for most audiences.
   - Direct (A, then S-C) for senior or time-poor audiences.
   - Concern-led (C-S-A) when the audience already feels the problem.
6. Keep the whole opening to 4 to 6 sentences.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **The situation is what the reader nods to.** A situation with "must", "problem" or "too slow" is already the argument. A reader who disputes the first sentence reads the others as a defence. Move the judgment to the complication.
2. **The complication is a change, not a complaint.** "Costs are high" is the situation said unhappily. Say what changed, since when and by how much, and why it cannot wait.
3. **The complication decides the question.** Cover the answer and read only the situation and the complication. Write the question the reader would then ask. If your question is a different one, the complication is wrong or the question is.
4. **One complication, one question.** Two complications raise two questions, and the answer can resolve one. Keep the one this answer resolves.
5. **The answer is the recommendation, not the agenda.** "We reviewed three options" describes the work. State what to do or what is true, with the number.
6. **Answer in the question's terms.** A "how" question gets an action. A "should we" question gets yes or no, and the reason. Repeat the question's measure and date in the answer.
7. **Keep the argument out.** The reasons belong under the answer, in `pyramid-structure`. An opening that proves its answer is a summary, and it runs past 6 sentences.
8. **Write the question even when you will not say it.** An implied question that was never written is how the answer drifts from the complication.

## Compute and check

When you can run code, write the working draft to a file and run the script in this skill's folder:

```bash
node scripts/scqa-storyline.mjs draft.md --out storyline.csv
```

The header of `scripts/scqa-storyline.mjs` gives the input format and the length limits. Write all four parts in standard order in the working draft, even when you will present another order. The script checks that the four parts are present and in order, that the situation holds no word the reader could dispute, that the complication states a change, that the question is one question, that the answer is not a description of the work, and that each part is within its length limit. It writes a CSV table of the parts with their findings.

- A `blocker` finding means a part is missing or repeated.
- Fix each `major` finding.
- A `minor` finding is a point to consider.

Two checks are a guide only. The script tests whether the question shares words with the complication, and the answer with the question. It cannot judge whether the question follows, or whether the answer answers it. Rules 3 and 6 stay with you.

When you cannot run code, apply the same checks by reading the draft, one part at a time.

Read `references/worked-example.md` before a full opening. It shows one opening done wrongly and then correctly.

## Output

1. The SCQA, labelled.
2. The recommended order and why.
3. A one-sentence version for an elevator pitch or email subject.
4. For a full opening where code can run: the script's findings on the working draft.

## Quality bar

- The audience would agree with the situation.
- The answer responds to the question raised, exactly.
- The script reports no finding above minor.

## Boundaries

- Not for the supporting argument: use `pyramid-structure`.
- Not for the slide plan: use `recommendation-deck`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
