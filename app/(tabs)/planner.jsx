import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify } from "../../utils/notify";
import ScheduleSection from "../../components/dashboard/ScheduleSection";
import { useAuth } from "../../context/AuthContext";
import { useLearningData, dailyGoalOf } from "../../components/learning/useLearningData";
import { computeStreakFrom } from "../../components/dashboard/activityStats";
import { weeklyPlan, weakTopics, daysSinceLastMock, ymdOf } from "../../utils/insights";
import { subjectLabel } from "../../constants/examProfiles";

// ─── GPA Calculator ───────────────────────────────────────
function GPACalculator() {
  const GRADES = [
    { grade: "A+", points: 4.0 }, { grade: "A", points: 4.0 },
    { grade: "A-", points: 3.7 }, { grade: "B+", points: 3.3 },
    { grade: "B", points: 3.0 }, { grade: "B-", points: 2.7 },
    { grade: "C+", points: 2.3 }, { grade: "C", points: 2.0 },
    { grade: "C-", points: 1.7 }, { grade: "D", points: 1.0 },
    { grade: "F", points: 0.0 },
  ];

  const [subjects, setSubjects] = useState([
    { name: "", credits: "3", grade: "A" },
    { name: "", credits: "3", grade: "B+" },
    { name: "", credits: "3", grade: "A-" },
  ]);

  const gpa = (() => {
    let totalPoints = 0, totalCredits = 0;
    subjects.forEach(s => {
      const credits = parseFloat(s.credits) || 0;
      const grade = GRADES.find(g => g.grade === s.grade);
      if (grade && credits > 0) {
        totalPoints += grade.points * credits;
        totalCredits += credits;
      }
    });
    return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";
  })();

  const gpaColor = parseFloat(gpa) >= 3.5 ? Colors.success : parseFloat(gpa) >= 2.5 ? Colors.warning : Colors.error;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🎓 GPA Calculator</Text>
      <View style={styles.gpaDisplay}>
        <Text style={[styles.gpaValue, { color: gpaColor }]}>{gpa}</Text>
        <Text style={styles.gpaLabel}>Current GPA</Text>
        <Text style={[styles.gpaGrade, { color: gpaColor }]}>
          {parseFloat(gpa) >= 3.5 ? "Distinction 🏆" : parseFloat(gpa) >= 3.0 ? "Good 👍" : parseFloat(gpa) >= 2.0 ? "Average 📚" : "Needs Improvement ⚠️"}
        </Text>
      </View>
      {subjects.map((s, i) => (
        <View key={i} style={styles.subjectRow}>
          <TextInput
            style={[styles.subjectInput, { flex: 2 }]}
            placeholder={`Subject ${i + 1}`}
            value={s.name}
            onChangeText={v => { const ns = [...subjects]; ns[i].name = v; setSubjects(ns); }}
            placeholderTextColor={Colors.textMuted}
          />
          <TextInput
            style={[styles.subjectInput, { flex: 0.6 }]}
            placeholder="Cr"
            keyboardType="numeric"
            value={s.credits}
            onChangeText={v => { const ns = [...subjects]; ns[i].credits = v; setSubjects(ns); }}
            placeholderTextColor={Colors.textMuted}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1.5 }}>
            {GRADES.slice(0, 6).map(g => (
              <TouchableOpacity
                key={g.grade}
                style={[styles.gradeChip, s.grade === g.grade && styles.gradeChipActive]}
                onPress={() => { const ns = [...subjects]; ns[i].grade = g.grade; setSubjects(ns); }}
              >
                <Text style={[styles.gradeChipText, s.grade === g.grade && styles.gradeChipTextActive]}>{g.grade}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={() => setSubjects(subjects.filter((_, idx) => idx !== i))}>
            <Ionicons name="close-circle" size={20} color={Colors.error} />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity style={styles.addSubjectBtn} onPress={() => setSubjects([...subjects, { name: "", credits: "3", grade: "A" }])}>
        <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
        <Text style={styles.addSubjectText}>Add Subject</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Pomodoro Timer ───────────────────────────────────────
function PomodoroTimer() {
  const [mode, setMode] = useState("work");
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const intervalRef = useRef(null);

  const MODES = { work: 25 * 60, short: 5 * 60, long: 15 * 60 };
  const LABELS = { work: "Focus Time", short: "Short Break", long: "Long Break" };
  const COLORS_MAP = { work: Colors.error, short: Colors.success, long: Colors.primary };

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            if (mode === "work") setSessions(s => s + 1);
            notify("Time's Up!", mode === "work" ? "Great work! Take a break." : "Break over! Time to focus.");
            return MODES[mode];
          }
          return t - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, mode]);

  function switchMode(m) {
    setMode(m);
    setTimeLeft(MODES[m]);
    setRunning(false);
    clearInterval(intervalRef.current);
  }

  const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
  const secs = (timeLeft % 60).toString().padStart(2, "0");
  const progress = 1 - timeLeft / MODES[mode];
  const color = COLORS_MAP[mode];

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🍅 Pomodoro Timer</Text>
      <View style={styles.modeRow}>
        {Object.keys(MODES).map(m => (
          <TouchableOpacity key={m} style={[styles.modeBtn, mode === m && { backgroundColor: COLORS_MAP[m] }]} onPress={() => switchMode(m)}>
            <Text style={[styles.modeBtnText, mode === m && { color: "#FFFFFF" }]}>{LABELS[m]}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={[styles.timerCircle, { borderColor: color }]}>
        <Text style={[styles.timerText, { color }]}>{mins}:{secs}</Text>
        <Text style={styles.timerLabel}>{LABELS[mode]}</Text>
        <View style={[styles.timerProgress, { width: `${progress * 100}%`, backgroundColor: color }]} />
      </View>
      <View style={styles.timerControls}>
        <TouchableOpacity style={[styles.timerBtn, { backgroundColor: color }]} onPress={() => setRunning(!running)}>
          <Ionicons name={running ? "pause" : "play"} size={24} color="#FFFFFF" />
          <Text style={styles.timerBtnText}>{running ? "Pause" : "Start"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.timerResetBtn} onPress={() => { setRunning(false); setTimeLeft(MODES[mode]); }}>
          <Ionicons name="refresh-outline" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.sessionsText}>🍅 Sessions completed today: {sessions}</Text>
    </View>
  );
}

// ─── Saved per student on this device ─────────────────────
function usePersisted(key, initial) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    setReady(false);
    AsyncStorage.getItem(key)
      .then((raw) => { if (live) setValue(raw ? JSON.parse(raw) : initial); })
      .catch(() => {})
      .finally(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [key]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  }, [key, value, ready]);
  return [value, setValue];
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + "T00:00:00").getTime());

// ─── Exam Countdown ───────────────────────────────────────
// examPlan on the student's profile ({name, date}) is the exam the study plan works towards.
function ExamCountdown({ storeKey, examPlan, onPlan }) {
  const [exams, setExams] = usePersisted(storeKey("exams"), []);
  const [showAdd, setShowAdd] = useState(false);
  const [newExam, setNewExam] = useState({ name: "", date: "" });
  const [formError, setFormError] = useState("");

  function getDaysLeft(dateStr) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.round((new Date(dateStr + "T00:00:00") - today) / (1000 * 60 * 60 * 24));
  }

  function add() {
    if (!newExam.name.trim()) return setFormError("Enter the exam name.");
    if (!isDate(newExam.date)) return setFormError("Enter the date as YYYY-MM-DD, for example 2027-08-15.");
    const exam = { id: Date.now(), name: newExam.name.trim(), date: newExam.date };
    setExams((p) => [...p, exam]);
    if (!examPlan) onPlan({ name: exam.name, date: exam.date });
    setNewExam({ name: "", date: "" });
    setFormError("");
    setShowAdd(false);
  }

  const sorted = [...exams].sort((a, b) => new Date(a.date) - new Date(b.date));
  return (
    <View style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <Text style={styles.cardTitle}>📅 Exam dates</Text>
        <TouchableOpacity onPress={() => setShowAdd(!showAdd)} accessibilityLabel="Add exam date">
          <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.noteText}>Add your exams with the dates from the official announcement. The one marked "Plan" is used for your study plan.</Text>
      {showAdd && (
        <View style={styles.addExamForm}>
          <TextInput style={styles.addExamInput} placeholder="Exam name, e.g. NUST NET" value={newExam.name} onChangeText={v => setNewExam(p => ({ ...p, name: v }))} placeholderTextColor={Colors.textMuted} />
          <TextInput style={styles.addExamInput} placeholder="Date (YYYY-MM-DD)" value={newExam.date} onChangeText={v => setNewExam(p => ({ ...p, date: v.trim() }))} placeholderTextColor={Colors.textMuted} />
          {!!formError && <Text style={styles.errorText}>{formError}</Text>}
          <TouchableOpacity style={styles.addExamBtn} onPress={add}>
            <Text style={styles.addExamBtnText}>Add Exam</Text>
          </TouchableOpacity>
        </View>
      )}
      {sorted.length === 0 && !showAdd && <Text style={styles.noClassText}>No exam dates yet. Tap + to add one.</Text>}
      {sorted.map(exam => {
        const days = getDaysLeft(exam.date);
        const color = days < 7 ? Colors.error : days < 30 ? Colors.warning : Colors.success;
        const planned = examPlan && examPlan.name === exam.name && examPlan.date === exam.date;
        return (
          <View key={exam.id} style={[styles.examItem, { borderLeftColor: color }]}>
            <View style={styles.examInfo}>
              <Text style={styles.examName}>{exam.name}</Text>
              <Text style={styles.examDate}>{exam.date}</Text>
              <TouchableOpacity onPress={() => onPlan(planned ? null : { name: exam.name, date: exam.date })} accessibilityRole="button">
                <Text style={[styles.planToggle, planned && { color: Colors.success }]}>{planned ? "✓ Plan is built around this" : "Plan around this exam"}</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.daysBox, { backgroundColor: color + "20" }]}>
              <Text style={[styles.daysNum, { color }]}>{days > 0 ? days : days === 0 ? "Today" : 0}</Text>
              <Text style={[styles.daysLabel, { color }]}>{days > 0 ? "days" : days === 0 ? "" : "past"}</Text>
            </View>
            <TouchableOpacity onPress={() => { setExams(exams.filter(e => e.id !== exam.id)); if (planned) onPlan(null); }} accessibilityLabel={`Remove ${exam.name}`}>
              <Ionicons name="close-circle-outline" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

// ─── Task Tracker ─────────────────────────────────────────
function TaskTracker({ storeKey }) {
  const [tasks, setTasks] = usePersisted(storeKey("tasks"), []);
  const [newTask, setNewTask] = useState("");
  const [priority, setPriority] = useState("medium");

  const PRIORITY_COLORS = { high: Colors.error, medium: Colors.warning, low: Colors.success };
  const done = tasks.filter(t => t.done).length;
  const progress = tasks.length > 0 ? (done / tasks.length) * 100 : 0;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>✅ Task Tracker</Text>
      <View style={styles.progressBox}>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>Progress</Text>
          <Text style={styles.progressCount}>{done}/{tasks.length}</Text>
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressPct}>{Math.round(progress)}% completed</Text>
      </View>
      <View style={styles.addTaskRow}>
        <TextInput
          style={styles.addTaskInput}
          placeholder="Add new task..."
          value={newTask}
          onChangeText={setNewTask}
          placeholderTextColor={Colors.textMuted}
        />
        <View style={styles.priorityRow}>
          {["high", "medium", "low"].map(p => (
            <TouchableOpacity key={p} accessibilityLabel={`${p} priority`} style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[p], opacity: priority === p ? 1 : 0.3 }]} onPress={() => setPriority(p)} />
          ))}
        </View>
        <TouchableOpacity style={styles.addTaskBtn} accessibilityLabel="Add task" onPress={() => {
          if (!newTask.trim()) return;
          setTasks(p => [...p, { id: Date.now(), title: newTask.trim(), done: false, priority }]);
          setNewTask("");
        }}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      {tasks.length === 0 && <Text style={styles.noClassText}>No tasks yet. Add what you want to get done.</Text>}
      {tasks.map(task => (
        <TouchableOpacity
          key={task.id}
          style={[styles.taskItem, task.done && styles.taskDone]}
          onPress={() => setTasks(tasks.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
        >
          <View style={[styles.taskCheck, task.done && styles.taskCheckDone]}>
            {task.done && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
          </View>
          <Text style={[styles.taskTitle, task.done && styles.taskTitleDone]}>{task.title}</Text>
          <View style={[styles.taskPriorityDot, { backgroundColor: PRIORITY_COLORS[task.priority] }]} />
          <TouchableOpacity onPress={() => setTasks(tasks.filter(t => t.id !== task.id))} accessibilityLabel="Remove task">
            <Ionicons name="close-circle-outline" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Study Streak ─────────────────────────────────────────
// Real streak: a day counts when the server recorded questions, a test, a
// notebook review or an opened resource (users/{uid}.activity).
function StudyStreak({ activity }) {
  const streak = computeStreakFrom(activity, []);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const a = (activity || {})[ymdOf(d)] || {};
    const active = (Number(a.questions) || 0) > 0 || (Number(a.tests) || 0) > 0 || (Number(a.reviews) || 0) > 0 || (Number(a.opens) || 0) > 0;
    days.push({ key: ymdOf(d), label: d.toLocaleDateString(undefined, { weekday: "short" }), active, today: i === 0 });
  }
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🔥 Study Streak</Text>
      <View style={styles.streakDisplay}>
        <Text style={styles.streakNum}>{streak}</Text>
        <Text style={styles.streakLabel}>{streak === 1 ? "day" : "days"} in a row</Text>
      </View>
      <View style={styles.streakDays}>
        {days.map((d) => (
          <View key={d.key} style={styles.streakDay}>
            <View style={[styles.streakDot, { backgroundColor: d.active ? Colors.gold : Colors.border }]}>
              {d.active && <Ionicons name="checkmark" size={10} color="#FFFFFF" />}
            </View>
            <Text style={[styles.streakDayLabel, d.today && { fontFamily: Fonts.bold }]}>{d.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.noteText}>
        A day counts when you answer questions, finish a test, re-try your notebook or open notes, papers or videos. It is recorded automatically.
      </Text>
    </View>
  );
}

// ─── Timetable ────────────────────────────────────────────
function Timetable({ storeKey }) {
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const [schedule, setSchedule] = usePersisted(storeKey("timetable"), {});
  const [activeDay, setActiveDay] = useState(DAYS[(new Date().getDay() + 6) % 7]);
  const [form, setForm] = useState({ time: "", subject: "", room: "" });
  const list = schedule[activeDay] || [];

  function add() {
    if (!form.time.trim() || !form.subject.trim()) return;
    setSchedule((s) => ({ ...s, [activeDay]: [...(s[activeDay] || []), { id: Date.now(), ...form }] }));
    setForm({ time: "", subject: "", room: "" });
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>📆 Timetable</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        {DAYS.map(d => (
          <TouchableOpacity key={d} style={[styles.dayBtn, activeDay === d && styles.dayBtnActive]} onPress={() => setActiveDay(d)}>
            <Text style={[styles.dayBtnText, activeDay === d && styles.dayBtnTextActive]}>{d}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {list.length === 0 ? (
        <Text style={styles.noClassText}>Nothing on {activeDay}. Add your classes or study blocks below.</Text>
      ) : (
        list.map((cls, i) => (
          <View key={cls.id || i} style={styles.classItem}>
            <View style={styles.classTime}>
              <Text style={styles.classTimeText}>{cls.time}</Text>
            </View>
            <View style={styles.classInfo}>
              <Text style={styles.classSubject}>{cls.subject}</Text>
              {!!cls.room && <Text style={styles.classRoom}>{cls.room}</Text>}
            </View>
            <TouchableOpacity onPress={() => setSchedule((s) => ({ ...s, [activeDay]: list.filter((_, j) => j !== i) }))} accessibilityLabel="Remove">
              <Ionicons name="close-circle-outline" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        ))
      )}
      <View style={styles.addExamForm}>
        <TextInput style={styles.addExamInput} placeholder="Time, e.g. 4:00 PM" value={form.time} onChangeText={v => setForm(p => ({ ...p, time: v }))} placeholderTextColor={Colors.textMuted} />
        <TextInput style={styles.addExamInput} placeholder="Subject or class" value={form.subject} onChangeText={v => setForm(p => ({ ...p, subject: v }))} placeholderTextColor={Colors.textMuted} />
        <TextInput style={styles.addExamInput} placeholder="Room or place (optional)" value={form.room} onChangeText={v => setForm(p => ({ ...p, room: v }))} placeholderTextColor={Colors.textMuted} />
        <TouchableOpacity style={styles.addExamBtn} onPress={add}>
          <Text style={styles.addExamBtnText}>Add to {activeDay}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Study Plan ───────────────────────────────────────────
function StudyPlan({ data, onOpen, onExamDates }) {
  const { profile, topics, unresolved, examResults, loading } = data;
  const plan = useMemo(() => weeklyPlan({
    examDate: profile?.examPlan?.date || null,
    examName: profile?.examPlan?.name || "",
    dailyGoal: dailyGoalOf(profile),
    weak: weakTopics(topics),
    unresolved,
    lastMockDays: daysSinceLastMock(examResults.map((r) => ({ ...r, createdAt: r.submittedAt }))),
    subjectLabel,
  }), [profile, topics, unresolved, examResults]);

  if (loading) return <View style={styles.card}><ActivityIndicator color={Colors.primary} /></View>;
  const ICON = { weak: "flag-outline", mixed: "help-circle-outline", mock: "clipboard-outline", mistakes: "journal-outline", rest: "moon-outline", exam: "trophy-outline" };
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🧭 Your plan for the next 7 days</Text>
      <View style={styles.basisBox}>
        {plan.basis.map((b) => <Text key={b} style={styles.noteText}>• {b}</Text>)}
        {!profile?.examPlan && (
          <TouchableOpacity onPress={onExamDates}><Text style={styles.planToggle}>Add an exam date →</Text></TouchableOpacity>
        )}
      </View>
      {plan.days.map((d, i) => (
        <View key={d.date} style={styles.planDay}>
          <Text style={styles.planDayTitle}>
            {i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(d.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "long" })}
            <Text style={styles.examDate}>  {d.date}</Text>
          </Text>
          {d.items.map((it, j) => (
            <TouchableOpacity key={j} disabled={!it.route} onPress={() => onOpen(it.route)} style={styles.planItem}>
              <Ionicons name={ICON[it.type] || "ellipse-outline"} size={16} color={Colors.primary} />
              <Text style={styles.planItemText}>{it.text}</Text>
              {!!it.route && <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />}
            </TouchableOpacity>
          ))}
        </View>
      ))}
      <Text style={styles.noteText}>The plan updates as you practise: it follows your weakest topics, your notebook and how long ago your last mock was.</Text>
    </View>
  );
}

// ─── Main Planner Screen ──────────────────────────────────
export default function PlannerScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const data = useLearningData(user);
  const TABS = [
    { id: "plan", label: "Plan", icon: "compass-outline" },
    { id: "tasks", label: "Tasks", icon: "checkbox-outline" },
    { id: "timer", label: "Timer", icon: "timer-outline" },
    { id: "exams", label: "Exam dates", icon: "calendar-outline" },
    { id: "gpa", label: "GPA", icon: "school-outline" },
    { id: "streak", label: "Streak", icon: "flame-outline" },
    { id: "timetable", label: "Schedule", icon: "time-outline" },
  ];

  const { tab } = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState(TABS.some((t) => t.id === tab) ? tab : "plan");
  const storeKey = useCallback((name) => `fwf:planner:${user?.uid || "guest"}:${name}`, [user]);

  async function setPlan(examPlan) {
    if (!user) return;
    try {
      await data.saveProfile({ examPlan: examPlan || null });
    } catch (e) {
      notify("Error", "Could not save your exam. Check your connection.");
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Student Planner 📚</Text>
        <Text style={styles.headerSubtitle}>A study plan built from your own progress, plus your tasks and dates</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.plannerTab, activeTab === tab.id && styles.plannerTabActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons name={tab.icon} size={16} color={activeTab === tab.id ? Colors.white : Colors.textSecondary} />
            <Text style={[styles.plannerTabText, activeTab === tab.id && styles.plannerTabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 820, alignSelf: "center" }}>
        {!user && activeTab !== "timer" && activeTab !== "gpa" ? (
          <Text style={styles.noClassText}>Sign in to use your planner.</Text>
        ) : (
          <>
            {activeTab === "plan" && <StudyPlan data={data} onOpen={(r) => router.push(r)} onExamDates={() => setActiveTab("exams")} />}
            {activeTab === "tasks" && <TaskTracker storeKey={storeKey} />}
            {activeTab === "exams" && <ExamCountdown storeKey={storeKey} examPlan={data.profile?.examPlan || null} onPlan={setPlan} />}
            {activeTab === "streak" && <StudyStreak activity={data.profile?.activity} />}
            {activeTab === "timetable" && (
              <>
                <ScheduleSection items={data.profile?.schedule} loading={data.loading} onSave={(next) => data.saveProfile({ schedule: next }).catch(() => notify("Not saved", "Check your internet and try again."))} />
                <View style={{ height: 20 }} />
                <Timetable storeKey={storeKey} />
              </>
            )}
          </>
        )}
        {activeTab === "timer" && <PomodoroTimer />}
        {activeTab === "gpa" && <GPACalculator />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20 },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.xxl, fontFamily: Fonts.bold },
  headerSubtitle: { color: "rgba(255,255,255,0.8)", fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, marginTop: 4 },
  tabsScroll: { backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, maxHeight: 60 },
  plannerTab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, backgroundColor: Colors.background },
  plannerTabActive: { backgroundColor: Colors.primary },
  plannerTabText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textSecondary },
  plannerTabTextActive: { color: "#FFFFFF" },
  content: { flex: 1 },
  card: { backgroundColor: Colors.white, borderRadius: 20, padding: 18, marginBottom: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 16 },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  gpaDisplay: { alignItems: "center", paddingVertical: 20, backgroundColor: Colors.background, borderRadius: 16, marginBottom: 16 },
  gpaValue: { fontSize: 48, fontFamily: Fonts.bold },
  gpaLabel: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 4 },
  gpaGrade: { fontSize: Fonts.sizes.md, fontFamily: Fonts.semiBold, marginTop: 8 },
  subjectRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  subjectInput: { backgroundColor: Colors.background, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 8, fontSize: Fonts.sizes.sm, color: Colors.textPrimary },
  gradeChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, marginRight: 6 },
  gradeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  gradeChipText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.medium, color: Colors.textSecondary },
  gradeChipTextActive: { color: "#FFFFFF" },
  addSubjectBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, justifyContent: "center" },
  addSubjectText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.primary },
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  modeBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.background, alignItems: "center" },
  modeBtnText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.medium, color: Colors.textSecondary },
  timerCircle: { width: 180, height: 180, borderRadius: 90, borderWidth: 6, alignSelf: "center", alignItems: "center", justifyContent: "center", marginBottom: 20, position: "relative", overflow: "hidden" },
  timerText: { fontSize: 42, fontFamily: Fonts.bold },
  timerLabel: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary },
  timerProgress: { position: "absolute", bottom: 0, left: 0, height: 4 },
  timerControls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 16 },
  timerBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  timerBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
  timerResetBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.background, alignItems: "center", justifyContent: "center" },
  sessionsText: { textAlign: "center", fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary },
  examItem: { flexDirection: "row", alignItems: "center", borderLeftWidth: 4, paddingLeft: 12, paddingVertical: 10, marginBottom: 10, backgroundColor: Colors.background, borderRadius: 10 },
  examInfo: { flex: 1 },
  examName: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  examDate: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 2 },
  daysBox: { alignItems: "center", borderRadius: 10, padding: 8, marginRight: 10 },
  daysNum: { fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold },
  daysLabel: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular },
  noteText: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, fontFamily: Fonts.regular, lineHeight: 18, marginBottom: 10 },
  errorText: { fontSize: Fonts.sizes.xs, color: Colors.error, fontFamily: Fonts.medium, marginBottom: 8 },
  planToggle: { fontSize: Fonts.sizes.xs, color: Colors.primary, fontFamily: Fonts.semiBold, marginTop: 4 },
  basisBox: { backgroundColor: Colors.background, borderRadius: 12, padding: 12, marginBottom: 12 },
  planDay: { borderTopWidth: 1, borderTopColor: Colors.border, paddingVertical: 10 },
  planDayTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 6 },
  planItem: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 5 },
  planItemText: { flex: 1, fontSize: Fonts.sizes.sm, color: Colors.textPrimary, fontFamily: Fonts.regular },
  addExamForm: { backgroundColor: Colors.background, borderRadius: 12, padding: 12, marginBottom: 14 },
  addExamInput: { backgroundColor: Colors.white, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: Fonts.sizes.sm, color: Colors.textPrimary, marginBottom: 8 },
  addExamBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  addExamBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold },
  progressBox: { backgroundColor: Colors.background, borderRadius: 12, padding: 14, marginBottom: 14 },
  progressLabelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  progressCount: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary },
  progressBar: { height: 10, backgroundColor: Colors.white, borderRadius: 5, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: Colors.primary, borderRadius: 5 },
  progressPct: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6 },
  addTaskRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  addTaskInput: { flex: 1, backgroundColor: Colors.background, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, fontSize: Fonts.sizes.sm, color: Colors.textPrimary },
  priorityRow: { flexDirection: "row", gap: 4 },
  priorityDot: { width: 12, height: 12, borderRadius: 6 },
  addTaskBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  taskItem: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.background, borderRadius: 10, padding: 12, marginBottom: 8, gap: 10 },
  taskDone: { opacity: 0.6 },
  taskCheck: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  taskCheckDone: { backgroundColor: Colors.primary },
  taskTitle: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textPrimary },
  taskTitleDone: { textDecorationLine: "line-through", color: Colors.textMuted },
  taskPriorityDot: { width: 8, height: 8, borderRadius: 4 },
  streakDisplay: { alignItems: "center", paddingVertical: 16 },
  streakNum: { fontSize: 56, fontFamily: Fonts.bold, color: Colors.gold },
  streakLabel: { fontSize: Fonts.sizes.md, fontFamily: Fonts.semiBold, color: Colors.textPrimary, marginTop: 4 },
  streakDays: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  streakDay: { alignItems: "center", gap: 4 },
  streakDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  streakDayLabel: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary },
  markStudiedBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.success, borderRadius: 12, paddingVertical: 12 },
  markStudiedText: { color: "#FFFFFF", fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold },
  studiedBadge: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.success + "15", borderRadius: 12, paddingVertical: 12 },
  studiedBadgeText: { color: Colors.success, fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold },
  dayBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.background, marginRight: 8 },
  dayBtnActive: { backgroundColor: Colors.primary },
  dayBtnText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textSecondary },
  dayBtnTextActive: { color: "#FFFFFF" },
  noClassText: { textAlign: "center", color: Colors.textMuted, fontSize: Fonts.sizes.sm, paddingVertical: 20 },
  classItem: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.background, borderRadius: 12, padding: 12, marginBottom: 8 },
  classTime: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginRight: 12 },
  classTimeText: { color: "#FFFFFF", fontSize: Fonts.sizes.xs, fontFamily: Fonts.bold },
  classInfo: { flex: 1 },
  classSubject: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  classRoom: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 2 },
});
