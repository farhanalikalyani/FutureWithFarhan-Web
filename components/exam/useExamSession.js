// State and behaviour of one exam attempt, shared by every exam layout.
//
// Timing: the server sends its own clock reading (serverNow) on every sync.
// The countdown is computed from the session's deadline timestamps and a
// monotonic clock (performance.now), so changing the device clock or
// refreshing the page cannot add time. Firestore rules reject answers after
// the deadline anyway.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  syncExamSession, saveExamProgress, advanceExamSection, submitExamSession,
  readLocalProgress, writeLocalProgress, clearLocalProgress, examErrorMessage,
} from "../../firebase/exam";

const WARN_MINUTES = [15, 5, 1];
const SAVE_DELAY = 400;
const RESYNC_MS = 3 * 60 * 1000;

const perfNow = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

export const QSTATUS = {
  notVisited: "notVisited",
  notAnswered: "notAnswered",
  answered: "answered",
  marked: "marked",
  answeredMarked: "answeredMarked",
};

export function questionStatus(q, answers, marked, visited) {
  const a = !!answers[q.id];
  const m = !!marked[q.id];
  if (a && m) return QSTATUS.answeredMarked;
  if (m) return QSTATUS.marked;
  if (a) return QSTATUS.answered;
  if (visited[q.id]) return QSTATUS.notAnswered;
  return QSTATUS.notVisited;
}

export default function useExamSession(sessionId, { onFinished } = {}) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [visited, setVisited] = useState({});
  const [index, setIndex] = useState(0);
  const [timing, setTiming] = useState(null); // { currentSection, sectionEndsAt, endsAt }
  const [saveState, setSaveState] = useState("saved"); // saved | saving | offline | error
  const [submitting, setSubmitting] = useState(false);
  const [warning, setWarning] = useState(null);
  const [notice, setNotice] = useState(null);
  const [tick, setTick] = useState(0);

  const anchor = useRef({ serverNow: Date.now(), perf: perfNow() });
  const pending = useRef({ answers: {}, marked: {}, visited: {} });
  const saveTimer = useRef(null);
  const inFlight = useRef(false);
  const finishing = useRef(false);
  const advancing = useRef(false);
  const autoRetryAt = useRef(0);
  const warned = useRef(new Set());
  const stateRef = useRef({});
  stateRef.current = { answers, marked, visited, index, timing, session };

  const serverNow = useCallback(() => anchor.current.serverNow + (perfNow() - anchor.current.perf), []);

  const setAnchor = (serverNowMs) => {
    anchor.current = { serverNow: serverNowMs, perf: perfNow() };
  };

  // ── saving ──

  const backupLocally = useCallback((dirty) => {
    const s = stateRef.current;
    writeLocalProgress(sessionId, {
      answers: s.answers, marked: s.marked, visited: s.visited, current: s.index, dirty, at: Date.now(),
    });
  }, [sessionId]);

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    if (inFlight.current) {
      saveTimer.current = setTimeout(flush, SAVE_DELAY);
      return;
    }
    const p = pending.current;
    if (!Object.keys(p.answers).length && !Object.keys(p.marked).length && !Object.keys(p.visited).length) {
      return;
    }
    pending.current = { answers: {}, marked: {}, visited: {} };
    inFlight.current = true;
    const offline = Platform.OS === "web" && typeof navigator !== "undefined" && navigator.onLine === false;
    setSaveState(offline ? "offline" : "saving");
    try {
      await saveExamProgress(sessionId, { ...p, current: stateRef.current.index });
      const left = pending.current;
      const more = Object.keys(left.answers).length + Object.keys(left.marked).length + Object.keys(left.visited).length;
      setSaveState(more ? "saving" : "saved");
      if (!more) backupLocally(false);
    } catch (e) {
      // Put the patch back so it is retried, unless the deadline has passed.
      const denied = String(e?.code || "").includes("permission-denied");
      if (!denied) {
        pending.current = {
          answers: { ...p.answers, ...pending.current.answers },
          marked: { ...p.marked, ...pending.current.marked },
          visited: { ...p.visited, ...pending.current.visited },
        };
        saveTimer.current = setTimeout(flush, 3000);
      }
      setSaveState(denied ? "error" : "offline");
    } finally {
      inFlight.current = false;
    }
  }, [sessionId, backupLocally]);

  const queue = useCallback((kind, qid, value) => {
    pending.current[kind][qid] = value;
    setSaveState("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  useEffect(() => {
    if (session && session.status === "active") backupLocally(true);
  }, [answers, marked, visited, index]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── loading and resuming ──

  const applySession = useCallback((s, serverNowMs, { first } = {}) => {
    setAnchor(serverNowMs);
    setSession(s);
    setTiming({ currentSection: s.currentSection || 0, sectionEndsAt: s.sectionEndsAt, endsAt: s.endsAt });
    if (!first) return;

    let a = { ...(s.answers || {}) };
    let m = { ...(s.marked || {}) };
    let v = { ...(s.visited || {}) };
    let idx = Number.isInteger(s.current) ? s.current : 0;

    // Answers given while offline before a refresh are kept on this device.
    const local = readLocalProgress(s.id);
    if (local && local.dirty && s.status === "active") {
      const allowed = new Set((s.sectionQuestionIds || {})[s.sectional ? String(s.currentSection || 0) : "0"] || []);
      Object.entries(local.answers || {}).forEach(([q, val]) => {
        if (allowed.has(q) && a[q] !== val) { a[q] = val; pending.current.answers[q] = val; }
      });
      Object.keys(local.marked || {}).forEach((q) => { if (!m[q]) { m[q] = true; pending.current.marked[q] = true; } });
      Object.keys(local.visited || {}).forEach((q) => { if (!v[q]) { v[q] = true; pending.current.visited[q] = true; } });
      if (Number.isInteger(local.current)) idx = local.current;
    }
    // Never open a question outside the current section.
    if (s.sectional) {
      const first = s.questions.findIndex((q) => q.sectionIndex === (s.currentSection || 0));
      const q = s.questions[idx];
      if (!q || q.sectionIndex !== (s.currentSection || 0)) idx = Math.max(0, first);
    }
    idx = Math.min(Math.max(0, idx), Math.max(0, s.questions.length - 1));
    setAnswers(a);
    setMarked(m);
    setVisited(v);
    setIndex(idx);
    // Warnings already passed when the student comes back are not repeated.
    const remaining = (s.sectional ? s.sectionEndsAt : s.endsAt) - serverNowMs;
    WARN_MINUTES.forEach((w) => { if (remaining <= w * 60000) warned.current.add(`${s.currentSection || 0}:${w}`); });
    if (Object.keys(pending.current.answers).length) setTimeout(flush, 50);
  }, [flush]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { serverNow: now, session: s } = await syncExamSession(sessionId);
      if (s.status !== "active") {
        clearLocalProgress(sessionId);
        onFinished?.(s.resultId || sessionId, { alreadySubmitted: true });
        return;
      }
      applySession(s, now, { first: true });
    } catch (e) {
      setError(examErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [sessionId, applySession, onFinished]);

  useEffect(() => { load(); }, [load]);

  // Periodic and on-return re-sync: corrects drift and notices a submission
  // made in another tab.
  const resync = useCallback(async () => {
    if (finishing.current) return;
    try {
      const { serverNow: now, session: s } = await syncExamSession(sessionId);
      if (s.status !== "active") {
        finishing.current = true;
        clearLocalProgress(sessionId);
        onFinished?.(s.resultId || sessionId, { alreadySubmitted: true });
        return;
      }
      const prevSection = stateRef.current.timing?.currentSection;
      applySession(s, now);
      if (s.sectional && s.currentSection !== prevSection) moveToSection(s, s.currentSection, "time");
    } catch (e) {
      // offline: keep counting on the last anchor
    }
  }, [sessionId, applySession, onFinished]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(resync, RESYNC_MS);
    const onVisible = () => { if (typeof document !== "undefined" && document.visibilityState === "visible") resync(); };
    const onOnline = () => { flush(); resync(); }; // flush shows "saving" only if something is waiting
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("online", onOnline);
    }
    return () => {
      clearInterval(id);
      if (Platform.OS === "web" && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("online", onOnline);
      }
    };
  }, [!!session, resync, flush]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ask before leaving the page while the exam is running.
  useEffect(() => {
    if (Platform.OS !== "web" || !session) return undefined;
    const handler = (e) => {
      if (finishing.current) return undefined;
      flush();
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [!!session, flush]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── the clock ──

  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [!!session]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = session ? serverNow() : 0;
  const sectionRemainingMs = timing ? Math.max(0, timing.sectionEndsAt - now) : 0;
  const totalRemainingMs = timing ? Math.max(0, timing.endsAt - now) : 0;
  const timerMs = session?.sectional ? sectionRemainingMs : totalRemainingMs;

  // ── submitting ──

  const submit = useCallback(async (reason = "manual") => {
    if (finishing.current) return;
    finishing.current = true;
    setSubmitting(true);
    try {
      await flush();
      const { resultId } = await submitExamSession(sessionId, reason);
      clearLocalProgress(sessionId);
      onFinished?.(resultId, { reason });
    } catch (e) {
      finishing.current = false;
      setSubmitting(false);
      setNotice({ type: "error", text: examErrorMessage(e) + " Your answers are saved. Press Submit again when you are back online." });
    }
  }, [flush, sessionId, onFinished]);

  // ── sections ──

  const moveToSection = useCallback((s, sectionIndex, why) => {
    const firstQ = s.questions.findIndex((q) => q.sectionIndex === sectionIndex);
    if (firstQ >= 0) setIndex(firstQ);
    if (why === "time") {
      setNotice({ type: "info", text: `Time for ${s.sections[sectionIndex - 1]?.name || "the previous section"} is over. You are now in ${s.sections[sectionIndex]?.name}.` });
    }
  }, []);

  const leaveSection = useCallback(async (why = "manual") => {
    const s = stateRef.current.session;
    const t = stateRef.current.timing;
    if (!s || !s.sectional || advancing.current) return;
    advancing.current = true;
    try {
      await flush();
      const res = await advanceExamSection(sessionId, t.currentSection);
      setAnchor(res.serverNow);
      if (res.status !== "active") {
        finishing.current = true;
        clearLocalProgress(sessionId);
        onFinished?.(sessionId, { reason: "timeout" });
        return;
      }
      setTiming({ currentSection: res.currentSection, sectionEndsAt: res.sectionEndsAt, endsAt: res.endsAt });
      setSession((prev) => ({ ...prev, currentSection: res.currentSection }));
      if (res.currentSection !== t.currentSection) moveToSection(s, res.currentSection, why);
    } catch (e) {
      setNotice({ type: "error", text: examErrorMessage(e) });
    } finally {
      advancing.current = false;
    }
  }, [flush, sessionId, onFinished, moveToSection]);

  // Time-outs and warnings, checked on every tick.
  useEffect(() => {
    if (!session || !timing || finishing.current) return;
    const lastSection = session.sections.length - 1;
    const due = Date.now() >= autoRetryAt.current;
    if (session.sectional && timing.currentSection < lastSection) {
      if (sectionRemainingMs <= 0 && due) {
        autoRetryAt.current = Date.now() + 5000;
        leaveSection("time");
      }
    } else if (timerMs <= 0) {
      if (due) {
        autoRetryAt.current = Date.now() + 5000;
        submit("timeout");
      }
      return;
    }
    for (const w of WARN_MINUTES) {
      const key = `${timing.currentSection}:${w}`;
      if (timerMs > 0 && timerMs <= w * 60000 && !warned.current.has(key)) {
        WARN_MINUTES.forEach((x) => { if (x >= w) warned.current.add(`${timing.currentSection}:${x}`); });
        const what = session.sectional && session.sections.length > 1 ? "in this section" : "";
        setWarning(`${w} minute${w > 1 ? "s" : ""} remaining ${what}`.trim() + ".");
        break;
      }
    }
  }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── answering and navigating ──

  const questions = session?.questions || [];
  const current = questions[index] || null;
  const currentSection = timing?.currentSection || 0;
  const editable = !!session && !submitting && (!session.sectional || current?.sectionIndex === currentSection);

  useEffect(() => {
    if (current && !visited[current.id] && session?.status === "active") {
      setVisited((v) => ({ ...v, [current.id]: true }));
      queue("visited", current.id, true);
    }
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = useCallback((optionId) => {
    if (!current || !editable) return;
    setAnswers((a) => ({ ...a, [current.id]: optionId }));
    queue("answers", current.id, optionId);
  }, [current, editable, queue]);

  const selectFor = useCallback((qid, optionId) => {
    const q = questions.find((x) => x.id === qid);
    if (!q || submitting || (session?.sectional && q.sectionIndex !== currentSection)) return;
    setAnswers((a) => ({ ...a, [qid]: optionId }));
    queue("answers", qid, optionId);
  }, [questions, submitting, session, currentSection, queue]);

  const clear = useCallback((qid) => {
    const id = qid || current?.id;
    if (!id || submitting) return;
    setAnswers((a) => { const n = { ...a }; delete n[id]; return n; });
    queue("answers", id, null);
  }, [current, submitting, queue]);

  const toggleMark = useCallback(() => {
    if (!current || submitting) return;
    const on = !marked[current.id];
    setMarked((m) => { const n = { ...m }; if (on) n[current.id] = true; else delete n[current.id]; return n; });
    queue("marked", current.id, on);
  }, [current, marked, submitting, queue]);

  const canOpen = useCallback((i) => {
    const q = questions[i];
    if (!q) return false;
    if (session?.sectional && q.sectionIndex !== currentSection) return false;
    if (session?.navigation?.allowBack === false && i < index) return false;
    return true;
  }, [questions, session, currentSection, index]);

  const goTo = useCallback((i) => { if (canOpen(i)) setIndex(i); }, [canOpen]);
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  const counts = useMemo(() => {
    const c = { notVisited: 0, notAnswered: 0, answered: 0, marked: 0, answeredMarked: 0 };
    questions.forEach((q) => { c[questionStatus(q, answers, marked, visited)] += 1; });
    return c;
  }, [questions, answers, marked, visited]);

  return {
    loading, error, reload: load,
    session, questions, index, current, currentSection,
    answers, marked, visited, counts,
    timerMs, sectionRemainingMs, totalRemainingMs,
    saveState, submitting, editable,
    warning, dismissWarning: () => setWarning(null),
    notice, dismissNotice: () => setNotice(null),
    select, selectFor, clear, toggleMark, goTo, next, prev, canOpen,
    leaveSection, submit, flush,
  };
}

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
