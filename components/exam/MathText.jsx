// Phones: React Native cannot draw MathML, so maths is shown as readable
// plain text (LaTeX commands simplified). The web build uses MathText.web.jsx.
import { Text } from "react-native";
import { splitMath } from "./mathSplit";

const REPLACE = [
  [/\\times/g, "×"], [/\\cdot/g, "·"], [/\\div/g, "÷"], [/\\pm/g, "±"], [/\\le(q)?/g, "≤"], [/\\ge(q)?/g, "≥"],
  [/\\ne(q)?/g, "≠"], [/\\pi/g, "π"], [/\\theta/g, "θ"], [/\\lambda/g, "λ"], [/\\alpha/g, "α"], [/\\beta/g, "β"],
  [/\\int/g, "∫"], [/\\sqrt\{([^}]*)\}/g, "√($1)"], [/\\[dt]?frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)"],
  [/\^\\circ/g, "°"], [/\\,/g, " "], [/\\text\{([^}]*)\}/g, "$1"], [/\\displaystyle/g, ""], [/\\left|\\right/g, ""],
  [/\\(sin|cos|tan|ln|log)/g, "$1"], [/\\begin\{pmatrix\}|\\end\{pmatrix\}/g, ""], [/\\\\/g, "; "], [/&/g, " "],
  [/[{}]/g, ""],
];

function plain(tex) {
  return REPLACE.reduce((s, [re, to]) => s.replace(re, to), tex);
}

export default function MathText({ children, style }) {
  const text = typeof children === "string" ? children : String(children ?? "");
  const out = splitMath(text).map((p) => (p.type === "text" ? p.value : plain(p.value))).join("");
  return <Text style={style}>{out}</Text>;
}
