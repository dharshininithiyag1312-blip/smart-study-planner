
export const getSessionStatus = (session) => {
  // A completed session always remains Completed
  if (session.status === "Completed") {
    return "Completed";
  }

  if (!session.studyDate) {
    return "Pending";
  }

  const studyDate = new Date(session.studyDate);

  if (Number.isNaN(studyDate.getTime())) {
    return "Pending";
  }

  // Get the study date in YYYY-MM-DD format
  const studyDateKey = studyDate.toISOString().slice(0, 10);

  // Get today's local date
  const today = new Date();

  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // Past date and not completed = Overdue
  if (studyDateKey < todayKey) {
    return "Overdue";
  }

  return "Pending";
};
