// The shared workbook writer the method scripts use to write spreadsheets.
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "vitest";
import { source, unzip } from "./helpers/methods.mjs";

test("the workbook writer escapes text and gives a file a spreadsheet program can read", async () => {
  const { cellName, columnName, workbook } = await import(path.join(source, "../lib/xlsx.mjs"));
  assert.deepEqual([columnName(0), columnName(25), columnName(26), columnName(701), columnName(702), cellName(2, 27)], ["A", "Z", "AA", "ZZ", "AAA", "AB3"]);
  const files = unzip(workbook([{ name: "A&B/C", rows: [["<b> & \"q\"", 1.5, null, { formula: "SUM(B1:B1)", value: 1.5, style: "number" }, { value: 0.25, style: "percent" }]], widths: [10] }]));
  assert.deepEqual(Object.keys(files).sort(), ["[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml"]);
  assert.match(files["xl/workbook.xml"], /name="A&amp;B C"/);
  assert.match(files["xl/worksheets/sheet1.xml"], /&lt;b&gt; &amp; &quot;q&quot;/);
  assert.match(files["xl/worksheets/sheet1.xml"], /<c r="B1"><v>1\.5<\/v><\/c><c r="D1" s="2"><f>SUM\(B1:B1\)<\/f><v>1\.5<\/v><\/c><c r="E1" s="3"><v>0\.25<\/v><\/c>/);
  assert.match(files["xl/styles.xml"], /<cellStyles count="1">/);
});
