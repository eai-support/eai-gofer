// Reads a numbered outline: one labelled top line, then one line per item with its number first.
//   Key question: Why did software renewals fall 8% this year?
//   1 Did fewer customers reach their renewal date in good standing?
//   1.1 Did product usage fall before renewal?
// List marks, quote marks and indents before a line are dropped. A line with no label and no number is skipped.

// `labels` are the names the top line can start with. `noRoot` and `noNodes` are the errors for an outline without one.
export function parseOutline(text, { labels, noRoot, noNodes }) {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/^[\s>*-]+/, "").trim()).filter(Boolean);
  const topLine = new RegExp(`^(?:${labels.join("|")})\\s*:\\s*(.+)$`, "i");
  let root = null;
  const nodes = [];
  for (const line of lines) {
    const top = line.match(topLine);
    if (top) {
      root = top[1].trim();
      continue;
    }
    const node = line.match(/^(\d+(?:\.\d+)*)[.)]?\s+(.+)$/);
    if (node) nodes.push({ id: node[1], text: node[2].trim() });
  }
  if (!root) throw new Error(noRoot);
  if (!nodes.length) throw new Error(noNodes);
  return { root, nodes };
}
