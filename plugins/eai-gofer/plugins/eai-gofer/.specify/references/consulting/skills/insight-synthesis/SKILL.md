---
name: insight-synthesis
description: "Combines findings across workstreams into ranked so-what insights and one answer. Use to form a point of view."
---

# Insight Synthesis

Turn findings from many analyses into a short, ranked set of insights and one answer.

## Input

- Findings from `research-synthesis`, `interview-synthesis`, `survey-analysis`, and the analysis skills, plus the key question and hypotheses. Run the per-source skills on raw material first.

## Depth

- **Quick view**: the person lists a few findings and wants the answer today. Give the one-sentence answer, up to three insights, and the status of each hypothesis.
- **Full synthesis**: several workstreams have reported. Do every step, and trace each insight to its findings.
- **Do not synthesise** when the input is raw material of one kind (use `interview-synthesis`, `research-synthesis` or `survey-analysis`), when there is one analysis to tell (use `data-storytelling`), or when the answer exists and needs arranging (use `pyramid-structure`). Say so.

## Method

1. Collect all findings in one list, with their source analysis.
2. For each candidate insight, write three parts: observation (what we see), implication (so what), action (now what).
3. Triangulate: keep an insight only if two or more independent findings support it, or label it as single-source.
4. Resolve contradictions. Explain which evidence wins and why.
5. Mark each hypothesis as confirmed, refuted, or open.
6. Rank insights by impact on the key question.
7. Write the answer to the key question in one sentence.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A summary of the findings is not an insight.** "Churn is 4% a month, and 60% of leavers never used the product" repeats two findings. An insight joins them and says what they mean: a cause, or a choice the client now faces. Test: does the sentence say something that no single finding says?
2. **The answer takes a side.** "Several factors contributed" is not an answer. Name the main cause or the choice. If the evidence cannot carry an answer, give the best one, state the confidence, and name the missing finding.
3. **Do not settle a contradiction with "both matter".** When interviews point one way and measured data point another, decide. What people did outweighs what people say. A larger sample outweighs a smaller one. Then say what the weaker evidence does explain.
4. **Check the timing and the place.** A cause comes before its effect and shows where the effect shows. A rival that opened in June does not explain a fall that began in February.
5. **Two findings from one origin are one finding.** An interview theme and a survey of the same twelve people do not confirm each other. Count independent origins, and label the rest single-source.
6. **A hypothesis can be refuted. Say so.** A first draft marks the sponsor's belief "partly confirmed". If the evidence is against it, write "refuted" and show the finding that refutes it.
7. **An action is specific enough to refuse.** "Improve the customer experience" cannot be refused. "Call every new customer in the first week" can. Each action follows from its implication.
8. **Rank, then cut.** An insight that would not change the action is context. Leave it out. Confidence is High only when two independent findings agree and one of them is behaviour or measured data.

Read `references/worked-example.md` when the synthesis sets the answer for a final report. It shows one synthesis done wrongly and then correctly.

## Output

1. The answer (one sentence).
2. Insight table: Rank | Observation | Implication | Action | Supporting findings | Confidence.
3. Hypothesis status table.
4. Each contradiction, with the evidence that wins and the reason.

## Quality bar

- An insight says something a fact alone does not.
- Every insight traces to evidence.
- The answer takes a side, and no contradiction is left as "both matter".

## Boundaries

- Not for synthesising one source type: use `research-synthesis`, `interview-synthesis`, or `survey-analysis`.
- Not for arranging the argument: use `pyramid-structure`.
- Not for narrating one analysis: use `data-storytelling`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
