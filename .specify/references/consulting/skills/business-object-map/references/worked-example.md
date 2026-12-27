# Worked example: the business objects of equipment hire

The facts are invented to show the method.

## The request

An equipment hire business will replace its paper hire process with an app. Before anyone builds, the operations manager wants the hire desk, the workshop and finance to agree on the things the process keeps records of. Notes from three interviews are available.

## A first draft that is wrong

| Object | Business key | Definition | Owner | States | Links |
| --- | --- | --- | --- | --- | --- |
| Customer | | A person or business that hires equipment from us | | | |
| Client | | A business or person that hires equipment from us | Finance manager | | |
| Hire contract | Contract number | An agreement to hire equipment | Hire desk manager | open, closed | Customer (many-to-one), Equipment item (many-to-many), Depot (many-to-one) |
| Equipment item | Asset number | A machine or tool we hire out | Fleet manager | available, on hire | |
| Inspection | | | Workshop supervisor | | Equipment item (many-to-one) |
| Invoicing | | Raising the invoice for each hire | Finance manager | | Hire contract |
| Utilisation report | | The weekly report of items on hire by category | Fleet manager | | |

What is wrong with it:

1. **Customer and Client are one object.** The hire desk and finance use two words for the same thing, and the two definitions say the same. An app built from this map would hold each customer twice.
2. **Two rows are not things.** "Invoicing" is a step of the process. The thing is the invoice. "Utilisation report" is a view of equipment items and contracts. It has no key and no life cycle.
3. **The many-to-many link hides an object.** A contract covers many items, and an item is on many contracts over time. The out date, the back date and the daily rate belong to neither. The contract line is missing.
4. **Links point nowhere or say too little.** "Depot" is not in the map. The link from Invoicing has no count. "Many-to-one" does not say whether a contract can exist with no customer.
5. **Objects cannot be agreed or identified.** Inspection has no definition. Five of the seven objects have no business key, and Customer has no owner.
6. **Two states are not a life cycle.** "Open" and "closed" do not show when a contract is quoted, on hire or returned, which is where the work waits.

The script reports 23 findings on this draft and does not pass it: 2 blockers, 10 major and 11 minor.

## The same object map done correctly

Input file:

```json
{
  "title": "Equipment hire: business objects",
  "objects": [
    { "name": "Customer", "key": "Customer number", "definition": "A person or business that holds an account to hire equipment", "owner": "Credit controller", "source": "Accounts system",
      "attributes": [{ "name": "Name", "type": "text", "required": true }, { "name": "Credit limit", "type": "number" }, { "name": "Trading terms", "type": "choice" }],
      "states": ["applied", "active", "on stop", "closed"] },
    { "name": "Hire contract", "key": "Contract number", "definition": "An agreement by one customer to hire stated items for stated dates", "owner": "Hire desk manager", "source": "Hire system",
      "attributes": [{ "name": "Start date", "type": "date", "required": true }, { "name": "End date", "type": "date", "required": true }, { "name": "Delivery address", "type": "text" }],
      "states": ["quoted", "confirmed", "on hire", "returned", "closed", "cancelled"],
      "relations": [
        { "to": "Customer", "meaning": "is made by", "cardinality": { "from": "zero or many", "to": "exactly one" } },
        { "to": "Equipment item", "meaning": "covers", "cardinality": { "from": "zero or many", "to": "one or many" }, "via": "Contract line" }
      ] },
    { "name": "Contract line", "key": "Contract number and line number", "definition": "One equipment item on one hire contract, with its own dates and daily rate", "owner": "Hire desk manager", "source": "Hire system",
      "attributes": [{ "name": "Daily rate", "type": "number", "required": true }, { "name": "Out date", "type": "date" }, { "name": "Back date", "type": "date" }],
      "states": ["reserved", "out", "back", "cancelled"],
      "relations": [
        { "to": "Hire contract", "meaning": "belongs to", "cardinality": { "from": "one or many", "to": "exactly one" } },
        { "to": "Equipment item", "meaning": "hires", "cardinality": { "from": "zero or many", "to": "exactly one" } }
      ] },
    { "name": "Equipment item", "key": "Asset number", "definition": "One machine or tool that the business owns and hires out", "owner": "Fleet manager", "source": "Asset register",
      "attributes": [{ "name": "Category", "type": "choice", "required": true }, { "name": "Serial number", "type": "text" }, { "name": "Purchase date", "type": "date" }],
      "states": ["available", "reserved", "on hire", "in inspection", "in repair", "sold"] },
    { "name": "Inspection", "key": "Inspection number", "definition": "A check of one equipment item when it comes back from hire, with the result", "owner": "Workshop supervisor", "source": "Paper form",
      "attributes": [{ "name": "Result", "type": "choice", "required": true }, { "name": "Damage found", "type": "yes or no", "required": true }, { "name": "Photos", "type": "file" }],
      "states": ["due", "passed", "failed"],
      "relations": [
        { "to": "Equipment item", "meaning": "checks", "cardinality": { "from": "zero or many", "to": "exactly one" } },
        { "to": "Contract line", "meaning": "follows", "cardinality": { "from": "zero or one", "to": "exactly one" } }
      ] },
    { "name": "Invoice", "key": "Invoice number", "definition": "A request for payment sent to one customer for one hire contract", "owner": "Finance manager", "source": "Accounts system",
      "attributes": [{ "name": "Amount", "type": "number", "required": true }, { "name": "Due date", "type": "date", "required": true }],
      "states": ["draft", "sent", "paid", "disputed", "written off"],
      "relations": [
        { "to": "Hire contract", "meaning": "bills", "cardinality": { "from": "zero or many", "to": "exactly one" } }
      ] }
  ]
}
```

The script passes it with no findings: 6 objects, 7 links, 1 of them many-to-many, and no object without a link.

The links:

| From | To | How many of the first | How many of the second | Meaning |
| --- | --- | --- | --- | --- |
| Hire contract | Customer | zero or many | exactly one | is made by |
| Hire contract | Equipment item | zero or many | one or many | covers, through Contract line |
| Contract line | Hire contract | one or many | exactly one | belongs to |
| Contract line | Equipment item | zero or many | exactly one | hires |
| Inspection | Equipment item | zero or many | exactly one | checks |
| Inspection | Contract line | zero or one | exactly one | follows |
| Invoice | Hire contract | zero or many | exactly one | bills |

The diagram the script writes draws the many-to-many link through its linking object:

```mermaid
erDiagram
  Customer {
    text Customer_number PK
    text Name "required"
    number Credit_limit
    choice Trading_terms
  }
  Hire_contract {
    text Contract_number PK
    date Start_date "required"
    date End_date "required"
    text Delivery_address
  }
  Contract_line {
    text Contract_number_and_line_number PK
    number Daily_rate "required"
    date Out_date
    date Back_date
  }
  Equipment_item {
    text Asset_number PK
    choice Category "required"
    text Serial_number
    date Purchase_date
  }
  Inspection {
    text Inspection_number PK
    choice Result "required"
    yes_or_no Damage_found "required"
    file Photos
  }
  Invoice {
    text Invoice_number PK
    number Amount "required"
    date Due_date "required"
  }
  Hire_contract }o--|| Customer : "is made by"
  Contract_line }|--|| Hire_contract : "belongs to"
  Contract_line }o--|| Equipment_item : "hires"
  Inspection }o--|| Equipment_item : "checks"
  Inspection |o--|| Contract_line : "follows"
  Invoice }o--|| Hire_contract : "bills"
```

The same request still needs the action table and the access table of the method. The script does not check them.

What makes this version right: each object is a thing with a key, a definition of one instance, an owner and a life cycle, Customer has one name, the invoice replaces the step that raises it and the report is left out because it is a view, the contract line holds the dates and the rate that belong to neither the contract nor the item, each link says whether zero is allowed on each side, and every link ends at an object that is defined.
