
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BookOpen,
  CalendarDays,
  Clock,
  CheckCircle,
  ClipboardList,
  ArrowRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import StudyReminder from "../components/StudyReminder";
import WeeklyProgressChart from "../components/WeeklyProgressChart";

import api from "../services/api";
import { getSessionStatus } from "../utils/sessionStatus";

function Dashboard() {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch study sessions from backend
  useEffect(() => {
    let isMounted = true;

    const fetchSessions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/sessions");

        if (!isMounted) return;

        setSessions(response.data.sessions || []);
      } catch (err) {
        if (!isMounted) return;

        console.error("Error fetching study sessions:", err);

        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/");
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to load study sessions. Please try again."
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSessions();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  // Calculate session status
  const sessionsWithStatus = sessions.map((session) => ({
    ...session,
    displayStatus: getSessionStatus(session),
  }));

  // Dashboard statistics
  const totalSessions = sessionsWithStatus.length;

  const completedSessions = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Completed"
  ).length;

  const pendingSessions = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Pending"
  ).length;

  const overdueSessions = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Overdue"
  ).length;

  const totalStudyHours = (
    sessionsWithStatus.reduce(
      (total, session) => total + Number(session.duration || 0),
      0
    ) / 60
  ).toFixed(1);

  // Recent study sessions
  const recentSessions = [...sessionsWithStatus]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.studyDate) -
        new Date(a.createdAt || a.studyDate)
    )
    .slice(0, 5);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Date not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="dashboard">

      {/* STUDY REMINDER - DASHBOARD ONLY */}
      <StudyReminder />

      {/* DASHBOARD WELCOME */}
      <div className="dashboard-welcome">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome back! Plan your learning and achieve your goals.
          </p>
        </div>

        <button
          className="add-session-btn"
          onClick={() => navigate("/sessions")}
        >
          <BookOpen size={18} />
          Manage Study Sessions
        </button>
      </div>

      {/* DASHBOARD CONTENT */}
      {loading ? (
        <div className="dashboard-loading">
          <RefreshCw size={25} className="loading-icon" />
          <p>Loading your dashboard...</p>
        </div>
      ) : error ? (
        <div className="dashboard-error">
          <AlertCircle size={20} />
          <p>{error}</p>

          <button onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* DASHBOARD STATISTICS */}
          <div className="dashboard-stats">

            <div className="stat-card">
              <div className="stat-icon total-icon">
                <ClipboardList size={25} />
              </div>

              <div>
                <p>Total Sessions</p>
                <h2>{totalSessions}</h2>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon completed-icon">
                <CheckCircle size={25} />
              </div>

              <div>
                <p>Completed Sessions</p>
                <h2>{completedSessions}</h2>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon pending-icon">
                <Clock size={25} />
              </div>

              <div>
                <p>Pending Sessions</p>
                <h2>{pendingSessions}</h2>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon overdue-icon">
                <AlertCircle size={25} />
              </div>

              <div>
                <p>Overdue Sessions</p>
                <h2>{overdueSessions}</h2>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon total-icon">
                <Clock size={25} />
              </div>

              <div>
                <p>Total Study Hours</p>
                <h2>{totalStudyHours}</h2>
              </div>
            </div>

          </div>

          {/* WEEKLY PROGRESS CHART */}
          <WeeklyProgressChart sessions={sessions} />

          {/* RECENT STUDY SESSIONS */}
          <section className="recent-sessions">

            <div className="section-heading">
              <div>
                <h2>Recent Study Sessions</h2>
                <p>
                  Check your recently planned study activities.
                </p>
              </div>

              <button
                className="view-all-btn"
                onClick={() => navigate("/sessions")}
              >
                View All
                <ArrowRight size={17} />
              </button>
            </div>

            {recentSessions.length === 0 ? (
              <div className="dashboard-empty">
                <BookOpen size={42} />

                <h3>No Study Sessions Yet</h3>

                <p>
                  Start planning your learning by adding your first
                  study session.
                </p>

                <button
                  onClick={() => navigate("/sessions")}
                  className="add-session-btn"
                >
                  Add Your First Session
                </button>
              </div>
            ) : (
              <div className="recent-session-list">

                {recentSessions.map((session) => (
                  <div
                    className="recent-session-card"
                    key={session._id}
                  >

                    <div className="recent-session-icon">
                      <BookOpen size={22} />
                    </div>

                    <div className="recent-session-details">
                      <h3>{session.subject}</h3>
                      <p>{session.topic}</p>

                      <div className="session-meta">
                        <span>
                          <CalendarDays size={15} />
                          {formatDate(session.studyDate)}
                        </span>

                        <span>
                          <Clock size={15} />
                          {session.duration} minutes
                        </span>
                      </div>
                    </div>

                    <span
                      className={`session-status ${
                        session.displayStatus === "Completed"
                          ? "status-completed"
                          : session.displayStatus === "Overdue"
                            ? "status-overdue"
                            : "status-pending"
                      }`}
                    >
                      {session.displayStatus}
                    </span>

                  </div>
                ))}

              </div>
            )}

          </section>
        </>
      )}

    </div>
  );
}

export default Dashboard;
