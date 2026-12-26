// Web: a note as ordinary HTML (headings, lists, tables), so it can be read by
// screen readers and searched with Ctrl+F.
import { Fragment, useMemo } from "react";
import { useKatex } from "../../utils/katexLoader";
import { splitMath } from "../exam/mathSplit";
import { parseNote } from "../../utils/noteFormat";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const mathHtml = (katex, tex, displayMode) => katex.renderToString(tex, { displayMode, output: "mathml", throwOnError: false, trust: false, strict: "ignore" });

// "big" draws fractions at full height, so formulas in tables are readable on a phone.
function Inline({ text, big }) {
  let bold = false;
  const parts = splitMath(text);
  const { katex, failed } = useKatex(parts.some((p) => p.type !== "text"));
  return parts.map((p, i) => {
    if (p.type !== "text" && !katex) return <span key={i} style={failed ? undefined : { visibility: "hidden" }}>{p.value}</span>;
    if (p.type !== "text") {
      // Formulas side by side (quad, qquad) are separate boxes, so they wrap on a phone.
      const math = p.type === "display"
        ? <span className="eq">{p.value.split(/\\q?quad(?![a-z])/).map((tex, j) => <span key={j} dangerouslySetInnerHTML={{ __html: mathHtml(katex, tex, true) }} />)}</span>
        : <span dangerouslySetInnerHTML={{ __html: mathHtml(katex, (big ? "\\displaystyle " : "") + p.value, false) }} />;
      return bold ? <strong key={i}>{math}</strong> : <Fragment key={i}>{math}</Fragment>;
    }
    return p.value.split("**").map((t, j) => {
      if (j) bold = !bold;
      const parts = t.split("`").map((c, k) => (k % 2 ? <code key={k}>{c}</code> : <Fragment key={k}>{c}</Fragment>));
      return bold ? <strong key={i + "-" + j}>{parts}</strong> : <Fragment key={i + "-" + j}>{parts}</Fragment>;
    });
  });
}

const css = `
.fwf-note{font:400 16px/1.7 ${Fonts.regular},Arial,sans-serif;color:${Colors.textPrimary};overflow-wrap:anywhere}
.fwf-note h2{font:700 21px/1.3 ${Fonts.headingBold},Arial,sans-serif;margin:32px 0 10px;padding-bottom:6px;border-bottom:1px solid ${Colors.border}}
.fwf-note h3{font:600 17px/1.4 ${Fonts.semiBold},Arial,sans-serif;margin:20px 0 6px}
.fwf-note code{font:14px Consolas,monospace;background:${Colors.hover};border-radius:5px;padding:2px 5px}
.fwf-note p{margin:0 0 12px}
.fwf-note .eq{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 40px;margin:6px 0}
.fwf-note .eq>span{max-width:100%;overflow-x:auto;overflow-y:hidden;padding:6px 0}
.fwf-note ul,.fwf-note ol{margin:0 0 14px;padding-left:24px}
.fwf-note li{margin-bottom:5px}
.fwf-note .tip{background:${Colors.orangeSoft};border-radius:10px;padding:12px 14px;margin:14px 0}
.fwf-note .tbl{overflow-x:auto;margin:0 0 16px}
.fwf-note table{border-collapse:collapse;min-width:60%}
.fwf-note th,.fwf-note td{border:1px solid ${Colors.border};padding:8px 12px;text-align:left;vertical-align:top;overflow-wrap:normal}
.fwf-note th{font-weight:600;background:${Colors.hover}}
`;

export default function NoteContent({ text }) {
  const blocks = useMemo(() => parseNote(text), [text]);
  return (
    <div className="fwf-note" id="fwf-note">
      <style>{css}</style>
      {blocks.map((b, i) => {
        if (b.type === "ul" || b.type === "ol") {
          const L = b.type;
          return <L key={i}>{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</L>;
        }
        if (b.type === "table") {
          return (
            <div key={i} className="tbl">
              <table>
                <thead><tr>{b.items[0].map((c, j) => <th key={j}><Inline text={c} big /></th>)}</tr></thead>
                <tbody>{b.items.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}><Inline text={c} big /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (b.type === "tip") return <div key={i} className="tip"><Inline text={b.text} /></div>;
        const T = b.type;
        return <T key={i}><Inline text={b.text} /></T>;
      })}
    </div>
  );
}
