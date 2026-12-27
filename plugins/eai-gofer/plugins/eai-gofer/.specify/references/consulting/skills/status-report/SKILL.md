---
name: status-report
description: "Writes a programme status report: RAG ratings, milestones, issues, actions and decisions needed. Use for steering updates."
---

# Status Report

Give the steering committee an honest one-page view of progress, and the decisions it must make.

## Input

- The roadmap (from `implementation-roadmap`), updates from workstream leads, KPI definitions and targets (from `kpi-dashboard`) with current values, and the risk register (from `risk-assessment`).

## Depth

- **Quick view**: the person gives a few facts and wants the page today. Write the one-page status from those facts. Mark each rating that has no agreed rule [Assumption].
- **Full report**: the roadmap, KPIs and risk register exist. Write the page and the logs.
- **Do not write a status report** when what the person needs is one decision from a sponsor, even when they call it a status report. Stop here. Say in your first line that a decision memo fits and why, then write it with `decision-memo`: the decision first, then the options, and the remaining status in one line. When the plan itself must change, use `implementation-roadmap` and say so.

## Method

1. State the reporting period and the audience.
2. Set RAG rules before rating. For KPIs, use the thresholds from `kpi-dashboard`. For milestones and budget, use measurable rules, for example: Green is less than 2 weeks late and less than 5% over budget; Amber is 2 to 4 weeks late or 5% to 10% over, and the team can recover it; Red is worse than Amber, and the steering committee must help.
3. Rate overall status and each workstream from milestone dates, budget, and KPI results, not opinion.
4. Show milestones: planned date, forecast date, and status.
5. Show benefits and KPIs against target.
6. List the top risks from the risk register, with their trend since the last report.
7. Keep logs of issues (problems happening now), actions, and decisions. Give each item one owner and a due date.
8. For each Amber or Red item, give the path to green: action, owner, and date.
9. List each decision needed from the steering committee in one line, with owner and deadline. For a reasoned recommendation, use `decision-memo`.
10. Give the plan for the next period.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A report that is Green until the week it is Red is false.** Rate from the forecast, not from the work done so far. A milestone whose forecast has slipped, or whose date depends on something not yet agreed, is Amber now.
2. **Every rating shows its trend.** Write last period's rating beside this one, such as "Amber, was Green". With no earlier report, write "first report".
3. **Put the rule beside the rating.** Write "Amber: 4 weeks late; the rule is 2 to 4 weeks". A rating with no rule is an opinion.
4. **Every Amber or Red carries a path or an ask.** A Red item that asks the committee for nothing is noise. Say what the committee must do, by when, and what happens if it does not.
5. **Report results, not activity.** "Held six workshops" is activity. Give planned date against forecast date, budget against forecast, and KPI against target.
6. **The overall rating is not an average.** Two Green workstreams do not cancel one Red. The overall rating is the worst rating of a workstream that the end date or the budget depends on.
7. **Never invent an owner, a date or a figure.** When the input gives none, name a role and mark it [Assumption], or write [to confirm].
8. **The status is one page: at most 400 words, tables counted.** It opens with the overall rating and the decisions needed. It has no background section.

Read `references/worked-example.md` before the first report of a programme. It shows one report done wrongly and then correctly.

## Output

1. One-page status: Overall RAG, Workstream RAG table, Milestones, Budget (plan, actual, forecast), KPIs, Top risks, Decisions needed, Next period.
2. Log tables for Issues, Actions, and Decisions: Item | Owner | Due date | Status.

When a document or slide file is wanted, hand the finished page to a file skill of the host.

## Quality bar

- Ratings follow the stated rules. A green summary never hides red details.
- Every open item has one owner and a date.
- Each rating shows its rule and its trend, and each Amber or Red has a path or an ask.
- The status page is at most 400 words, with no invented owner or date.

## Boundaries

- Not for building the risk register: use `risk-assessment`. In a RAID log, take risks from it and dependencies from `implementation-roadmap`.
- Not for defining KPIs: use `kpi-dashboard`.
- Not for re-planning the programme: use `implementation-roadmap`.
- Not for a stand-alone decision request: use `decision-memo`.
- Not for an AI use's realised return: use `ai-value-tracker`; report its figures here.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
