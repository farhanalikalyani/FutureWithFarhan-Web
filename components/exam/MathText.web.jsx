// Web: renders text with LaTeX between $...$ or $$...$$ using KaTeX's MathML
// output, which browsers draw natively (no extra fonts or CSS to serve).
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { useKatex } from "../../utils/katexLoader";
import { splitMath } from "./mathSplit";

function toCss(style) {
  const s = StyleSheet.flatten(style) || {};
  const css = {};
  ["color", "fontFamily", "fontWeight", "textAlign"].forEach((k) => { if (s[k] != null) css[k] = s[k]; });
  if (s.fontSize != null) css.fontSize = s.fontSize + "px";
  if (s.lineHeight != null) css.lineHeight = s.lineHeight + "px";
  if (s.marginTop != null) css.marginTop = s.marginTop + "px";
  if (s.marginBottom != null) css.marginBottom = s.marginBottom + "px";
  if (s.flex != null) css.flex = s.flex;
  if (s.flexShrink != null) css.flexShrink = s.flexShrink;
  return css;
}

export default function MathText({ children, style, inline = false }) {
  const text = typeof children === "string" ? children : String(children ?? "");
  const parts = useMemo(() => splitMath(text), [text]);
  const { katex, failed } = useKatex(parts.some((p) => p.type !== "text"));
  const Tag = inline ? "span" : "div";
  return (
    <Tag style={{ ...toCss(style), whiteSpace: "pre-wrap", overflowWrap: "anywhere", minWidth: 0 }}>
      {parts.map((p, i) => {
        if (p.type === "text") return <span key={i}>{p.value}</span>;
        // Keeps the space while the renderer loads, so the page hardly moves.
        if (!katex) return <span key={i} style={failed ? undefined : { visibility: "hidden" }}>{p.value}</span>;
        const html = katex.renderToString(p.value, {
          displayMode: p.type === "display",
          output: "mathml",
          throwOnError: false,
          trust: false,
          strict: "ignore",
        });
        return p.type === "display"
          ? <div key={i} style={{ overflowX: "auto", margin: "6px 0" }} dangerouslySetInnerHTML={{ __html: html }} />
          : <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </Tag>
  );
}
