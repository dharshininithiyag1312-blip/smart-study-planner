
import { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  CalendarDays,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import api from "../services/api";

// Convert a date into YYYY-MM-DD format.
const getDateKey = (date) => {
  if (!date) return "";

  if (typeof date === "string") {
    return date.slice(0, 10);
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return [
    parsedDate.getFullYear(),
    String(parsedDate.getMonth() + 1).padStart(2, "0"),
    String(parsedDate.getDate()).padStart(2, "0"),
  ].join("-");
};

// Get today's local date key.
const getTodayKey = () => {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

// Format a date key without UTC date shifting.
const formatDate = (dateKey) => {
  if (!dateKey) return "Date unavailable";

  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Convert 24-hour time into a readable time.
const formatTime = (time) => {
  if (!time) return "Time not set";

  const [hours, minutes] = time.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return time;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Determine the display-only session status.
const getDisplayStatus = (session) => {
  if (session.status === "Completed") {
    return "Completed";
  }

  const todayKey = getTodayKey();
  const sessionDateKey = getDateKey(session.studyDate);

  if (sessionDateKey && sessionDateKey < todayKey) {
    return "Overdue";
  }

  return "Pending";
};

function StudyReminder() {
  const [permission, setPermission] = useState(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }

    return Notification.permission;
  });

  const [sessions, setSessions] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Request browser notification permission.
  const enableReminders = async () => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }

    try {
      const result = await Notification.requestPermission();

      setPermission(result);

      if (result === "granted") {
        setMessage("Browser notifications have been enabled.");
      } else if (result === "denied") {
        setMessage(
          "Notifications are blocked. Allow them in your browser site settings."
        );
      } else {
        setMessage("Notification permission was not granted.");
      }
    } catch (error) {
      console.error("Notification permission error:", error);
      setMessage("Unable to enable notifications. Please try again.");
    }
  };

  // Fetch sessions and check whether a reminder is due.
  useEffect(() => {
    let active = true;

    const checkReminders = async () => {
      try {
        const response = await api.get("/sessions");

        if (!active) return;

        const fetchedSessions = response.data.sessions || [];

        setSessions(fetchedSessions);
        setFetchError("");
        setLoading(false);

        if (
          !("Notification" in window) ||
          Notification.permission !== "granted"
        ) {
          return;
        }

        const now = new Date();

        const todayKey = getTodayKey();

        const currentTime = [
          String(now.getHours()).padStart(2, "0"),
          String(now.getMinutes()).padStart(2, "0"),
        ].join(":");

        fetchedSessions.forEach((session) => {
          if (session.status === "Completed") return;
          if (!session.studyDate || !session.reminderTime) return;

          const sessionDateKey = getDateKey(session.studyDate);

          // Reminders are sent only on the scheduled study date.
          if (sessionDateKey !== todayKey) return;

          // Wait until the selected reminder time.
          if (currentTime < session.reminderTime) return;

          const reminderKey = [
            "studyReminder",
            session._id,
            sessionDateKey,
            session.reminderTime,
          ].join("_");

          // Prevent repeated notifications.
          if (localStorage.getItem(reminderKey)) return;

          const notification = new Notification(
            "Time to Study!",
            {
              body: `${session.subject}: ${session.topic} (${session.duration} minutes)`,
              icon: "/favicon.ico",
              tag: reminderKey,
            }
          );

          notification.onclick = () => {
            window.focus();
            notification.close();
          };

          localStorage.setItem(reminderKey, "shown");
        });
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.assign("/");
          return;
        }

        console.error("Unable to fetch study reminders:", error);
        setFetchError("Unable to load your study schedule.");
        setLoading(false);
      }
    };

    checkReminders();

    // Check for due reminders every 30 seconds.
    const intervalId = window.setInterval(checkReminders, 30000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  // Calculate session counts for the reminder panel.
  const todayKey = getTodayKey();

  const todaySessions = sessions.filter(
    (session) => getDateKey(session.studyDate) === todayKey
  );

  const pendingCount = sessions.filter(
    (session) => getDisplayStatus(session) === "Pending"
  ).length;

  const overdueCount = sessions.filter(
    (session) => getDisplayStatus(session) === "Overdue"
  ).length;

  // Show the five nearest sessions, including completed ones.
  const displayedSessions = [...sessions]
    .filter((session) => session.studyDate)
    .sort((a, b) => {
      const dateA = `${getDateKey(a.studyDate)} ${a.reminderTime || "23:59"}`;
      const dateB = `${getDateKey(b.studyDate)} ${b.reminderTime || "23:59"}`;

      return dateA.localeCompare(dateB);
    })
    .slice(0, 5);

  const notificationEnabled = permission === "granted";

  return (
    <section className="study-reminder-card">

      {/* Header */}
      <div className="study-reminder-header">
        <div className="study-reminder-title-group">
          <div className="study-reminder-main-icon">
            <BellRing size={23} />
          </div>

          <div>
            <h2>Study Reminder Center</h2>
            <p>Stay organized and never miss a study session.</p>
          </div>
        </div>

        <div
          className={`reminder-status-pill ${
            notificationEnabled
              ? "reminder-status-active"
              : permission === "denied"
                ? "reminder-status-blocked"
                : "reminder-status-inactive"
          }`}
        >
          <span className="reminder-status-dot" />
          {notificationEnabled
            ? "Notifications On"
            : permission === "denied"
              ? "Notifications Blocked"
              : permission === "unsupported"
                ? "Not Supported"
                : "Notifications Off"}
        </div>
      </div>

      {/* Notification settings */}
      <div className="reminder-settings-panel">
        <div className="reminder-settings-info">
          <div className="reminder-settings-icon">
            {notificationEnabled ? (
              <ShieldCheck size={21} />
            ) : (
              <Bell size={21} />
            )}
          </div>

          <div>
            <h3>Browser Notifications</h3>
            <p>
              Receive an alert when your scheduled study time arrives.
            </p>
          </div>
        </div>

        {notificationEnabled ? (
          <div className="reminder-enabled-label">
            <CheckCircle2 size={17} />
            <span>Enabled</span>
          </div>
        ) : permission === "unsupported" ? (
          <span className="reminder-unavailable-label">
            Unavailable
          </span>
        ) : permission === "denied" ? (
          <span className="reminder-unavailable-label">
            Blocked
          </span>
        ) : (
          <button
            type="button"
            className="reminder-enable-button"
            onClick={enableReminders}
          >
            <Bell size={17} />
            Enable Notifications
          </button>
        )}
      </div>

      {/* Permission messages */}
      {permission === "denied" && (
        <div className="reminder-message-box reminder-warning">
          <AlertCircle size={18} />
          <p>
            Notifications are blocked for this website. Open your
            browser's site settings and allow notifications.
          </p>
        </div>
      )}

      {permission === "unsupported" && (
        <div className="reminder-message-box reminder-warning">
          <AlertCircle size={18} />
          <p>
            Your browser does not support notifications. You can
            still view your study schedule here.
          </p>
        </div>
      )}

      {message && (
        <div className="reminder-message-box reminder-success">
          <CheckCircle2 size={18} />
          <p>{message}</p>
        </div>
      )}

      {/* Schedule summary */}
      <div className="reminder-summary">
        <div className="reminder-summary-item">
          <span className="reminder-summary-icon today-icon">
            <CalendarDays size={19} />
          </span>

          <div>
            <strong>{todaySessions.length}</strong>
            <span>Today's Sessions</span>
          </div>
        </div>

        <div className="reminder-summary-item">
          <span className="reminder-summary-icon pending-icon">
            <Clock3 size={19} />
          </span>

          <div>
            <strong>{pendingCount}</strong>
            <span>Pending</span>
          </div>
        </div>

        <div className="reminder-summary-item">
          <span className="reminder-summary-icon overdue-icon">
            <AlertCircle size={19} />
          </span>

          <div>
            <strong>{overdueCount}</strong>
            <span>Overdue</span>
          </div>
        </div>
      </div>

      {/* Study schedule */}
      <div className="reminder-schedule-section">
        <div className="reminder-schedule-heading">
          <div>
            <h3>Your Study Schedule</h3>
            <p>Your next scheduled study sessions.</p>
          </div>

          <span className="reminder-schedule-count">
            {sessions.length} Total
          </span>
        </div>

        {loading ? (
          <div className="reminder-empty-state">
            <p>Loading your study schedule...</p>
          </div>
        ) : fetchError ? (
          <div className="reminder-empty-state reminder-error-state">
            <XCircle size={25} />
            <p>{fetchError}</p>
          </div>
        ) : displayedSessions.length === 0 ? (
          <div className="reminder-empty-state">
            <div className="reminder-empty-icon">
              <CalendarDays size={27} />
            </div>

            <h4>No study sessions scheduled</h4>

            <p>
              Add a study session to see your reminders and schedule here.
            </p>
          </div>
        ) : (
          <div className="reminder-session-list">
            {displayedSessions.map((session) => {
              const status = getDisplayStatus(session);

              return (
                <div
                  className="reminder-session-item"
                  key={session._id}
                >
                  <div className="reminder-session-icon">
                    <BookIcon status={status} />
                  </div>

                  <div className="reminder-session-details">
                    <h4>{session.subject}</h4>

                    <p>{session.topic}</p>

                    <div className="reminder-session-meta">
                      <span>
                        <CalendarDays size={14} />
                        {formatDate(getDateKey(session.studyDate))}
                      </span>

                      <span>
                        <Clock3 size={14} />
                        {formatTime(session.reminderTime)}
                      </span>

                      <span>
                        {session.duration} min
                      </span>
                    </div>
                  </div>

                  <span
                    className={`reminder-session-status ${
                      status === "Completed"
                        ? "session-completed"
                        : status === "Overdue"
                          ? "session-overdue"
                          : "session-pending"
                    }`}
                  >
                    {status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="reminder-footer">
        <Bell size={15} />
        <span>
          Reminders are checked every 30 seconds while the app is open.
        </span>
      </div>

    </section>
  );
}

// Small status-aware icon for each session.
function BookIcon({ status }) {
  if (status === "Completed") {
    return <CheckCircle2 size={20} />;
  }

  if (status === "Overdue") {
    return <AlertCircle size={20} />;
  }

  return <CalendarDays size={20} />;
}

export default StudyReminder;
