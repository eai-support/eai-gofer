// Text helpers the method scripts share: empty values, words in common, sentences, and CSV tables.

// A field the author left open: nothing, "TBC" (to be confirmed), "TBD", "?", "n/a", "none" or dashes.
export const isEmpty = (value) => value === null || value === undefined || /^(|tbc|tbd|\?+|n\/a|none|-+)$/i.test(String(value).trim());

// Words that say nothing about the subject. A method that needs more adds them: stopWordsWith("because its than").
const common = "a an and are as at be by did do does for from has have how in is it of on or our so that the their them these they this to was we were what when where which who why will with would";
export const stopWordsWith = (extra = "") => new Set(`${common} ${extra}`.trim().split(" "));
const commonWords = stopWordsWith();

export const tokens = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
// Drop a plural "s", so "claims" and "claim" are one word.
export const stem = (word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);
// The set of words that carry the meaning: three letters or more, and not a stop word.
//   stems: count a plural and its singular as one word. shortNumbers: also keep a token of one or two characters that holds a digit.
export function wordSet(text, { stopWords = commonWords, stems = false, shortNumbers = false } = {}) {
  const kept = tokens(text).filter((word) => (word.length > 2 || (shortNumbers && /\d/.test(word))) && !stopWords.has(word));
  return new Set(stems ? kept.map(stem) : kept);
}

export const sharedWords = (first, second) => [...first].filter((word) => second.has(word));
// The share of words two sets have in common, from 0 to 1. `of` is what it is a share of:
// the "smaller" set, the "larger" set, or "all" the words in either set. It is 0 when a set is empty.
export function overlap(first, second, of = "smaller") {
  if (!first.size || !second.size) return 0;
  const shared = sharedWords(first, second).length;
  const total = { smaller: Math.min(first.size, second.size), larger: Math.max(first.size, second.size), all: first.size + second.size - shared }[of];
  if (!total) throw new Error(`overlap cannot be a share of "${of}". Use "smaller", "larger" or "all".`);
  return shared / total;
}

export const sentences = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/).filter((part) => part.trim()).length;

// One CSV cell. A missing value is an empty cell. Every cell is quoted, or with "needed" only a cell that would break the row.
export function csvCell(value, quotes = "all") {
  const text = String(value ?? "");
  return quotes === "needed" && !/[",\n\r]/.test(text) ? text : `"${text.replace(/"/g, '""')}"`;
}
export const csvTable = (rows, quotes = "all") => `${rows.map((row) => row.map((value) => csvCell(value, quotes)).join(",")).join("\n")}\n`;
