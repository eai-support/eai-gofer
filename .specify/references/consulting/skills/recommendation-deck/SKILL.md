---
name: recommendation-deck
description: "Turns a storyline into a ghost deck: slide-by-slide titles, exhibits and sources, main and appendix. Use to plan a deck."
---

# Recommendation Deck

Plan the whole deck as a ghost deck before anyone builds a slide.

## Input

- The pyramid (from `pyramid-structure`), the SCQA opening (from `scqa-storyline`), and the audience brief. An existing deck to restructure also works.

## Depth

- **Quick view**: the person gives the answer and a few supporting points. Plan the main deck only, in at most 10 rows.
- **Full ghost deck**: the pyramid exists. Plan the main deck and the appendix list, with a status for each slide.
- **Do not plan a deck** when there is no finding or answer yet (use `insight-synthesis`), or when the argument is not yet ordered (use `pyramid-structure`). Say so, and say what is needed first. Do not fill the titles with guesses.

## Method

1. Map the pyramid to sections: one section per key line.
2. Give each slide one message. Write a draft title that states it.
3. Describe the exhibit or content that proves each message, and its data source.
4. Use a standard flow: title, executive summary, context (SCQA), sections, recommendation, roadmap, next steps and asks, appendix.
5. Set length for the audience. A steering committee often needs 10 to 15 main slides.
6. Keep a slide in the main deck only if it moves the argument. Move the rest to the appendix list.
7. Mark the status of each slide: data ready, analysis pending, or open question.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A topic is not a title.** A first draft has titles such as "Market overview" and "Cost analysis". Write the sentence that the slide proves, with its number when the source has one: "Two sites run at 48% of capacity".
2. **Read the titles alone, in order.** If they do not make the argument without the exhibits, the deck is a pile of slides. Repair the order or the missing step before you describe any exhibit.
3. **The answer is on slide 2.** A draft builds up to the recommendation near the end. The executive summary states the recommendation and the ask, and the sections then prove it.
4. **Sections follow the key lines, not the work.** "Approach, Findings, Options" is the order in which the team worked. Use one section for each key line of the pyramid.
5. **An exhibit proves its title.** "Chart of costs" proves nothing. Say what the exhibit shows and against what: "bars, cost for each order by site, against the target".
6. **Mark what does not exist yet.** Never invent a figure to make a title read well. Write the title with [figure to confirm] and set the status to analysis pending.
7. **The ask has its own slide.** A deck with no ask informs, and nothing happens. Say what the audience approves. Mark owners and dates that the input does not give [to confirm].
8. **Cut to the meeting.** Set the number of main slides from the time and the audience brief. A slide that carries no key line goes to the appendix list.

Read `references/worked-example.md` before you plan a deck for an executive committee or a board. It shows one ghost deck done wrongly and then correctly.

## Output

Ghost deck table: # | Section | Draft title (the message) | Exhibit or content | Data source | Main or appendix | Status.

When a slide file is wanted, hand the agreed table to a file skill of the host. Do not write file-format code.

## Quality bar

- Reading the draft titles in order tells the full story.
- Each slide has exactly one message.
- No title is a topic, and the recommendation is on slide 2.
- No figure, owner or date is invented; each gap is marked.

## Boundaries

- Not for final headline wording: use `action-titles`.
- Not for slide arrangement: use `slide-layout`.
- Not for building the appendix: use `appendix-builder`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
