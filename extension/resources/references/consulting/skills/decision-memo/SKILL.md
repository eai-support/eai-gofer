---
name: decision-memo
description: "Writes a stand-alone memo asking for one decision: options, recommendation, risks and deadline. Use when approval is needed."
---

# Decision Memo

Write a narrative memo that lets a decision forum approve, reject, or amend one decision.

## Input

- The decision needed, the options, the analysis behind them, and the forum and deadline.

## Depth

- **Quick view**: the person gives the decision, the options and a few facts, and wants a memo today. Write one page of 400 to 600 words from those facts alone.
- **Full memo**: the analysis exists. Take every figure from it. Write up to 4 pages, about 2,000 words.
- **Do not write a decision memo** when there is nothing to approve: use `status-report` for a progress update, and `executive-summary` for the front page of a finished deck. When nobody has compared the options yet, use `strategic-options` first. Say so.

## Method

1. Header: decision requested, decision maker or forum, date needed.
2. Recommendation: one paragraph.
3. Context: why this decision, why now, and the cost of delay.
4. Options considered, including do nothing, with benefits and drawbacks.
5. Rationale for the recommendation, with evidence.
6. Financial summary (from `business-case` if available).
7. Risks and mitigations. Include dissenting views fairly.
8. Implementation and next steps if approved.
9. The ask, in one sentence.
10. Write in prose for a reader with no prior context. Keep it to 1 to 4 pages.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **The memo recommends one option.** A first draft describes the options evenly and leaves the choice to the forum. Name the recommended option in the header and in the first paragraph. If the facts cannot separate the options, say which fact would, and ask for the decision to get it.
2. **Show the cost of the recommendation beside its benefit.** A draft says what the recommended option gains and hides what it costs. State the money, the time, and what the forum gives up, in the recommendation paragraph. Do not leave them for the risks section.
3. **Do nothing is a real option with a cost.** Do not write it as an option nobody could choose. Give the cost of delay from the source, or mark it [to confirm].
4. **Judge every option on the same measures.** A draft lists benefits for the favoured option and drawbacks for the others. Put all options in one table with the same three or four measures.
5. **A fact that breaks the recommendation goes on the page.** When two facts conflict, such as a start date before a lead time ends, say so and say how the recommendation deals with it.
6. **Write the strongest objection as its owner would.** Then say why the recommendation stands, or what would change it. Do not weaken the objection.
7. **One memo asks for one decision.** If the request holds two, write the memo for the first and make the second a next step.
8. **The ask is one sentence that the forum can minute.** It states what is approved, the amount and the date. "Support for the direction" is not an ask.
9. **Never invent an owner, a date or a figure, and count the words.** When the source gives none, name a role and mark it [Assumption], or write [to confirm]. Count the memo with its headings and tables. A quick view above 600 words is too long: shorten the rationale and the risks, not the ask.

Read `references/worked-example.md` when the memo goes to a board or a committee. It shows one memo done wrongly and then correctly.

## Output

The memo, with the sections above as headings.

When a document file is wanted, hand the finished memo to a file skill of the host.

## Quality bar

- One decision, stated in the first lines.
- A reader with no context can decide from the memo alone.
- The recommended option and its cost are in the first paragraph.
- No owner, date or figure is invented, and the length is within the limit.

## Boundaries

- Not for summarising an existing deck: use `executive-summary`.
- Not for the financial case itself: use `business-case`.
- Not for a routine progress update: use `status-report`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
