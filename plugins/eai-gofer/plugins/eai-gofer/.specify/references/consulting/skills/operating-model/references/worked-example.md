# Worked example: a national operating model for a building supplies distributor

The facts and figures are invented to show the method.

## The request

A building supplies distributor runs six state branches. Each branch buys, prices and bills on its own, and each branch manager is paid on branch margin. The new strategy is to win national builders with one offer: one price list, one delivery promise and one account manager. The chief executive asks for the target operating model.

## A first draft that is wrong

Design principles: Customer-centric. One team. Simple. Agile. Data-driven. Efficient. Empowered. Scalable. Digital first.

| Element | Current | Target | Gap | Owner |
| --- | --- | --- | --- | --- |
| Structure | Six state branches | National functions with branches for sales and delivery | Move to national functions | |
| Processes | Branch processes | Standard national processes | Standardise the processes | |
| People | 410 staff | 395 staff with new national roles | New roles to fill | Head of people |
| Technology | One ERP system | One ERP system | | |
| Culture | Branch first | One team | | |

Units: Commercial, Supply chain, Finance, Branches. Capabilities: National account management (Commercial), Pricing (no home), Demand planning (Planning team), Purchasing (Supply chain), Warehousing and delivery (Branches).

What is wrong with it:

1. **The principles rule nothing out.** No firm would choose "complex" or "inefficient", so these nine words settle no design choice. No target names a principle.
2. **Three elements are missing.** The draft has no governance, no locations and sourcing, and no performance management. "Culture" is not an element of the model. Branch managers are still paid on branch margin, which will pull them back to branch pricing.
3. **Technology does not change.** The target equals the current state. Yet one national price list cannot work with six price files.
4. **The gaps repeat the targets and have no owner.** "Standardise the processes" does not say what moves, starts or stops. Two of the three gaps have no owner.
5. **Pricing has no home.** The strategy rests on one price list, and no unit holds pricing. Demand planning sits in a "Planning team" that is not in the structure.
6. **No decision has a forum.** The draft does not say who changes the price list or who approves an exception.

The script reports 22 findings on this draft and does not pass it: 1 blocker, 20 major and 1 minor.

## The same model done correctly

Three structures were compared against the principles: keep the branches and add a national sales overlay, move to national functions, or split into two divisions by customer type. The overlay fails P1 and P2, because the branches keep their terms and their stock. The divisions fail P2 and P4, because each division would plan its own stock and run its own support work. National functions pass all five. Their cost is distance from the local customer, so the branches keep counter sales and delivery.

Input file:

```json
{
  "title": "National operating model", "principleLimit": 7,
  "principles": [
    { "id": "P1", "text": "A national customer has one account manager and one set of terms", "rulesOut": "Branch-held accounts and branch discounts for national customers" },
    { "id": "P2", "text": "Stock is planned once, for the whole network", "rulesOut": "Branch purchasing and branch safety-stock rules" },
    { "id": "P3", "text": "One forum takes each decision", "rulesOut": "Approval of the same decision by a branch and then by head office" },
    { "id": "P4", "text": "Work that is the same in every branch is done in one place", "rulesOut": "Six finance teams and six pricing desks" },
    { "id": "P5", "text": "A branch manager answers for service and safety, not for margin", "rulesOut": "Branch profit as the main measure of a branch manager" }
  ],
  "elements": [
    { "element": "Structure", "current": "Six state branches, each with its own sales, purchasing, finance and warehouse teams", "target": "Four national functions: Commercial, Supply chain, Finance and shared services, Branch operations", "gap": "Purchasing, pricing and finance move from the branches to national functions", "owner": "Chief operating officer", "principles": ["P1", "P2", "P4"] },
    { "element": "Processes", "current": "Each branch quotes, buys and bills in its own way", "target": "Three national processes: quote to cash, plan to stock, procure to pay", "gap": "Three processes to design, with quote to cash first", "owner": "Head of shared services", "principles": ["P2", "P4"] },
    { "element": "People", "current": "410 staff, with pricing done by 14 branch sales clerks", "target": "395 staff, with 9 national account managers and a pricing team of 5", "gap": "14 new roles to fill and 29 branch roles to end", "owner": "Head of people", "principles": ["P1", "P4"] },
    { "element": "Governance", "current": "Monthly branch reviews, with price exceptions approved by the branch and then by the commercial director", "target": "Three forums, with each key decision taken by one of them", "gap": "Two forums to set up, and the branch reviews to end", "owner": "Chief executive", "principles": ["P3"] },
    { "element": "Technology and data", "current": "One ERP system with six price files and six item masters", "target": "One price file owned by Commercial and one item master owned by Supply chain", "gap": "Six price files and six item masters to merge", "owner": "Chief information officer", "principles": ["P1", "P2"] },
    { "element": "Locations and sourcing", "current": "Finance in each of six branches, and payroll outsourced", "target": "Finance in one shared service centre in Adelaide, and payroll still outsourced", "gap": "Five branch finance teams move into the centre", "owner": "Chief financial officer", "principles": ["P4"] },
    { "element": "Performance management", "current": "Branch profit and loss, with branch managers paid on branch margin", "target": "National margin by customer segment, with branches measured on delivery in full and on time and on injury rate", "gap": "A new scorecard and new bonus rules for branch managers", "owner": "Chief financial officer", "principles": ["P5"] }
  ],
  "units": ["Commercial", "Supply chain", "Finance and shared services", "Branch operations"],
  "capabilities": [
    { "name": "National account management", "home": "Commercial" },
    { "name": "Pricing", "home": "Commercial" },
    { "name": "Demand planning", "home": "Supply chain" },
    { "name": "Purchasing", "home": "Supply chain" },
    { "name": "Credit control", "home": "Finance and shared services" },
    { "name": "Warehousing and delivery", "home": "Branch operations" },
    { "name": "Counter sales", "home": "Branch operations" }
  ],
  "forums": [
    { "name": "Executive committee", "cadence": "Monthly" },
    { "name": "Commercial forum", "cadence": "Fortnightly" },
    { "name": "Supply forum", "cadence": "Weekly" }
  ],
  "decisions": [
    { "decision": "Change the national price list", "forum": "Commercial forum" },
    { "decision": "Approve a price exception above 5%", "forum": "Commercial forum" },
    { "decision": "Set stock levels by branch", "forum": "Supply forum" },
    { "decision": "Add or drop a supplier", "forum": "Supply forum" },
    { "decision": "Open or close a branch", "forum": "Executive committee" }
  ]
}
```

The script passes it with no findings: 7 of 7 elements covered, 7 gaps and each with an owner, 5 principles and each one used.

| Element | Current | Target | Gap | Owner | Principles |
| --- | --- | --- | --- | --- | --- |
| Structure | Six state branches, each with its own sales, purchasing, finance and warehouse teams | Four national functions: Commercial, Supply chain, Finance and shared services, Branch operations | Purchasing, pricing and finance move from the branches to national functions | Chief operating officer | P1, P2, P4 |
| Processes | Each branch quotes, buys and bills in its own way | Three national processes: quote to cash, plan to stock, procure to pay | Three processes to design, with quote to cash first | Head of shared services | P2, P4 |
| People | 410 staff, with pricing done by 14 branch sales clerks | 395 staff, with 9 national account managers and a pricing team of 5 | 14 new roles to fill and 29 branch roles to end | Head of people | P1, P4 |
| Governance | Monthly branch reviews, with price exceptions approved by the branch and then by the commercial director | Three forums, with each key decision taken by one of them | Two forums to set up, and the branch reviews to end | Chief executive | P3 |
| Technology and data | One ERP system with six price files and six item masters | One price file owned by Commercial and one item master owned by Supply chain | Six price files and six item masters to merge | Chief information officer | P1, P2 |
| Locations and sourcing | Finance in each of six branches, and payroll outsourced | Finance in one shared service centre in Adelaide, and payroll still outsourced | Five branch finance teams move into the centre | Chief financial officer | P4 |
| Performance management | Branch profit and loss, with branch managers paid on branch margin | National margin by customer segment, with branches measured on delivery in full and on time and on injury rate | A new scorecard and new bonus rules for branch managers | Chief financial officer | P5 |

Decision rights, at the forum level:

| Forum | Cadence | Decides |
| --- | --- | --- |
| Executive committee | Monthly | Open or close a branch |
| Commercial forum | Fortnightly | Change the national price list; Approve a price exception above 5% |
| Supply forum | Weekly | Set stock levels by branch; Add or drop a supplier |

The script also writes the diagram: the seven elements, the four units under Structure with their capabilities, and the three forums under Governance with their decisions.

What makes this version right: each principle names a design choice that it forbids, so the structure options can be tested against it, all seven elements are described at a grain that can be counted, each target follows a named principle, each gap states what moves and has one owner, each capability sits in one unit of the structure, and each key decision goes to one forum.
