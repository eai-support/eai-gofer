---
name: interview-synthesis
description: "Codes interview, expert-call or focus-group notes into themes with counts and quotes. Use for qualitative research."
---

# Interview Synthesis

Turn conversation notes or transcripts into evidence-backed themes.

## Input

- Interview, expert-call, or focus-group transcripts or notes, with each respondent's role or segment.

## Depth

- **Quick view**: the person has a few sets of notes and wants the themes today. Give the theme table with n of N, mark it directional, and list the outliers.
- **Full synthesis**: a programme of interviews is complete. Do every step, with the codebook, the split by segment and the saturation check.
- **Do not synthesise one interview.** One respondent gives views, not themes, and a count of 1 of 1 proves nothing. Summarise what the person said, mark it as one respondent and leave out the name, and say how many further interviews, or which kinds of respondent, a finding needs. Do not use this method for questionnaire answers (use `survey-analysis`) or for reports and articles (use `research-synthesis`). Say so.

## Method

1. Build a codebook: start with codes from the interview guide, then add codes that emerge from the notes.
2. Code each interview. Count respondents per theme, not mentions.
3. Split counts by respondent type, such as customer vs. employee or region.
4. Pick one or two short, representative quotes per theme. Remove names and identifying details.
5. Record contradictions and outliers. Do not hide them.
6. Check saturation: did new interviews still add new themes?
7. State each theme as a full-sentence finding.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **One respondent is not a theme.** A point that one person made goes under outliers, however vivid the quote. A theme needs at least two respondents, and a finding for a segment needs at least two from that segment.
2. **Count people, and show the denominator.** Write "7 of 12", not "most" or "many". A person who raises a point five times counts once. If only six people were asked about price, the count is n of 6.
3. **A theme is a finding, not a topic.** "Pricing" is a code. "Customers accept the price but resent a rise with no notice (7 of 12)" is a finding. If the row has no verb, it is a topic.
4. **Split by segment before you speak for everyone.** "6 of 12" may be six of six managers and none of six users. That is a different finding. State it that way.
5. **Keep what they raised apart from what you asked.** "Would a mobile app help?" gets a yes from most people. Mark a theme "prompted" when the question supplied it. Give more weight to what people raised unasked.
6. **What people did outweighs what they say they would do.** "I would pay more for faster delivery" is weak. "We moved 30% of our orders to a rival" is strong. Say which kind each theme rests on.
7. **The loudest quote is not the representative one.** Choose a quote that most respondents in the theme would sign. Put the extreme one under outliers.
8. **Do not turn a count into a share of the market.** Seven of twelve is not "58% of customers". Give no percentages for fewer than about 20 respondents, and mark the result directional.
9. **A role can identify a person.** "The finance director of our largest customer" is one person. Write "a finance lead at a large customer".

Read `references/worked-example.md` when the themes will be quoted in a report. It shows one synthesis done wrongly and then correctly.

## Output

1. Theme table: Theme | Respondents (n of N) | Segments | Representative quote | Confidence.
2. Contradictions and outliers.
3. Codebook (code, definition).
4. For each theme, whether it was prompted or raised unasked.

## Quality bar

- Counts show n of N, and small samples are labelled as directional.
- Quotes support, not replace, the finding.
- No personal data in the output.
- No theme rests on one respondent, and each theme is a full sentence.

## Boundaries

- Not for questionnaire responses, including open-ended survey answers: use `survey-analysis`.
- Not for secondary sources: use `research-synthesis`.
- Hand off to: `insight-synthesis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
