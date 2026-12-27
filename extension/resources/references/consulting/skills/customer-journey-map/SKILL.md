---
name: customer-journey-map
description: "Maps a customer journey and service blueprint: stages, touchpoints, pain points, moments that matter and back-office causes. Use to improve customer experience."
---

# Customer Journey Map

Show one journey as the customer lives it, find where it fails them, and trace each failure to its cause behind the scenes.

## Input

- The customer segment and the journey in scope, with customer evidence: interviews, complaints, survey comments, contact reasons, and channel data. Staff knowledge of the back office helps.

## Depth

- **Quick view**: the person describes the journey with little evidence. Give the journey table for the main path and one failure path. Mark each pain point with no customer evidence [Assumption].
- **Full map**: give all the outputs.
- **Do not map a journey** to fix internal steps (use `process-mapping`), or when no segment is chosen and the segments differ (use `customer-segmentation`). Say so.

## Method

1. Choose one segment (from `customer-segmentation` when it exists) and one journey, with a start and end in the customer's words, for example from "I need to make a claim" to "I have been paid".
2. Gather the evidence. Reuse `interview-synthesis` or `survey-analysis` output when it exists.
3. Map the main path and the common failure paths, such as a rejected or delayed claim. Show the stages as the customer sees them. For each stage, record the customer's goal, actions, touchpoints and channels, what they think and feel, waiting time, and effort.
4. Mark the pain points and the moments that matter, where trust is won or lost. Give each its evidence and how often it happens.
5. Add the service blueprint below the customer's view: front-stage staff actions, back-stage actions, systems and data, and hand-offs. Link each pain point to the back-stage step where it starts; `process-mapping` finds its root cause.
6. Add the measures per stage where data exists: drop-off, time, effort score, and satisfaction.
7. Rank pain points by how often they happen and their effect on the customer and on the cost to serve. Design the future journey for the top ones: remove steps, give proactive updates, add self-service or AI help, and meet accessibility needs.
8. List the improvements with their expected effect on the customer measures and on the cost to serve.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Stages belong to the customer, not to departments.** A first draft copies the organisation chart: Sales, Compliance, Onboarding. Name each stage by what the customer tries to do.
2. **Waiting is a stage.** A draft lists touchpoints only. The customer's worst time is often between them, with no news. Record the wait and what the customer is told in it.
3. **A map with no moment that matters is a list.** Mark at most three moments where trust is won or lost, and say why. If every stage is one, none is.
4. **Each moment that matters has a measure.** Give the measure, its present value and its source. With no data, name the measure and write [no data].
5. **Each pain point carries its evidence and how often it happens.** A workshop remark is staff opinion: mark it [Assumption] and name the data that would test it. Never invent a customer quote: keep quotation marks for words from the evidence. Where no customer said what they think or feel, describe it in your own words and mark it [Assumption].
6. **Do not fix a cause you have not traced.** A draft offers a chatbot for every pain. Tie each improvement to the back-stage step where the pain starts. Where the cause is unknown, the improvement is to find it.

Read `references/worked-example.md` before the first map of a journey. It shows one map done wrongly and then correctly.

## Output

1. Journey table: Stage | Customer goal | Actions | Touchpoints | Thoughts and feelings | Pain points | Moment that matters.
2. Service blueprint: Stage | Front stage | Back stage | Systems and data | Cause of pain point.
3. Measures by stage.
4. Future journey and improvements: Improvement | Pain point fixed | Effect | Effort | Owner.
5. Optional: a Mermaid journey diagram where it renders.

When a diagram or document file is wanted, hand the tables to a file skill of the host.

## Quality bar

- Every pain point rests on customer evidence, not staff opinion alone.
- Every pain point links to the back-stage step where it starts.
- Failure paths are mapped, not only the main path.
- At most three moments that matter, each with a measure; no figure, quote or owner is invented.

## Boundaries

- Not for defining customer segments: use `customer-segmentation`.
- Not for internal process steps and waste: use `process-mapping`.
- Not for redesigning a workflow around AI: use `ai-workflow-redesign`.
- Not for coding raw interview notes: use `interview-synthesis`.
- Not for ranking AI uses: use `ai-opportunity-scan`.
- Not for a KPI tree: use `kpi-dashboard`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
