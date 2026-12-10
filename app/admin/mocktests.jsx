import { Redirect } from "expo-router";

// MCQs now live in one bank shared by practice and the Exam Simulator, with the
// answers kept apart from the questions. Edit them in the Question Bank.
export default function LegacyMcqAdminRedirect() {
  return <Redirect href="/admin/exam-questions" />;
}
