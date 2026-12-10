// Splits "text $x^2$ more $$\\int f$$" into text / inline / display parts.
// A backslash-escaped \$ stays a literal dollar sign.
export function splitMath(text) {
  const parts = [];
  let buf = "";
  let i = 0;
  while (i < text.length) {
    if (text[i] === "\\" && text[i + 1] === "$") { buf += "$"; i += 2; continue; }
    if (text[i] === "$") {
      const display = text[i + 1] === "$";
      const open = display ? 2 : 1;
      const close = text.indexOf(display ? "$$" : "$", i + open);
      if (close > i + open) {
        if (buf) parts.push({ type: "text", value: buf });
        buf = "";
        parts.push({ type: display ? "display" : "inline", value: text.slice(i + open, close) });
        i = close + open;
        continue;
      }
    }
    buf += text[i];
    i += 1;
  }
  if (buf) parts.push({ type: "text", value: buf });
  return parts;
}
