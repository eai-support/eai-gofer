# Worked example: renewals fell 8%

## The request

Use an issue tree on this problem: our software renewals fell 8% this year.

## A first draft that is wrong

```text
Key question: Why did renewals fall
1 Pricing
2 Did the product get worse and did support get slower?
2.1 Did the product get worse for customers?
3 Did the product get worse for our customers this year?
```

What is wrong with it:

1. **It starts with believed causes.** Pricing, product and support are hypotheses, not a split. A customer who left for a cheaper competitor with a better product sits under two branches. A customer whose card failed sits under none.
2. **Nodes are not questions.** "Pricing" cannot be answered.
3. **One node holds two questions.** Node 2 joins product and support.
4. **A split with one branch.** Node 2 has one child, so the level adds nothing.
5. **Branches overlap.** Nodes 2 and 3 ask nearly the same thing.
6. **It stops at two levels.** No leaf names an analysis.

The script reports seven findings on this outline and does not pass it.

## The same tree done correctly

```text
Key question: Why did software renewals fall 8% this year?
1 Did fewer customers want to renew?
1.1 Did customers get less value from the product?
1.1.1 Which segments lost active users in the six months before renewal?
1.1.2 Which features did lapsed customers stop using first?
1.2 Did a competitor offer a better deal?
1.2.1 Which competitors did lapsed customers move to?
1.2.2 How did their price compare at the renewal date?
2 Did customers who wanted to renew fail to complete it?
2.1 Did the renewal process lose them?
2.1.1 At which step of the renewal process did customers drop out?
2.1.2 How many renewals failed on payment?
2.2 Did our own terms push them out?
2.2.1 How did the renewal price change for lapsed customers?
2.2.2 Which contract terms changed this year?
```

Split logic:

- Level 1: intent. Every lapsed customer either did not want to renew or wanted to and did not. No customer is in both, and none is in neither.
- Level 2 under 1: where the reason sits, inside the product or outside it.
- Level 2 under 2: where the barrier sits, in the process or in the terms.
- Level 3: one analysis per leaf.

| Leaf question | Why it matters | Data needed |
| --- | --- | --- |
| 1.1.1 Which segments lost active users before renewal? | Shows whether the fall is broad or in one segment | Monthly active users by segment, 12 months |
| 1.2.1 Which competitors did lapsed customers move to? | Shows whether one competitor explains the fall | Exit survey, win and loss notes |
| 2.1.2 How many renewals failed on payment? | A process fault is the fastest to fix | Billing system failure log |
| 2.2.1 How did the renewal price change for lapsed customers? | Tests the price rise as a cause | Renewal quotes against last year's price |

The script passes this outline: 14 nodes, 3 levels, 8 leaves, no findings.

What makes this version right: the first level is a split that no customer can escape or sit in twice, every node is a question, and each leaf names the data that answers it.
