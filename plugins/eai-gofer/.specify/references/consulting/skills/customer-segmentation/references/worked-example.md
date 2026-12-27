# Worked example: trade customers of a coffee roastery

The figures are invented to show the method. Revenue is in GBP a year.

## The request

A coffee roastery sells to 20 trade customers. It has one price list and one delivery round for all of them. The owner wants segments so that the sales team can treat customers differently. The customer table has the customer type, the revenue in the last year, and the number of orders in the last year.

```csv
id,type,revenue,orders
C01,Café,62000,52
C02,Café,48000,50
C03,Retail,55000,26
C04,Hotel,41000,12
C05,Café,18000,48
C06,Café,22000,50
C07,Café,15500,36
C08,Office,9000,24
C09,Café,27000,44
C10,Café,12000,26
C11,Café,19500,30
C12,Café,8000,12
C13,Office,4500,10
C14,Café,7000,8
C15,Café,6500,12
C16,Office,3000,6
C17,Café,9500,20
C18,Café,1200,3
C19,Office,800,2
C20,Hotel,2500,4
```

## A first draft that is wrong

> There are four segments: Cafés, Retailers, Offices, and High value customers with revenue of 40,000 or more. Cafés are the core of the business. Recommend a café offer first.

What is wrong with it:

1. **Who the customer is, not how the customer buys.** A café that orders each week and a café that orders three times a year need different treatment. The type does not predict that.
2. **One segment holds 65% of customers.** 13 of 20 customers are cafés. The split says little about them.
3. **Rules that overlap.** C01, C02 and C03 are a café or a retailer and also have revenue over 40,000. The draft does not say which segment they are in.
4. **A customer with no segment.** C20 is a small hotel. It matches no rule.
5. **Segments of one customer.** Retailers has one customer. High value has one customer once the cafés and the retailer are taken out.
6. **No value.** The draft gives no revenue for any segment.

Given these four rules, the script raises a blocker for the customer with no segment, and majors for the overlap, the two small segments and the 65% segment.

## The same segmentation done correctly

The basis is behaviour and value: how much the customer spends and how often it orders. Input file, with the table above saved as `customers.csv`:

```json
{
  "title": "Roastery trade customers", "currency": "GBP", "valueField": "revenue", "minimumShare": 0.1,
  "customersFile": "customers.csv",
  "segments": [
    { "name": "Key accounts", "when": [ { "field": "revenue", "op": ">=", "value": 40000 } ] },
    { "name": "Frequent buyers", "when": [ { "field": "revenue", "op": "<", "value": 40000 }, { "field": "orders", "op": ">=", "value": 24 } ] },
    { "name": "Occasional buyers", "when": [ { "field": "revenue", "op": "<", "value": 40000 }, { "field": "orders", "op": "between", "value": [6, 23] } ] },
    { "name": "Lapsing buyers", "when": [ { "field": "revenue", "op": "<", "value": 40000 }, { "field": "orders", "op": "<", "value": 6 } ] }
  ]
}
```

What the script returns:

| Segment | Rule | Customers | Share of customers | Revenue | Share of revenue | Average revenue |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Key accounts | revenue >= 40000 | 4 | 20% | 206,000 | 55.38% | 51,500 |
| Frequent buyers | revenue < 40000 and orders >= 24 | 7 | 35% | 123,000 | 33.06% | 17,571.43 |
| Occasional buyers | revenue < 40000 and orders between 6 and 23 | 6 | 30% | 38,500 | 10.35% | 6,416.67 |
| Lapsing buyers | revenue < 40000 and orders < 6 | 3 | 15% | 4,500 | 1.21% | 1,500 |
| Total | | 20 | 100% | 372,000 | 100% | |

The script raises no check. Each customer matches one rule, the smallest segment holds 15% of customers against a minimum of 10%, and the largest holds 35%.

The customer list starts: C01, C02, C03 and C04 are Key accounts. C05 to C11 are Frequent buyers. The script writes the full list as a CSV.

## The answer

- **Key accounts** (4 customers, 55.38% of revenue): one named contact each and a yearly price agreement. Losing one costs 51,500 on average.
- **Frequent buyers** (7 customers, 33.06% of revenue): a standing weekly order and a fixed delivery day. This is where growth in share of spend is most likely [Estimate].
- **Occasional buyers** (6 customers, 10.35% of revenue): a monthly call and a minimum order size.
- **Lapsing buyers** (3 customers, 1.21% of revenue): one contact to ask why orders stopped, then no sales effort.
- **Target first:** Key accounts to protect revenue, then Frequent buyers to grow it.
- **Limits:** the rules use one year of orders. The needs of each segment come from the sales team, not from research [Unverified]. Test them in five customer interviews.

What makes this version right: the segments are built on how customers buy, each segment is a rule on data, each customer matches one rule and only one, no segment is too small or too large, and each segment has a count and a value.
