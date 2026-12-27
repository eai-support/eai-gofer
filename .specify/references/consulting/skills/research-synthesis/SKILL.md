---
name: research-synthesis
description: "Synthesizes desk research such as reports, articles and filings into sourced findings. Use for secondary research."
---

# Research Synthesis

Turn a pile of secondary sources into clear, sourced findings that answer specific questions.

## Input

- Secondary sources (ideally rated by `source-validation`) and the questions to answer (from `issue-tree` or `hypothesis-map`).

## Depth

- **Quick view**: the person has a few sources and one or two questions. Give the findings table, the conflicts and the gaps from those sources alone.
- **Full synthesis**: the findings feed a report. Do every step, map every source to a question, and cite the place in each source.
- **Do not synthesise** when the sources are unrated and they disagree on the main figure (use `source-validation` first), when the material is interview notes (use `interview-synthesis`), or when the person wants the conclusion across workstreams (use `insight-synthesis`). Say so.

## Method

1. List the questions. Map each source to the questions it informs.
2. Extract facts with a citation for each fact.
3. Cluster facts by question, then by theme.
4. Reconcile conflicts: explain differences in definitions, dates, or methods. Do not average them away.
5. Write one finding per cluster as a full sentence.
6. Rate confidence (High, Medium, Low) from source quality and agreement.
7. List gaps: questions the sources do not answer.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A tour of the sources is not a synthesis.** "Report A says, report B says" leaves the work to the reader. Organise by question. Each finding answers one question and draws on every source that informs it.
2. **Check that the source says what the finding says.** Compare the measure, the place, the year and the scope. "Electric vehicles" is not "electric cars". A UK question is not answered by a European figure. Cite the page or section.
3. **A forecast is not a fact.** "The market will reach 9 billion by 2030" is not today's size. Keep three things apart: what a source measured, what it forecasts, and what its author thinks.
4. **Sources that repeat one origin are one source.** Trace each figure to where it was first published. An article that quotes a report adds no evidence. Count origins.
5. **Do not average figures that conflict.** Two figures differ for a reason: definition, date or method. Find it. Then use the figure that fits the question, or give both with what each one measures.
6. **A finding carries its date and its scope.** Write "sales were 240 million pounds in 2024, England only (regulator, 2025)", not "the market is large and growing". Do not write a recommendation. That is the work of `insight-synthesis`.
7. **Confidence is earned.** High needs two independent origins that agree, with a stated method. One origin is Medium at most. A seller's claim with no source is Low, however sure it sounds.
8. **Do not stretch a near fact over a gap.** When no source answers the question, say so in the gaps list, and say what would close the gap. One year of growth is not a trend.

Read `references/worked-example.md` when the findings will be cited in a report. It shows one synthesis done wrongly and then correctly.

## Output

1. Findings table: Question | Finding | Key evidence | Sources | Confidence.
2. Conflicts and how they were resolved.
3. Gaps and suggested ways to close them.
4. A count of independent origins for each finding.

## Quality bar

- Every finding cites at least one source.
- Findings state facts, not recommendations.
- Each finding matches its source in measure, place, year and scope, and no forecast is given as a fact.

## Boundaries

- Not for rating source credibility: use `source-validation` first.
- Not for interview notes: use `interview-synthesis`. Not for questionnaire data: use `survey-analysis`.
- Not for cross-workstream conclusions: use `insight-synthesis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
