import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Short motivational messages that suit the time of day. They must make sense for
// a first visit too, so none of them says "welcome back". Add a line to any list
// and it joins the rotation. No quotes from real people.
const MESSAGES = {
  early: [
    ["Up before the sun?", "A quiet hour now is worth two later. Pick one topic and begin."],
    ["The day is still yours", "Start with the subject you usually avoid, while your mind is fresh."],
    ["Early start, clear mind", "Twenty focused minutes before breakfast is already a win."],
    ["First light, first step", "You don't need a perfect plan. You need one page."],
    ["Good morning, early bird", "While the house is quiet, solve ten questions."],
    ["A head start is waiting", "Learn one thing now, before the day gets busy."],
  ],
  morning: [
    ["Good morning. Ready to begin?", "Do the hard topic first. The rest of the day feels lighter."],
    ["Today counts", "One chapter, one test, one mistake fixed. That is progress."],
    ["Let's make this morning useful", "Open one topic and stay with it for 25 minutes."],
    ["Your future starts this morning", "Small steps, taken daily, reach far places."],
    ["Fresh day, fresh page", "Yesterday's score doesn't decide today's."],
    ["What will you master today?", "Choose one thing and finish it before noon."],
    ["Begin before you feel ready", "Motivation usually arrives after the first few minutes."],
  ],
  afternoon: [
    ["Good afternoon. Keep going", "Half the day is left, and that is plenty for one good session."],
    ["Beat the afternoon slump", "Try ten quick questions. It wakes the mind better than scrolling."],
    ["Still time to win today", "One focused session can turn an average day around."],
    ["Pause, breathe, continue", "Come back to the question you skipped this morning."],
    ["Progress over perfection", "A wrong answer you understand is worth more than a lucky guess."],
    ["Your goal hasn't moved", "Take one more step towards it this afternoon."],
    ["One topic closer", "Every concept you clear now is one less worry on exam day."],
  ],
  evening: [
    ["Good evening. Let's study", "Go over what you learned today while it is still fresh."],
    ["End the day stronger", "Fix three mistakes tonight and you won't repeat them in the exam."],
    ["The evening is a fresh start", "Whatever today was like, the next 30 minutes are yours."],
    ["Quiet evening, big dreams", "The student you want to become is built in hours like this."],
    ["Show up for yourself tonight", "Nobody has to see the effort. The result will speak."],
    ["One good session before rest", "Take a short test and see how far you have come."],
    ["Keep the promise you made", "Study a little today, even if it is just one page."],
  ],
  night: [
    ["Burning the midnight oil?", "Revise one topic, then sleep. Rest helps you remember it."],
    ["Late night, clear goal", "Keep it light: go over your mistakes and close the book on time."],
    ["Still working? Respect", "One last set of questions, then give your mind some rest."],
    ["Dreams need work and sleep", "Finish one small thing tonight and start fresh tomorrow."],
    ["The city sleeps, you prepare", "Read one page slowly. Quality beats hours."],
    ["Tomorrow begins tonight", "Choose the first topic for the morning, then rest well."],
  ],
};

export function partOfDay(hour) {
  if (hour >= 4 && hour < 7) return "early";
  if (hour >= 7 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

const KEY = "fwf_welcome";

// Goes through a list in order from a random start, so a message comes back
// only after all the others for that time of day have been shown.
export async function nextWelcome(now = new Date()) {
  const slot = partOfDay(now.getHours());
  const list = MESSAGES[slot];
  let seen = {};
  try { seen = JSON.parse(await AsyncStorage.getItem(KEY)) || {}; } catch { /* first visit */ }
  const last = Number.isInteger(seen[slot]) ? seen[slot] : Math.floor(Math.random() * list.length);
  const index = (last + 1) % list.length;
  AsyncStorage.setItem(KEY, JSON.stringify({ ...seen, [slot]: index })).catch(() => {});
  const [title, line] = list[index];
  return { title, line };
}

// A new message each time the screen opens. Null for a moment at first, because
// the page is built in advance and cannot know the visitor's clock.
export function useWelcome() {
  const [message, setMessage] = useState(null);
  useEffect(() => {
    let live = true;
    nextWelcome().then((m) => { if (live) setMessage(m); });
    return () => { live = false; };
  }, []);
  return message;
}
