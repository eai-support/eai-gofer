#!/usr/bin/env node
// Compare candidate prices: margin, profit, the volume change each price can bear, and where each price sits between cost, competitors and value. Writes a workbook with live formulas.
//
//   node scripts/pricing-strategy.mjs <input.json> [--out <file.xlsx>]
//
// Input (prices and costs for one unit; rates as fractions such as 0.10 for 10%):
//   {
//     "title": "Route planner", "currency": "EUR",
//     "unitCost": 22,                               // the cost floor: variable cost of one unit
//     "competitorPrices": { "low": 45, "high": 70 }, // what customers pay competitors, after discounts
//     "valueCeiling": 95,                           // the customer's value or willingness to pay for one unit
//     "current": { "listPrice": 60, "discountRate": 0.10, "volume": 4000 },
//     "elasticity": { "value": -1.2, "basis": "Price test, March 2026" },   // optional
//     "candidates": [
//       { "name": "Raise list to 66", "listPrice": 66 },                    // volume comes from the elasticity
//       { "name": "Cut discount to 5%", "listPrice": 60, "discountRate": 0.05, "volume": 3900 }  // or state the volume
//     ]
//   }
// The realised price is list price x (1 - discount). A candidate with no discountRate keeps the current one.
// Elasticity is the % change in volume for a 1% change in realised price, as a negative number. Volume = current volume x (1 + elasticity x price change).
// Break-even volume change = -price change / (current unit margin + price change). It is the volume change at which profit equals current profit.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present that price.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const percent = (value) => `${round(value * 100, 1)}%`;

function positive(value, name) {
  if (!isNumber(value)) throw new Error(`${name} is required, as a number.`);
  if (value <= 0) throw new Error(`${name} must be above 0.`);
  return value;
}
function discount(value, name) {
  if (!isNumber(value)) throw new Error(`${name} must be a fraction such as 0.10 for 10%.`);
  if (value >= 1) throw new Error(`${name} ${value} reads as ${value * 100}%. Give a fraction such as 0.10 for 10%.`);
  if (value < 0) throw new Error(`${name} cannot be negative.`);
  return value;
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  if (!isNumber(input.unitCost) || input.unitCost < 0) throw new Error("unitCost is required: the variable cost of one unit, as a number of 0 or more. It is the cost floor.");
  const floor = input.unitCost;
  const ceiling = positive(input.valueCeiling, "valueCeiling");
  if (ceiling <= floor) throw new Error(`valueCeiling ${ceiling} is not above unitCost ${floor}. There is no price that covers cost and that the customer will pay. Check both figures.`);
  if (!input.competitorPrices || typeof input.competitorPrices !== "object") throw new Error("competitorPrices is required, as { low, high }.");
  const low = positive(input.competitorPrices.low, "competitorPrices.low");
  const high = positive(input.competitorPrices.high, "competitorPrices.high");
  if (low > high) throw new Error("competitorPrices.low is above competitorPrices.high. Give the lower price first.");
  if (!input.current || typeof input.current !== "object") throw new Error("current is required, as { listPrice, discountRate, volume }.");
  const currentList = positive(input.current.listPrice, "current.listPrice");
  const discountStated = input.current.discountRate !== undefined && input.current.discountRate !== null;
  const currentDiscount = discountStated ? discount(input.current.discountRate, "current.discountRate") : 0;
  const currentVolume = positive(input.current.volume, "current.volume");
  const fixedCosts = input.fixedCosts === undefined || input.fixedCosts === null ? 0 : input.fixedCosts;
  if (!isNumber(fixedCosts) || fixedCosts < 0) throw new Error("fixedCosts must be a number of 0 or more.");
  let elasticity = null;
  let elasticityBasis = null;
  if (input.elasticity !== undefined && input.elasticity !== null) {
    const given = typeof input.elasticity === "object" ? input.elasticity : { value: input.elasticity };
    if (!isNumber(given.value)) throw new Error("elasticity.value must be a number such as -1.2.");
    if (given.value > 0) throw new Error(`elasticity.value ${given.value} is positive. Give it as a negative number: -1.2 means volume falls 1.2% when price rises 1%.`);
    elasticity = given.value;
    elasticityBasis = typeof given.basis === "string" && given.basis.trim() ? given.basis.trim() : null;
  }
  if (!Array.isArray(input.candidates) || input.candidates.length === 0) throw new Error("candidates is required: a list with at least one candidate price.");

  const currentPrice = currentList * (1 - currentDiscount);
  const currentMargin = currentPrice - floor;
  const currentProfit = currentMargin * currentVolume - fixedCosts;
  const place = (price) => (price < low ? "Below competitors" : price > high ? "Above competitors" : "In the competitor range");
  const line = (name, listPrice, discountRate, volume, volumeSource) => {
    const price = listPrice * (1 - discountRate);
    const margin = price - floor;
    const change = price - currentPrice;
    const profit = margin * volume - fixedCosts;
    return { name, listPrice, discountRate, price, margin, volume, volumeSource, profit, change, breakEven: change === 0 ? 0 : currentMargin + change > 0 ? -change / (currentMargin + change) : null, volumeChange: volume / currentVolume - 1 };
  };
  const names = new Set();
  const raw = input.candidates.map((candidate, index) => {
    const label = `candidates[${index}]`;
    if (!candidate || typeof candidate !== "object") throw new Error(`${label} must be an object.`);
    if (typeof candidate.name !== "string" || !candidate.name.trim()) throw new Error(`${label} needs a name.`);
    const name = candidate.name.trim();
    if (names.has(name)) throw new Error(`Two candidates are named "${name}". Give each candidate its own name.`);
    names.add(name);
    const listPrice = positive(candidate.listPrice, `${name}: listPrice`);
    const discountRate = candidate.discountRate === undefined || candidate.discountRate === null ? currentDiscount : discount(candidate.discountRate, `${name}: discountRate`);
    const stated = candidate.volume !== undefined && candidate.volume !== null;
    if (stated && (!isNumber(candidate.volume) || candidate.volume < 0)) throw new Error(`${name}: volume must be a number of 0 or more.`);
    if (!stated && elasticity === null) throw new Error(`${name}: no volume and no elasticity is given, so the volume response cannot be computed. Give a volume for the candidate, or an elasticity.`);
    const price = listPrice * (1 - discountRate);
    const volume = stated ? candidate.volume : Math.max(0, currentVolume * (1 + elasticity * (price / currentPrice - 1)));
    return line(name, listPrice, discountRate, volume, stated ? "stated" : "elasticity");
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (currentMargin <= 0) add("blocker", `The current realised price of ${round(currentPrice)} does not cover the unit cost of ${round(floor)}. Every unit sold loses money. Check the cost and the discount before you compare candidates.`);
  if (!discountStated) add("major", "No discount is given for the current price, so the list price is used as the realised price. If customers pay less than list, every margin here is too high. Give current.discountRate, or 0 when no discount is given.");
  const usesElasticity = raw.some((item) => item.volumeSource === "elasticity");
  if (usesElasticity && !elasticityBasis) add("major", `The elasticity of ${elasticity} has no basis. Say where it comes from: a price test, past price changes, or a survey. With no basis, label it [Assumption] and show the result at a second value.`);
  for (const item of raw) {
    if (item.price < floor) add("blocker", `${item.name}: the realised price of ${round(item.price)} is below the cost floor of ${round(floor)}. Every unit sold loses money.`);
    if (item.price > ceiling) add("blocker", `${item.name}: the realised price of ${round(item.price)} is above the value ceiling of ${round(ceiling)}. The customer pays more than the offer is worth to them, so the volume assumption does not hold.`);
    if (item.breakEven !== null && round(item.profit) < round(currentProfit)) {
      if (item.change > 0) add("major", `${item.name}: the price rise pays only if volume falls by less than ${percent(-item.breakEven)}. The assumed fall is ${percent(-item.volumeChange)}, so profit falls.`);
      else if (item.change < 0) add("major", `${item.name}: the price cut pays only if volume rises by more than ${percent(item.breakEven)}. The assumed rise is ${percent(item.volumeChange)}, so profit falls.`);
      else add("major", `${item.name}: the realised price does not change and the volume falls, so profit falls.`);
    }
    if (item.price >= floor && item.price < low && ceiling > high) add("minor", `${item.name}: the realised price of ${round(item.price)} is below every competitor, and the value ceiling of ${round(ceiling)} is above them. Check that the price does not give away value the customer would pay for.`);
    if (item.volumeSource === "elasticity" && elasticity === 0 && item.change !== 0) add("major", `${item.name}: an elasticity of 0 says no customer reacts to price. State the evidence, or use a negative value.`);
  }

  const shape = (item) => ({
    name: item.name,
    listPrice: round(item.listPrice),
    discountRate: round(item.discountRate, 4),
    realisedPrice: round(item.price),
    unitMargin: round(item.margin),
    marginRate: round(item.margin / item.price, 4),
    volume: round(item.volume),
    volumeSource: item.volumeSource,
    revenue: round(item.price * item.volume),
    profit: round(item.profit),
    profitChange: round(item.profit - currentProfit),
    priceChange: round(item.price / currentPrice - 1, 4),
    // The volume change at which profit equals current profit. Negative: volume that can be lost. Positive: volume that must be won.
    breakEvenVolumeChange: round(item.breakEven, 4),
    assumedVolumeChange: round(item.volumeChange, 4),
    // 0 is the cost floor and 1 is the value ceiling.
    positionInRange: round((item.price - floor) / (ceiling - floor), 4),
    againstCompetitors: place(item.price),
  });
  const candidates = raw.map(shape);
  const best = [...raw].filter((item) => item.price >= floor && item.price <= ceiling).sort((a, b) => b.profit - a.profit)[0];

  return {
    title: input.title ?? "Pricing",
    currency: input.currency ?? "",
    unitCost: floor,
    competitorPrices: { low, high },
    valueCeiling: ceiling,
    fixedCosts,
    elasticity,
    elasticityBasis,
    discountStated,
    current: shape(line("Current", currentList, currentDiscount, currentVolume, "stated")),
    candidates,
    // The candidate inside floor and ceiling with the highest profit. It is not a recommendation: the volume response is an assumption.
    highestProfit: best && round(best.profit) > round(currentProfit) ? best.name : "Current",
    checks,
  };
}

export function toWorkbook(result) {
  const first = 10; // one-based row of the current price; candidates follow
  const all = [result.current, ...result.candidates];
  const header = ["Price", "List price", "Discount", "Realised price", "Unit margin", "Margin rate", "Volume", "Revenue", "Profit", "Profit change", "Price change", "Break-even volume change", "Assumed volume change", "Position: 0 floor, 1 ceiling", "Against competitors"];
  const row = (item, index) => {
    const r = first + index;
    const volume = item.volumeSource === "elasticity" ? { formula: `MAX(0,$G$${first}*(1+$B$7*(D${r}/$D$${first}-1)))`, value: item.volume, style: "decimal" } : { value: item.volume, style: "decimal" };
    return [
      item.name,
      { value: item.listPrice, style: "decimal" },
      { value: item.discountRate, style: "percent" },
      { formula: `B${r}*(1-C${r})`, value: item.realisedPrice, style: "decimal" },
      { formula: `D${r}-$B$2`, value: item.unitMargin, style: "decimal" },
      { formula: `E${r}/D${r}`, value: item.marginRate, style: "percent" },
      volume,
      { formula: `D${r}*G${r}`, value: item.revenue, style: "decimal" },
      { formula: `E${r}*G${r}-$B$6`, value: item.profit, style: "decimal" },
      { formula: `I${r}-$I$${first}`, value: item.profitChange, style: "decimal" },
      { formula: `D${r}/$D$${first}-1`, value: item.priceChange, style: "percent" },
      item.breakEvenVolumeChange === null ? "None: the price is at or below cost" : { formula: `-(D${r}-$D$${first})/($E$${first}+D${r}-$D$${first})`, value: item.breakEvenVolumeChange, style: "percent" },
      { formula: `G${r}/$G$${first}-1`, value: item.assumedVolumeChange, style: "percent" },
      { formula: `(D${r}-$B$2)/($B$5-$B$2)`, value: item.positionInRange, style: "decimal" },
      item.againstCompetitors,
    ];
  };
  const rows = [
    [{ value: `${result.title}: price comparison${result.currency ? ` (${result.currency})` : ""}`, style: "bold" }],
    ["Cost floor (unit cost)", { value: result.unitCost, style: "decimal" }],
    ["Competitor price, low", { value: result.competitorPrices.low, style: "decimal" }],
    ["Competitor price, high", { value: result.competitorPrices.high, style: "decimal" }],
    ["Value ceiling", { value: result.valueCeiling, style: "decimal" }],
    ["Fixed costs", { value: result.fixedCosts, style: "decimal" }],
    [`Elasticity${result.elasticity === null ? " (none given)" : result.elasticityBasis ? ` (${result.elasticityBasis})` : " (no basis given)"}`, result.elasticity === null ? null : { value: result.elasticity, style: "decimal" }],
    [],
    header.map((value) => ({ value, style: "bold" })),
    ...all.map(row),
  ];
  const checks = [
    [{ value: "Checks", style: "bold" }],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Prices", rows, widths: [34, 12, 10, 14, 12, 12, 12, 14, 14, 14, 12, 24, 22, 26, 24] },
    { name: "Checks", rows: checks, widths: [120] },
  ]);
}

runCli(import.meta.url, "node scripts/pricing-strategy.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
