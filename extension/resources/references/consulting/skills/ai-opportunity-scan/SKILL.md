---
name: ai-opportunity-scan
description: "Finds and ranks AI uses by value, effort, risk and data readiness. Use to answer what AI can do for a client."
---

# AI Opportunity Scan

Show where AI can create the most value in a client's business, in the client's own language.

## Input

- The business unit or processes in scope, the industry, main costs, volumes, and pain points. Interview notes, process maps, and documents help.

## Depth

- **Quick view**: the person names one function and wants a first list today. Do steps 2, 3 and 5 for up to ten activities. Give a value figure only where volume and time are known.
- **Full scan**: volumes and costs exist. Do every step, with a formula for each figure.
- **Do not scan** when the person has already chosen the use. Use `business-case` to fund it, `ai-bootcamp-design` to test it, or `ai-workflow-redesign` to design the work. Say so.

## Method

1. Set the scope and the value lens: cost, revenue, quality, risk, or speed.
2. List the work in scope by activity or process step. Reuse `process-mapping` or `value-chain` output when it exists.
3. For each activity, name the AI pattern that could change it: draft, summarise, classify, extract, answer questions, predict, recommend, optimise or schedule, check, or route work. Describe each use as a change in the work, in plain words.
4. Estimate gross value at stake per year. For time: volume x share of items AI can handle x time saved per item x loaded hourly cost. For revenue: volume x uplift x margin. Label each figure [Estimate] gross capacity, not savings, and show its inputs.
5. Rate three scores from 1 to 5, where 5 is always best: effort (1 very hard, 5 easy), risk (1 high or blocked, 5 low), and data readiness (1 not available, 5 ready). Ease is their average. Risk covers errors, privacy, harm to customers, and regulation. A risk score of 1 holds the use until `ai-governance-controls` clears it.
6. Rank the uses on a value-versus-ease matrix. Expect most value from a few uses; do not spread effort across many.
7. Where industry evidence exists, show adoption and reported returns for similar uses, with sources.
8. Pick 3 to 5 priority uses and state the next step for each.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Start from the work and the money, not from the technology.** A list sorted by tool (a chatbot, a copilot, document reading) finds uses with no cost behind them. List the activities with volume and cost first. Give an AI pattern only to those.
2. **Gross capacity is not a saving.** Never add the value column into a total benefit, and never call it a saving. `ai-value-capture-plan` turns hours into budget results. Hand off; do not do that work here.
3. **Size each use on the share AI can handle.** A first draft applies the time saved to all the volume and all the minutes. Complex and unusual items stay with people. State the share and its basis.
4. **The ease average hides a blocker.** A use with data readiness 1 or risk 1 can still rank high. Any score of 1 takes the use off the priority list, whatever its value. Name what would clear it.
5. **Do not rank what you cannot size.** A use with no volume or time gets "not sized" and a question for its owner. It does not get a guess that sits beside measured uses.
6. **Count each hour once.** Two uses on the same activity share its hours. Do not add both values.
7. **Priorities mean saying no.** Fifteen "quick wins" give the client nothing to fund. Name the uses you ranked low and why. Give each priority an owner and the method that comes next.

Read `references/worked-example.md` before a scan goes to an executive team. It shows one scan done wrongly and then correctly.

## Output

1. Use list: Use | Activity | AI pattern | Value at stake | Effort | Risk | Data readiness | Ease | Priority.
2. Value-versus-ease matrix as a table or chart.
3. Priority uses with next steps, written for a reader who is new to AI.
4. The uses held or not sized, each with what would clear it.

## Quality bar

- Each value figure shows its formula and inputs, and is labelled gross capacity.
- Each use describes a change in the work, not a tool.
- No priority use has a score of 1, and no total is called a saving.

## Boundaries

- Not for redesigning the chosen workflow: use `ai-workflow-redesign`.
- Not for the investment case: use `business-case`.
- Not for organisation-wide readiness: use `ai-readiness-assessment`.
- Not for testing one use on client data: use `ai-bootcamp-design`.
- Not for ranking existing business units: use `portfolio-matrix`.
- Not for decisions on existing AI pilots: use `pilot-to-scale-review`.
- Not for AI's effect on the whole industry: use `ai-disruption-assessment`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
