# Worked example: the cleaning firm's margin

The company, the tree and every figure are invented to show the method.

## The request

A contract cleaning firm saw gross margin fall 3 points this year. The team has an issue tree with five leaves, and one early fact: the firm won 40 new sites in 2025. The engagement manager asks for a hypothesis map.

```text
Key question: Why did gross margin fall 3 points this year?
1 Did revenue per hour sold fall?
1.1 Did prices fall at renewal?
1.2 Did the mix move to lower-priced contracts?
2 Did cost per hour sold rise?
2.1 Did hours per site rise?
2.2 Did the wage rate rise faster than prices?
2.3 Did materials cost per site rise?
```

## A first draft that is wrong

| Leaf | Hypothesis | Disproved if | Analysis | Data source | Priority | Owner | Due |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Is pricing a factor? | | Pricing analysis | | High | Team | |
| 1.2 | Contract mix may have played a role | | Mix analysis | Finance | High | Finance | |
| 2.1 | Hours per site rose | | Review timesheets | Timesheet system | High | Operations analyst | |
| 2.2 | Wage costs are important | | Wage benchmarking | Payroll system | High | Finance | |
| 2.3 | TBC | | TBC | | High | | |

What is wrong with it:

1. **There is no day one answer.** The map lists five topics to look at. It does not say what the team thinks happened, so no test can change its mind.
2. **The hypotheses cannot be false.** "May have played a role" and "are important" are true whatever the data shows. One row is a question.
3. **Nothing says what would disprove anything.** The column is empty. Row 2.1 is a fair statement, and it still has no result that would end it.
4. **Every row is High.** The plan has no order. The team will start five analyses at once.
5. **A leaf is blank.** Row 2.3 has no hypothesis. Nobody decided that materials do not matter; the row was only left.
6. **Sources and owners are functions.** "Finance" is not a report, and "Team" is not a person.

The script reports 24 findings on this draft and does not pass it: 1 blocker, 14 major and 9 minor.

## The same map done correctly

Input file:

```json
{
  "keyQuestion": "Why did gross margin fall 3 points this year?",
  "dayOneAnswer": "Margin fell because hours per site rose on the 40 sites won in 2025, which we priced on the old hours standard.",
  "leaves": [
    { "id": "1.1", "question": "Did prices fall at renewal?", "hypothesis": "Renewal prices held: the average renewal price changed by less than 1%.", "disprovedIf": "The average renewal price fell by 2% or more.", "analysis": "Compare price before and after for every 2026 renewal", "dataSource": "Contract register, 2025 and 2026", "priority": "Medium", "owner": "Commercial analyst", "due": "2027-01-22" },
    { "id": "1.2", "question": "Did the mix move to lower-priced contracts?", "hypothesis": "Mix did not move: office contracts stayed within 2 points of 60% of revenue.", "disprovedIf": "The office share of revenue moved by 5 points or more.", "analysis": "Revenue share by contract type, year on year", "dataSource": "Billing ledger, 2025 and 2026", "priority": "Low", "owner": "Commercial analyst", "due": "2027-01-29" },
    { "id": "2.1", "question": "Did hours per site rise?", "hypothesis": "Hours per site rose by more than 10% on the 40 sites won in 2025, and by less than 2% on older sites.", "disprovedIf": "Hours per site on the 2025 sites rose by less than 5%, or rose as much on older sites.", "analysis": "Hours per site by year won, 2025 against 2026", "dataSource": "Timesheet system, weekly hours by site, 2025 and 2026", "priority": "High", "owner": "Operations analyst", "due": "2027-01-15" },
    { "id": "2.2", "question": "Did the wage rate rise faster than prices?", "hypothesis": "The wage rate rose 4%, in line with the price rise in contracts, so it did not cut margin.", "disprovedIf": "The wage rate rose 2 points or more above the contract price rise.", "analysis": "Average hourly wage against average price per hour sold", "dataSource": "Payroll system and contract register, 2025 and 2026", "priority": "High", "owner": "Finance business partner", "due": "2027-01-19" },
    { "id": "2.3", "question": "Did materials cost per site rise?", "hypothesis": "Materials cost per site rose by less than 3%, too little to move margin by 0.2 points.", "disprovedIf": "Materials cost per site rose by 10% or more.", "analysis": "Materials cost per site, year on year", "dataSource": "Purchase ledger, 2025 and 2026", "priority": "Low", "owner": "Procurement lead", "due": "2027-01-29" }
  ]
}
```

Day one answer: margin fell because hours per site rose on the 40 sites won in 2025, which we priced on the old hours standard. [Assumption] It rests on one early fact and it is there to be tested.

The script passes the map with no findings: 5 leaves, 2 High, 1 Medium and 2 Low. It writes the workplan in this order:

| # | Leaf | Hypothesis | Disproved if | Priority | Owner | Due |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | 2.1 | Hours per site rose by more than 10% on the 40 sites won in 2025, and by less than 2% on older sites. | Hours per site on the 2025 sites rose by less than 5%, or rose as much on older sites. | High | Operations analyst | 2027-01-15 |
| 2 | 2.2 | The wage rate rose 4%, in line with the price rise in contracts, so it did not cut margin. | The wage rate rose 2 points or more above the contract price rise. | High | Finance business partner | 2027-01-19 |
| 3 | 1.1 | Renewal prices held: the average renewal price changed by less than 1%. | The average renewal price fell by 2% or more. | Medium | Commercial analyst | 2027-01-22 |
| 4 | 1.2 | Mix did not move: office contracts stayed within 2 points of 60% of revenue. | The office share of revenue moved by 5 points or more. | Low | Commercial analyst | 2027-01-29 |
| 5 | 2.3 | Materials cost per site rose by less than 3%, too little to move margin by 0.2 points. | Materials cost per site rose by 10% or more. | Low | Procurement lead | 2027-01-29 |

The workplan file also holds the analysis and the data source for each row.

Why this order: test 1 can end the day one answer in a week. Test 2 is the strongest rival answer, a wage rise, and one payroll report settles it. The other three say "nothing changed here" with a number, so a surprise in any of them shows at once.

What makes this version right: it states one answer and builds every row from it, four of the five hypotheses say that their leaf is not the cause, each row names the result that would end it, and only the two tests that can overturn the answer are High.
