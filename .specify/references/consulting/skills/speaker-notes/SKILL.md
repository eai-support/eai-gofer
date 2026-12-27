---
name: speaker-notes
description: "Writes presenter notes per slide: message, talk track, transitions, timing and likely questions. Use to prepare a live talk."
---

# Speaker Notes

Prepare the presenter to deliver each slide clearly and on time.

## Input

- The deck, the time slot, and the audience (from `audience-brief` if available).

## Depth

- **Quick view**: one or two slides. Give the key message, the talk track and the transition for each.
- **Full notes**: the whole deck. Give all six parts for each slide, and the timing table.
- **Do not write notes** to repair a slide that a reader cannot follow. Say so, and send the body text to `slide-copy-editor`. For a page that people read with no presenter, use `executive-summary`.

## Method

For each slide, write:

1. Key message: one sentence to say first.
2. Talk track: 3 to 5 bullets, about 60 to 90 seconds.
3. Numbers to say out loud, rounded for speech.
4. Transition: one sentence that leads into the next slide.
5. Likely questions with short answers, and where the backup is (for example "A3").
6. A cut option if time runs short.

Then total the timing and compare it with the slot. Leave 20% for discussion.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Do not read the slide aloud.** The audience reads faster than the presenter speaks. The talk track says what the slide does not: why the point matters to this audience, where to look, and what follows from the figures. It adds no new fact (rule 4).
2. **Write for the ear.** Use sentences of 20 words or fewer. Use no brackets, no "i.e." and no "as shown in exhibit 3". Say each sentence aloud once.
3. **Round for speech, and keep the number true.** "4.26 million" becomes "about 4.3 million". "66.7%" becomes "two thirds". Do not round across a line that matters: 48% is not "half". Keep what the figure counts: a share of events is not a share of the money.
4. **Say only what the material gives.** Do not add a fact, a cause, a story, a next step or a total that the deck does not show. Do not explain how a cause works, or what happens after the talk, unless the deck says it. This holds for the key message, the talk track, the transition and the cut option. Read each sentence and ask where the deck shows it. When a total helps, give the sum to the person and tell them to add it to the slide first.
5. **An answer comes from the deck, or it is marked.** When the deck has no answer to a likely question, write "[to confirm]". Name a backup slide only when it exists.
6. **Take the 20% off before you set the times.** A 20-minute slot gives 16 minutes of talk. When the total is over, name the slides to shorten. Do not shave every slide by the same amount.
7. **A transition gives the logic, not the agenda.** "Next, costs" announces. "That is the size of the gap. Here is what causes it" connects.
8. **A cut option keeps the key message.** It names what to skip and the one sentence still to say. Never cut the ask.

Read `references/worked-example.md` when the slides carry figures. It shows the notes for one talk done wrongly and then correctly.

## Output

1. Notes per slide in the order above.
2. Timing table: Slide # | Minutes | Cumulative.

Under the table, one line: the slot, the talk time, and the time left for discussion.

## Quality bar

- Notes are spoken language, not slide text read aloud.
- Total time fits the slot with room for questions.
- Every fact in the notes is in the material, and each rounded figure agrees with the slide.

## Boundaries

- Not for editing slide text: use `slide-copy-editor`.
- Not for a written summary: use `executive-summary`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
