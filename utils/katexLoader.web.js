// Loads the formula renderer in its own file, after the page is up, so screens
// without formulas do not wait for it.
import { useEffect, useState } from "react";

let katex = null;
let loading = null;

export function loadKatex() {
  if (!loading) {
    loading = import("katex").then((m) => { katex = m.default || m; return katex; });
    loading.catch(() => { loading = null; });
  }
  return loading;
}

// Returns the renderer, or null while it loads. "failed" is true if it could not
// be loaded after three tries; the formula's source text is shown then.
export function useKatex(needed) {
  const [state, setState] = useState({ katex, failed: false });
  useEffect(() => {
    if (!needed || katex) { if (katex && !state.katex) setState({ katex, failed: false }); return undefined; }
    let live = true;
    let timer = null;
    const attempt = (n) => loadKatex().then(
      (k) => { if (live) setState({ katex: k, failed: false }); },
      () => {
        if (!live) return;
        if (n >= 3) setState({ katex: null, failed: true });
        else timer = setTimeout(() => attempt(n + 1), n * 1000);
      },
    );
    attempt(1);
    return () => { live = false; clearTimeout(timer); };
  }, [needed]);
  return { katex: state.katex || katex, failed: state.failed };
}
