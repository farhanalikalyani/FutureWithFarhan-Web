// The small text format notes are written in:
//   ## Heading   ### Sub-heading   - bullet   1. step   > tip
//   | a | b |    table (first row is the header)
//   **bold**, `code` and $maths$ inside any line
export function parseNote(text) {
  const blocks = [];
  let para = null;
  const list = (type, item) => {
    const last = blocks[blocks.length - 1];
    if (!para && last && last.type === type && last.open) last.items.push(item);
    else blocks.push({ type, items: [item], open: true });
    para = null;
  };
  String(text || "").replace(/\r/g, "").split("\n").forEach((raw) => {
    const line = raw.trim();
    let m;
    if (!line) {
      para = null;
      if (blocks.length) blocks[blocks.length - 1].open = false;
    } else if ((m = /^(#{2,3}) (.+)$/.exec(line))) { para = null; blocks.push({ type: m[1].length === 2 ? "h2" : "h3", text: m[2] }); }
    else if ((m = /^- (.+)$/.exec(line))) list("ul", m[1]);
    else if ((m = /^\d+\. (.+)$/.exec(line))) list("ol", m[1]);
    else if ((m = /^> (.+)$/.exec(line))) { para = null; blocks.push({ type: "tip", text: m[1] }); }
    else if (/^\|.*\|$/.test(line)) {
      if (!/^\|[\s:|-]+\|$/.test(line)) list("table", splitCells(line));
    } else if (para) para.text += " " + line;
    else { para = { type: "p", text: line }; blocks.push(para); }
  });
  return blocks;
}

// "|" inside $...$ belongs to the maths, not to the table.
function splitCells(line) {
  const cells = [""];
  let math = false;
  for (const c of line.slice(1, -1)) {
    if (c === "$") math = !math;
    if (c === "|" && !math) cells.push("");
    else cells[cells.length - 1] += c;
  }
  return cells.map((c) => c.trim());
}
