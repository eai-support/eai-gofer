---
name: swot-analysis
description: "Consolidates findings into an evidence-based SWOT with strategic implications. Use to summarize strategic position."
---

# SWOT Analysis

Summarise the strategic position in one evidence-based view, then state what it implies.

## Input

- External findings (from `pestel-scan`, `five-forces`) and internal findings (from `value-chain`, `vrio-analysis`, `competitor-benchmark`). If absent, draft from context and label items [Assumption].

## Depth

- **Quick view**: the person gives context and wants the position today. Give up to three items in each quadrant, each with its evidence, then two or three implications.
- **Full SWOT**: findings from other analyses exist. Do every step, rank each quadrant, and cross all four pairs.
- **Do not build a SWOT** when the person must choose between options that are already defined. A SWOT describes a position. It does not weigh options. Use `strategic-options`, or `decision-memo` when the choice goes to an approver. Say so.

## Method

1. Strengths and weaknesses are internal and relative to competitors.
2. Opportunities and threats are external conditions, not actions.
3. Write 3 to 5 specific items per quadrant. Attach evidence to each.
4. Rank items within each quadrant by importance.
5. Cross the quadrants (TOWS) to state implications:
   - SO: use strengths to capture opportunities.
   - WO: fix weaknesses to capture opportunities.
   - ST: use strengths to blunt threats.
   - WT: reduce exposure where weak and threatened.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A strength is a strength against a named competitor.** Write "members stay 26 months, against 17 at FitCo", not "loyal customers". If the main rivals have the same thing, it is parity. Cut it.
2. **One fact goes in one quadrant.** "Demand for home delivery is growing" as an opportunity and "we are well placed for home delivery" as a strength is one fact used twice. Test each item: would it be true if the firm did not exist? If yes, it is external.
3. **An opportunity is a condition, not an action.** "Enter Germany" is an action. The opportunity is "German demand grows 9% a year and no rival holds local stock". Actions come from crossing the quadrants.
4. **State a weakness as plainly as a strength.** A first draft writes "room to improve digital". Write "40% of bookings need a phone call; the two main rivals take all bookings online".
5. **Do not balance the grid.** Four items in every quadrant is a sign of padding. A quadrant may hold two items. Put first the item that most affects the question, and cut any item that would change no choice.
6. **A SWOT that stops at the grid is unfinished.** Each implication names the items it joins, such as "S1 with T2", and states a direction: what the firm does more of, and what it does less of. "Leverage strengths to capture opportunities" says nothing.
7. **An item with no evidence is marked.** When you draft from context, label the item [Assumption]. Do not write evidence you were not given.
8. **The SWOT does not pick the winner.** When the implications point to rival courses, list them and hand off to `strategic-options`. Do not score them here.

Read `references/worked-example.md` when the SWOT goes to a leadership team. It shows one SWOT done wrongly and then correctly.

## Output

1. SWOT grid with evidence per item.
2. Implications table: Type (SO, WO, ST, WT) | Implication.
3. Each implication names the grid items it joins.

## Quality bar

- No item appears in two quadrants.
- No actions in the opportunities quadrant.
- Implications are themes, not a list of projects.
- Every strength and weakness names the competitor it is measured against.

## Boundaries

- Not for generating or choosing strategic options: use `strategic-options`.
- Not for growth avenues: use `growth-strategy`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
