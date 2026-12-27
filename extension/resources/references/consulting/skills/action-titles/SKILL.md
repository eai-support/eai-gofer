---
name: action-titles
description: "Writes full-sentence insight headlines and checks that titles read as the storyline. Use for slide titles and headlines."
---

# Action Titles

Write slide headlines that state the insight, so the titles alone tell the story.

## Input

- Slides or a ghost deck (from `recommendation-deck`), with the content each slide shows.

## Depth

- **Quick view**: the person gives a few slides with their content. Return the table for those slides. Skip the horizontal read when there are fewer than four slides.
- **Full pass**: a whole deck or ghost deck. Rewrite every title, then do the horizontal read.
- **Do not write finished titles** when the findings do not exist yet. A title is a claim, and there is no claim to state. Say so. Offer each title as a hypothesis, marked [Hypothesis], with a blank for the number, and name the evidence the slide needs. Use `insight-synthesis` to turn findings into claims.

## Method

1. Write each title as a full sentence with a verb that states the so-what. Weak: "Labour costs". Strong: "Labour drives 60% of the margin gap with peers".
2. Keep titles to 15 words or fewer, and 2 lines at most.
3. Quantify where the data allows.
4. Claim only what the slide proves.
5. Keep tense and terms consistent across slides.
6. Horizontal read: list all titles in order. Do they tell the whole story without the slides? Flag gaps and repeats to `recommendation-deck`.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A topic label with a verb is still a label.** "Churn has changed over time" names a topic. Ask if a reader could disagree with the title. If not, state the direction, the size, and the cause or the consequence.
2. **The title claims more than the exhibit proves.** A correlation does not prove "causes". Two pilot sites do not prove "across the network". A forecast does not prove "will". Cut the claim back to what the slide shows, or mark it No and name the missing proof. Do not mark Yes to be kind.
3. **Every figure in a title is on its slide.** Use the same value and unit. If you work a figure out, such as a percentage from two totals, show the sum in the notes and tell the person to add the figure to the slide.
4. **Two claims joined by "and" need two slides.** Keep the claim the exhibit proves. Flag the other one to `recommendation-deck`. Do not add the slide.
5. **Do not reach 15 words by cutting the so-what.** Cut the method words first, such as "based on our analysis of". Keep the number and the consequence. Count the words of every new title.
6. **Read the titles as a list, with the slides out of sight.** Flag a title that repeats the claim of another, a step where the "why" is missing, and a recommendation with no title before it that supports it. Report each gap. Do not reorder the slides.
7. **One thing has one name.** "Customers", "clients" and "accounts" in three titles read as three groups. Choose one term and one tense, and list each change.
8. **Never invent the finding.** When a slide's content is missing or shows no result, do not write a confident title. Write the title as a hypothesis, mark it [Hypothesis], and say what the slide must show.

Read `references/worked-example.md` when the titles go to a client or a board. It shows four titles done wrongly and then correctly.

## Output

1. Table: Slide # | Current title | New title | Proven by slide (Yes or No).
2. The title sequence as a single list, with notes on gaps.
3. For each No, one line that names the missing proof.

## Quality bar

- No topic labels as titles.
- The title sequence reads as a coherent argument.
- Every figure in a title is on its slide, and no title has more than 15 words.

## Boundaries

- Not for body text: use `slide-copy-editor`.
- Not for slide order and storyline: use `recommendation-deck`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
