// A safe formula for the methods that take a model from the person: + - * / and parentheses over numbers and names.
// The text is parsed into a tree. No text is ever run as code.
export function parseFormula(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error('formula is required, such as "units * (price - unitCost) - fixedCosts".');
  if (text.length > 1000) throw new Error("The formula is longer than 1,000 characters. Split the model into fewer, larger drivers.");
  const tokens = [];
  for (let at = 0; at < text.length; ) {
    const rest = text.slice(at);
    const space = rest.match(/^\s+/);
    if (space) {
      at += space[0].length;
      continue;
    }
    const number = rest.match(/^(?:\d+\.?\d*|\.\d+)/);
    const name = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (number) tokens.push({ type: "number", value: Number(number[0]), at });
    else if (name) tokens.push({ type: "name", value: name[0], at });
    else if ("+-*/()".includes(rest[0])) tokens.push({ type: rest[0], at });
    else throw new Error(`The formula has "${rest[0]}" at position ${at + 1}, which it cannot use. Use numbers, driver names, + - * / and parentheses.`);
    at += (number ?? name ?? [rest[0]])[0].length;
  }
  let position = 0;
  let depth = 0;
  const peek = () => tokens[position]?.type;
  const fail = () => {
    const token = tokens[position];
    throw new Error(token ? `The formula cannot be read at position ${token.at + 1}. Check the operators and parentheses.` : "The formula ends too early. Check the operators and parentheses.");
  };
  const primary = () => {
    const token = tokens[position];
    if (!token) fail();
    if (token.type === "number" || token.type === "name") {
      position += 1;
      return token.type === "number" ? { number: token.value } : { name: token.value };
    }
    if (token.type === "(") {
      position += 1;
      depth += 1;
      if (depth > 50) throw new Error("The formula nests parentheses more than 50 deep. Simplify it.");
      const inner = expression();
      if (peek() !== ")") fail();
      position += 1;
      depth -= 1;
      return inner;
    }
    return fail();
  };
  const unary = () => {
    let negate = false;
    while (peek() === "-" || peek() === "+") {
      if (peek() === "-") negate = !negate;
      position += 1;
    }
    const value = primary();
    return negate ? { op: "neg", left: value } : value;
  };
  const term = () => {
    let left = unary();
    while (peek() === "*" || peek() === "/") {
      const op = tokens[position].type;
      position += 1;
      left = { op, left, right: unary() };
    }
    return left;
  };
  function expression() {
    let left = term();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[position].type;
      position += 1;
      left = { op, left, right: term() };
    }
    return left;
  }
  const tree = expression();
  if (position < tokens.length) fail();
  return tree;
}

export function namesIn(tree, found = new Set()) {
  if (tree.name !== undefined) found.add(tree.name);
  if (tree.left) namesIn(tree.left, found);
  if (tree.right) namesIn(tree.right, found);
  return found;
}

// `values` is a Map of driver name to number. Division by zero gives a value that is not finite; the caller decides what to do.
export function evaluate(tree, values) {
  if (tree.number !== undefined) return tree.number;
  if (tree.name !== undefined) return values.get(tree.name);
  const left = evaluate(tree.left, values);
  if (tree.op === "neg") return -left;
  const right = evaluate(tree.right, values);
  if (tree.op === "+") return left + right;
  if (tree.op === "-") return left - right;
  if (tree.op === "*") return left * right;
  return left / right;
}

// The same tree as a spreadsheet formula. `ref` gives the cell for a driver name.
export function toSheetFormula(tree, ref) {
  if (tree.number !== undefined) return String(tree.number);
  if (tree.name !== undefined) return ref(tree.name);
  if (tree.op === "neg") return `(-${toSheetFormula(tree.left, ref)})`;
  return `(${toSheetFormula(tree.left, ref)}${tree.op}${toSheetFormula(tree.right, ref)})`;
}
