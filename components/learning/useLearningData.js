// Loads everything the insights need, from the student's own records only.
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../firebase/config";
import * as read from "../../firebase/read";
import { getMyExamResults } from "../../firebase/exam";
import { getTopicProgress, countUnresolvedMistakes } from "../../firebase/learning";
import { topicList } from "../../utils/insights";

export function useLearningData(user) {
  const [state, setState] = useState({ loading: true, profile: null, topics: [], unresolved: 0, examResults: [], error: "" });

  const load = useCallback(async () => {
    if (!user) { setState((s) => ({ ...s, loading: false })); return; }
    const [p, t, u, r] = await Promise.allSettled([
      read.getDoc(read.doc(read.rdb, "users", user.uid)),
      getTopicProgress(user.uid),
      countUnresolvedMistakes(user.uid),
      getMyExamResults(user.uid),
    ]);
    const failed = [p, t, u, r].some((x) => x.status === "rejected");
    setState({
      loading: false,
      profile: p.status === "fulfilled" && p.value.exists() ? p.value.data() : null,
      topics: t.status === "fulfilled" ? topicList(t.value) : [],
      unresolved: u.status === "fulfilled" ? u.value : 0,
      examResults: r.status === "fulfilled" ? r.value : [],
      error: failed ? "Some of your data could not be loaded. Pull to refresh or check your connection." : "",
    });
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Only for the student's own editable fields (exam plan, eligibility).
  const saveProfile = useCallback(async (patch) => {
    setState((s) => ({ ...s, profile: { ...(s.profile || {}), ...patch } }));
    await setDoc(doc(db, "users", user.uid), patch, { merge: true });
  }, [user]);

  return { ...state, reload: load, saveProfile };
}

export const dailyGoalOf = (profile) => (Number.isInteger(profile?.dailyGoal) && profile.dailyGoal > 0 ? profile.dailyGoal : 20);
