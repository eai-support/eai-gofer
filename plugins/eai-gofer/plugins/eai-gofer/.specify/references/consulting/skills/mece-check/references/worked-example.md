# Worked example: the bakery chain's cost structure

The company, the structure and every fact are invented to show the method.

## The request

A bakery chain with 60 stores will run cost workshops next month, one workshop for each first-level item. The finance director asks for a MECE check of the structure before the invitations go out.

```text
Parent: Where can the bakery chain cut operating cost?
1 Labour cost
1.1 Store staff
1.2 Overtime
1.3 Bakery staff
2 Ingredient and packaging cost
2.1 Ingredients
2.2 Packaging
3 Store costs
3.1 Rent
3.2 Store staff rosters
3.3 Energy
4 Head office costs
4.1 Costs of the head office
5 Other costs
```

## A first draft that is wrong

Verdict: Minor issues.

| Item | Issue | Evidence | Fix |
| --- | --- | --- | --- |
| 5 | phrasing | "Other costs" is vague | Rename it "Miscellaneous costs" |
| 4 | level | Head office has one sub-item | Add "IT" and "Finance" under it |
| 1 to 5 | phrasing | The items are not parallel | End every item with "cost" |

Revised structure: the same five items, renamed.

What is wrong with it:

1. **It reads the labels and places no real case.** Take one store assistant's wages. They sit in 1.1 "Store staff" and in 3.2 "Store staff rosters". Two workshops will count the same saving.
2. **It never names the split.** Items 1 and 2 split by cost type. Items 3 and 4 split by place. Mixed logic is the main finding, and the overlap follows from it.
3. **It renames the "other" branch.** A new name keeps the gap. Nobody asked what sits in item 5. Here it holds delivery vans and unsold bread, and both are large.
4. **It misses a third overlap.** Overtime is pay to store staff and to bakery staff. It is a kind of pay, not a group of people.
5. **The verdict is too kind.** With true overlaps and a gap, the structure is Not MECE. "Minor issues" is for level and phrasing faults.

## The same audit done correctly

Verdict: Not MECE. This set must be MECE, because each first-level item becomes a workshop with an owner and a savings target.

The split by level: level 1 mixes cost type (items 1 and 2) with place (items 3 and 4). Level 2 under item 1 mixes staff group with pay type.

The script reports 6 findings on the structure: 4 major and 2 minor. The table adds the tests of meaning that the script cannot do.

| Item | Issue | Evidence | Fix |
| --- | --- | --- | --- |
| 1.1 and 3.2 | overlap | Script: nearly the same words under two branches. Real case: a store assistant's wages sit in both. | Keep staff pay under item 1. Remove 3.2. |
| 1 to 4 | mixed logic | By judgment: cost type and place in one level. | Split level 1 by cost type only. Rename item 3 "Premises cost". |
| 1.2 | mixed logic | Script: most branches under 1 end with "staff"; "Overtime" does not. Real case: overtime is paid to both staff groups. | Fold overtime into the pay of each staff group. |
| 5 | gap | Script: an "other" branch. By judgment: delivery and waste sit in it. | Give delivery and waste their own branches. Remove item 5. |
| 4 and 4.1 | gap, overlap | Script: one branch, and it repeats its parent. | Move head office staff pay to item 1 and head office rent to item 3. Remove item 4. |
| 2 | level | Script: the item joins two things. By judgment: both are bought materials. | Rename it "Materials cost". |

Revised structure:

```text
Parent: Where can the bakery chain cut operating cost?
1 Labour cost
1.1 Store staff pay
1.2 Bakery staff pay
1.3 Head office staff pay
2 Materials cost
2.1 Ingredients
2.2 Packaging
3 Premises cost
3.1 Rent
3.2 Energy
4 Delivery cost
4.1 Vehicles
4.2 Fuel
5 Waste cost
5.1 Unsold bread
5.2 Production scrap
```

The script finds no fault in the wording or shape of the revised structure: 16 items, 2 levels, no findings.

Tested by judgment, not by the script:

- Exclusive: a store assistant's wages, a bag of flour and a van lease each sit in one item only. [Assumption] Unsold bread is counted in waste at its ingredient cost, and not again in item 2. Confirm this with the finance director.
- Exhaustive: the parent says operating cost, so interest and tax are outside it. Marketing and insurance fit no item. Ask the finance director whether they are large enough for a branch.

What makes this version right: it names what each level splits by, it proves each overlap with a real case, it opens the "other" branch and lists what is inside, it keeps the author's items where they work, and it says which tests the script did and which a person did.
