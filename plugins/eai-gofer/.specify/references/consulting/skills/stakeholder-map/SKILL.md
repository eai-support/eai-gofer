---
name: stakeholder-map
description: "Maps stakeholders by influence and support, current versus needed stance, and actions. Use to plan who to engage and how."
---

# Stakeholder Map

Identify who can make or break the initiative, and plan how to engage each one.

## Input

- The initiative, the organisation, and known people or groups affected.

## Depth

- **Quick view**: the person wants a first list today. Do Method steps 1 to 3 for the people who can stop the initiative. Say which stances are [Assumption].
- **Full map**: the map will guide the engagement. Do every step, run the script, and give the workbook and the engagement plan.
- **Do not map stakeholders** when the request is about whole groups of staff and how they take up the change (use `change-plan`), or the readers of one document (use `audience-brief`). Say so.

## Method

1. List individuals and decision bodies (boards, committees, unions) who can block or speed the initiative. Leave broad employee groups to `change-plan`.
2. Rate influence (High, Medium, Low) and interest (High, Medium, Low).
3. Rate current stance from -2 (opposed) to +2 (champion), and the stance you need.
4. Record each stakeholder's concerns and what they gain or lose.
5. Choose an approach by position: manage closely (high influence, high interest), keep satisfied, keep informed, or monitor.
6. Set actions: message, channel, messenger, frequency, and owner.

## Judgment rules

A first draft makes these errors. Check each one before you present.

1. **A score needs a fact.** A title does not prove influence. State what the person signs, controls or can stop, and what they gain or lose.
2. **Rank, do not rate.** A first draft marks everyone high and high. Then the map sets no priority. Score each stakeholder against the others. When all sit in one quadrant, score again.
3. **Name the person.** "Finance" and "the union" have no stance and cannot be met. Name who speaks or decides.
4. **Look for the opponent with power first.** A draft lists the supporters, because they were the ones interviewed. Ask who loses budget, people or control. A high-influence opponent with no action and no owner is the gap that stops a programme.
5. **Stance is evidence, not hope.** Record what the person said or did. A person no one has asked is unknown, not neutral. Label the stance [Assumption].
6. **Aim for the stance you need.** Not every stakeholder must become a champion. To move an opponent to neutral is often enough, and it costs less.
7. **The owner is the person the stakeholder listens to.** A programme manager will not move a board member. Give no one owner more stakeholders to manage closely than that person can meet.
8. **The map names people, so restrict it.** State who may see it. Review it after each event that changes a stance.

## Compute and check

When you can run code, write the stakeholders to a JSON file and run the script in this skill's folder:

```bash
node scripts/stakeholder-map.mjs stakeholders.json --out stakeholders.xlsx
```

The header of `scripts/stakeholder-map.mjs` gives the input format. Scores run from 1 to 5, and a score of 4 or more is high. Low, Medium and High count as 1, 3 and 5, so Medium is not high. The script checks: a score with no basis, everyone in one quadrant, a high-influence stakeholder with no action or owner, a group where a person is needed, no stance, a stance gap with no action, and more than 5 "manage closely" stakeholders for one owner. Both limits can be set in the input. It writes the workbook, with the quadrant of each stakeholder as a formula, and `stakeholders.csv`, the engagement plan in the order to act.

- A `blocker` finding means do not present the map: an opponent with high influence has no action or no owner.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot judge whether a score or a stance is true, or who is missing. That stays with you.

When you cannot run code, apply the same checks by reading the register, one row at a time.

Read `references/worked-example.md` before a full map. It shows one map done wrongly and then correctly, with what the script returns.

## Output

1. Register: Stakeholder | Influence | Interest | Current stance | Needed stance | Concerns | Approach | Actions | Owner.
2. Influence-interest grid positions.
3. For a full map where code can run: the workbook and the engagement plan from the script, and its findings.

## Quality bar

- Every high-influence stakeholder has a named owner and action.
- Gaps between current and needed stance are explicit.
- The script reports no finding above minor.

## Boundaries

- Not for the audience of one deliverable: use `audience-brief`.
- Not for change interventions for whole groups: use `change-plan`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
