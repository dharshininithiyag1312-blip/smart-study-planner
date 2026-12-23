
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  BookOpen,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { getSessionStatus } from "../utils/sessionStatus";

import "../App.css";

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getSessionDateKey = (studyDate) => {
  if (!studyDate) return "";

  // Backend dates are stored as ISO strings. Keep the date portion
  // so the calendar does not shift a session to another day.
  if (typeof studyDate === "string") {
    return studyDate.slice(0, 10);
  }

  return getDateKey(new Date(studyDate));
};

function Calendar() {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(() =>
    getDateKey(new Date())
  );

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/sessions");
        setSessions(response.data.sessions || []);
      } catch (err) {
        console.error("Error fetching calendar sessions:", err);

        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/");
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to load calendar sessions. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [navigate]);

  const sessionsWithStatus = useMemo(
    () =>
      sessions.map((session) => ({
        ...session,
        displayStatus: getSessionStatus(session),
        dateKey: getSessionDateKey(session.studyDate),
      })),
    [sessions]
  );

  const firstDay = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  );

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  const startingDay = firstDay.getDay();

  const calendarDays = [
    ...Array(startingDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  // Add blank cells at the end to complete the final calendar row.
  while (calendarDays.length % 7 !== 0) {
    calendarDays.push(null);
  }

  const getSessionsForDate = (dateKey) =>
    sessionsWithStatus.filter((session) => session.dateKey === dateKey);

  const selectedSessions = getSessionsForDate(selectedDate);

  const changeMonth = (amount) => {
    setCurrentMonth(
      (previousMonth) =>
        new Date(
          previousMonth.getFullYear(),
          previousMonth.getMonth() + amount,
          1
        )
    );
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(getDateKey(today));
  };

  const formatSelectedDate = () => {
    const [year, month, day] = selectedDate.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatMonth = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <div className="calendar-loading">
        <RefreshCw size={24} className="loading-icon" />
        <p>Loading your calendar...</p>
      </div>
    );
  }

  return (
    <div className="calendar-page">
      <div className="calendar-page-heading">
        <div>
          <h1>Study Calendar</h1>
          <p>View and manage your scheduled study sessions.</p>
        </div>

        <button
          className="calendar-add-btn"
          onClick={() => navigate("/sessions")}
        >
          <BookOpen size={18} />
          Manage Sessions
        </button>
      </div>

      {error && (
        <div className="calendar-error">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      )}

      {!error && (
        <>
          <div className="calendar-card">
            <div className="calendar-toolbar">
              <div>
                <h2>{formatMonth}</h2>
                <p>Choose a date to view your study sessions.</p>
              </div>

              <div className="calendar-navigation">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={20} />
                </button>

                <button
                  type="button"
                  className="calendar-today-btn"
                  onClick={goToToday}
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="calendar-legend">
              <span><i className="legend-dot pending-dot" /> Pending</span>
              <span><i className="legend-dot overdue-dot" /> Overdue</span>
              <span><i className="legend-dot completed-dot" /> Completed</span>
            </div>

            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarDays.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      className="calendar-day empty-day"
                      key={`empty-${index}`}
                    />
                  );
                }

                const dateKey = getDateKey(
                  new Date(
                    currentMonth.getFullYear(),
                    currentMonth.getMonth(),
                    day
                  )
                );

                const daySessions = getSessionsForDate(dateKey);
                const isSelected = selectedDate === dateKey;
                const isToday = dateKey === getDateKey(new Date());

                return (
                  <button
                    type="button"
                    className={`calendar-day ${
                      isSelected ? "selected-day" : ""
                    } ${isToday ? "today-day" : ""}`}
                    key={dateKey}
                    onClick={() => setSelectedDate(dateKey)}
                    aria-label={`${dateKey}, ${daySessions.length} study sessions`}
                  >
                    <span className="calendar-date-number">{day}</span>

                    <div className="calendar-day-events">
                      {daySessions.slice(0, 3).map((session) => (
                        <span
                          key={session._id}
                          className={`calendar-event ${session.displayStatus.toLowerCase()}`}
                          title={`${session.subject} - ${session.displayStatus}`}
                        >
                          {session.subject}
                        </span>
                      ))}

                      {daySessions.length > 3 && (
                        <span className="calendar-more">
                          +{daySessions.length - 3} more
                        </span>
                      )}
                    </div>

                    {daySessions.length > 0 && (
                      <span className="calendar-mobile-indicator">
                        {daySessions.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="calendar-selected-card">
            <div className="calendar-selected-heading">
              <div>
                <h2>
                  <CalendarDays size={20} />
                  {formatSelectedDate()}
                </h2>
                <p>
                  {selectedSessions.length} study session
                  {selectedSessions.length === 1 ? "" : "s"} scheduled
                </p>
              </div>
            </div>

            {selectedSessions.length === 0 ? (
              <div className="calendar-empty">
                <CalendarDays size={34} />
                <h3>No study sessions</h3>
                <p>You have no sessions scheduled for this date.</p>
                <button onClick={() => navigate("/sessions")}>
                  Add a Study Session
                </button>
              </div>
            ) : (
              <div className="calendar-session-list">
                {selectedSessions.map((session) => (
                  <div className="calendar-session-item" key={session._id}>
                    <div className="calendar-session-icon">
                      <BookOpen size={20} />
                    </div>

                    <div className="calendar-session-details">
                      <h3>{session.subject}</h3>
                      <p>{session.topic}</p>

                      <span className="calendar-session-duration">
                        <Clock size={14} />
                        {session.duration} minutes
                      </span>
                    </div>

                    <span
                      className={`status-badge ${session.displayStatus.toLowerCase()}`}
                    >
                      {session.displayStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Calendar;
