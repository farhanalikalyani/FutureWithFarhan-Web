// Wraps FWF's own content: a faint watermark naming the account, and no
// selecting, copying, dragging, right-clicking or printing.
//
// These are deterrents. They cannot stop a screenshot, a photo of the screen or
// someone who knows the browser's developer tools. The watermark is what makes a
// shared copy traceable: the code is the start of the account id, and
// Admin > Users finds the student by it. Real access control is on the server
// (functions/content.js) and in firestore.rules.
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { accountCode } from "../../utils/accountCode";

const CSS = `
.fwf-protected{position:relative;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.fwf-protected input,.fwf-protected textarea{-webkit-user-select:text;user-select:text}
.fwf-protected img{-webkit-user-drag:none}
.fwf-mark{position:absolute;inset:0;pointer-events:none;z-index:5}
.fwf-copynote{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);max-width:min(420px,calc(100vw - 32px));box-sizing:border-box;background:#173746;color:#fff;border-radius:10px;padding:10px 16px;font:500 14px/1.5 Inter,Arial,sans-serif;z-index:1000;text-align:center}
@media print{body *{display:none!important}body::after{content:"FWF study material is for reading at Future With Farhan. Printing is switched off.";font:16px Arial}}
`;

const xml = (s) => s.replace(/[<>&"']/g, "");
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// A tile of slanted text. seed moves it, so two pages do not carry the same pattern.
function markStyle(label, seed) {
  const h = hash(seed);
  const angle = -(18 + (h % 13));
  const w = 340 + (h % 5) * 14;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="210"><g transform="rotate(${angle} ${w / 2} 105)" font-family="Arial,sans-serif" fill="#173746" fill-opacity="0.085" text-anchor="middle"><text x="${w / 2}" y="98" font-size="16" font-weight="700">${xml(label)}</text><text x="${w / 2}" y="120" font-size="13">Future With Farhan</text></g></svg>`;
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundPosition: `${h % 170}px ${h % 105}px` };
}

const inField = (e) => !!e.target.closest?.("input,textarea,[contenteditable=true]");

export default function Protected({ children, seed = "", style }) {
  const { user } = useAuth();
  const [warned, setWarned] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const label = user ? `${(user.displayName || "Student").slice(0, 24)} · FWF-${accountCode(user.uid)}` : "FWF study material";
  const mark = useMemo(() => markStyle(label, label + seed), [label, seed]);

  const stop = (e) => {
    if (inField(e)) return;
    e.preventDefault();
    setWarned(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setWarned(false), 2600);
  };

  return (
    <div className="fwf-protected" style={style} onCopy={stop} onCut={stop} onContextMenu={stop} onDragStart={stop}>
      <style>{CSS}</style>
      {children}
      <div className="fwf-mark" style={mark} aria-hidden="true" />
      <div role="status">{warned ? <div className="fwf-copynote">This material is for studying on FWF. Copying is switched off.</div> : null}</div>
    </div>
  );
}
