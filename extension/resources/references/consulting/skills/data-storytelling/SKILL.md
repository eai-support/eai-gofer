---
name: data-storytelling
description: "Turns one analysis into a data narrative: big idea, right comparison and plain numbers. Use to explain data to non-experts."
---

# Data Storytelling

Explain what one analysis means, in a sequence a non-analyst can follow.

## Input

- One analysis or dataset, its result, and the audience.

## Depth

- **Quick view**: the person gives one result and an audience. Give the big idea, the one comparison, and a table of three beats.
- **Full narrative**: give all three outputs, with the emphasis notes.
- **Do not write a data story** when several analyses must be combined (use `insight-synthesis`), or when the question is which chart to draw (use `chart-selection`). Say so.

## Method

1. Write the big idea: one sentence with a point of view and what is at stake.
2. Name the audience question the data answers.
3. Choose the comparison that proves the idea: against target, prior period, peers, or plan.
4. Add context: baseline, benchmark, and scale.
5. Remove data that does not serve the idea.
6. Write emphasis notes: what to highlight, what to mute, and which moment to annotate. Pass them to `data-visualization` and `exhibit-builder`.
7. Arrange beats: setup (what is normal), tension (what changed), resolution (what it means and what to do).
8. Say numbers plainly: round them, use relatable ratios ("1 in 4"), keep units consistent, avoid false precision.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **The big idea is a claim, not a subject.** "Ticket times last year" is a subject. "Resolution time rose" is a description. Add the point of view and what is at stake, with numbers from the analysis only.
2. **One comparison carries the story.** A first draft compares with target, last year and peers at once, and the listener cannot tell if the news is good. Choose the comparison that the audience's decision turns on. Mute the others.
3. **A number alone means nothing.** Give each number its baseline in the same sentence: "9 hours, up from 6".
4. **Do not claim a cause that the data does not show.** A draft writes "because" where the analysis shows two things in the same place or at the same time. Write "at the same time as", mark any cause [Unverified], and say what would test it.
5. **Round for the listener and keep the base.** "1 in 4" needs "of what". Do not round 9.4% up to "a fifth". Keep the exact figure for the exhibit.
6. **Show the inputs of a figure you derive.** If you say "tripled", give the two numbers. Do not add a figure that the analysis does not hold.
7. **Cut the work you are proud of.** A draft walks the audience through the method and every cut. The setup is one beat. Groups that do not differ leave.
8. **The resolution says what to do.** A story that ends with "so it is up" stops at the tension. The last beat names the action, or what must be found out first.

Read `references/worked-example.md` when the audience will act on the story. It shows one narrative done wrongly and then correctly.

## Output

1. Big idea.
2. Beat table: Beat | Data point or exhibit | What to say | What to highlight.
3. Caption or narration text.

When slides or a chart file are wanted, hand the beat table to a file skill of the host.

## Quality bar

- One big idea, stated before the data.
- Each beat uses one comparison only.
- No cause is claimed that the analysis does not show, and no figure is added to it.

## Boundaries

- Not for choosing the chart type: use `chart-selection`.
- Not for the whole deck structure: use `recommendation-deck`.
- Not for combining many workstreams: use `insight-synthesis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
