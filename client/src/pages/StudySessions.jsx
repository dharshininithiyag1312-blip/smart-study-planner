
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Plus,
  BookOpen,
  CalendarDays,
  Clock,
  Pencil,
  Trash2,
  CheckCircle,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import { getSessionStatus } from "../utils/sessionStatus";

const initialForm = {
  subject: "",
  topic: "",
  studyDate: "",
  duration: "",
  reminderTime: "",
};

// Convert a date from the database into YYYY-MM-DD for the date input.
const formatDateForInput = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return parsedDate.toISOString().slice(0, 10);
};

// Display dates in a readable format.
const formatDisplayDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const StudySessions = () => {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [formData, setFormData] = useState(initialForm);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Check whether the user is logged in.
  const handleUnauthorized = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/");
      return true;
    }

    return false;
  };

  // Fetch all study sessions from MongoDB.
  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/sessions");

      setSessions(response.data.sessions || []);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to load study sessions. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Handle form input changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Reset the form.
  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  // Add or update a study session.
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !formData.subject.trim() ||
      !formData.topic.trim() ||
      !formData.studyDate ||
      !formData.duration ||
      !formData.reminderTime
    ) {
      setError("Please fill in all the fields.");
      return;
    }

    const duration = Number(formData.duration);

    if (!Number.isFinite(duration) || duration <= 0) {
      setError("Study duration must be greater than zero.");
      return;
    }

    // Use UTC midnight so the calendar date is stored consistently.
    const sessionData = {
      subject: formData.subject.trim(),
      topic: formData.topic.trim(),
      studyDate: `${formData.studyDate}T00:00:00.000Z`,
      duration,
      reminderTime: formData.reminderTime,
    };

    try {
      setSaving(true);

      if (editingId) {
        await api.put(`/sessions/${editingId}`, sessionData);

        setSuccess("Study session updated successfully!");
      } else {
        await api.post("/sessions", sessionData);

        setSuccess("Study session added successfully!");
      }

      resetForm();
      await fetchSessions();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to save the study session. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // Load an existing session into the form for editing.
  const handleEdit = (session) => {
    setEditingId(session._id);

    setFormData({
      subject: session.subject || "",
      topic: session.topic || "",
      studyDate: formatDateForInput(session.studyDate),
      duration: session.duration?.toString() || "",
      reminderTime: session.reminderTime || "",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Cancel editing.
  const handleCancelEdit = () => {
    resetForm();
    setError("");
    setSuccess("");
  };

  // Delete a study session.
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this study session?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/sessions/${id}`);

      setSessions((previous) =>
        previous.filter((session) => session._id !== id)
      );

      if (editingId === id) {
        resetForm();
      }

      setSuccess("Study session deleted successfully!");
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to delete the study session."
        );
      }
    }
  };

  // Change status manually.
  // The backend receives only Pending or Completed.
  const handleStatusChange = async (session) => {
    const newStatus =
      session.status === "Completed" ? "Pending" : "Completed";

    try {
      setError("");
      setSuccess("");

      await api.patch(`/sessions/${session._id}/status`, {
        status: newStatus,
      });

      setSessions((previous) =>
        previous.map((item) =>
          item._id === session._id
            ? { ...item, status: newStatus }
            : item
        )
      );

      setSuccess(
        newStatus === "Completed"
          ? "Study session marked as Completed!"
          : "Study session changed to Pending!"
      );
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to update the study session status."
        );
      }
    }
  };

  // Calculate display status without changing the database status.
  const sessionsWithStatus = sessions.map((session) => ({
    ...session,
    displayStatus: getSessionStatus(session),
  }));

  const completedCount = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Completed"
  ).length;

  const pendingCount = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Pending"
  ).length;

  const overdueCount = sessionsWithStatus.filter(
    (session) => session.displayStatus === "Overdue"
  ).length;

  return (
    <div className="sessions-page">
      <div className="sessions-container">

        {/* PAGE HEADING */}
        <div className="sessions-title">
          <div>
            <h1>Study Sessions</h1>
            <p>
              Organize your subjects, plan your study time and track
              your progress.
            </p>
          </div>

          <div className="session-count">
            {sessions.length} Sessions
          </div>
        </div>

        {/* STATUS SUMMARY */}
        <div className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-icon total-icon">
              <BookOpen size={23} />
            </div>
            <div>
              <p>Total Sessions</p>
              <h2>{sessions.length}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon completed-icon">
              <CheckCircle size={23} />
            </div>
            <div>
              <p>Completed</p>
              <h2>{completedCount}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon pending-icon">
              <Clock size={23} />
            </div>
            <div>
              <p>Pending</p>
              <h2>{pendingCount}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon overdue-icon">
              <AlertCircle size={23} />
            </div>
            <div>
              <p>Overdue</p>
              <h2>{overdueCount}</h2>
            </div>
          </div>
        </div>

        {/* ERROR AND SUCCESS MESSAGES */}
        {error && (
          <div className="error-message session-alert">
            {error}
          </div>
        )}

        {success && (
          <div className="success-message session-alert">
            {success}
          </div>
        )}

        {/* ADD / EDIT FORM */}
        <div className="session-form-card">

          <div className="form-heading">
            <div className="form-icon">
              {editingId ? <Pencil size={23} /> : <Plus size={23} />}
            </div>

            <div>
              <h2>
                {editingId ? "Update Study Session" : "Add Study Session"}
              </h2>

              <p>
                {editingId
                  ? "Update your study session details."
                  : "Enter the details of your upcoming study session."}
              </p>
            </div>
          </div>

          <form className="session-form" onSubmit={handleSubmit}>

            <div className="form-group">
              <label htmlFor="subject">Subject</label>
              <input
                type="text"
                id="subject"
                name="subject"
                placeholder="Enter subject name"
                value={formData.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="topic">Topic</label>
              <input
                type="text"
                id="topic"
                name="topic"
                placeholder="Enter topic"
                value={formData.topic}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="studyDate">Study Date</label>
              <input
                type="date"
                id="studyDate"
                name="studyDate"
                value={formData.studyDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="duration">Duration (Minutes)</label>
              <input
                type="number"
                id="duration"
                name="duration"
                placeholder="Enter duration"
                min="1"
                value={formData.duration}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reminderTime">Reminder Time</label>
              <input
                type="time"
                id="reminderTime"
                name="reminderTime"
                value={formData.reminderTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-buttons">
              <button
                type="submit"
                className="save-session-button"
                disabled={saving}
              >
                {saving ? (
                  "Saving..."
                ) : editingId ? (
                  <>
                    <CheckCircle size={18} />
                    Update Session
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    Add Session
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-session-button"
                  onClick={handleCancelEdit}
                >
                  <X size={18} />
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* STUDY SESSION LIST */}
        <div className="sessions-list-section">

          <div className="list-heading">
            <div>
              <h2>All Study Sessions</h2>
              <p>View and manage your planned study sessions.</p>
            </div>

            <button
              type="button"
              className="refresh-button"
              onClick={fetchSessions}
              title="Refresh sessions"
            >
              <RefreshCw size={19} />
            </button>
          </div>

          {loading ? (
            <div className="dashboard-loading">
              <RefreshCw className="loading-icon" size={28} />
              <p>Loading study sessions...</p>
            </div>
          ) : sessionsWithStatus.length === 0 ? (
            <div className="empty-sessions">
              <BookOpen size={42} />

              <h3>No Study Sessions Yet</h3>

              <p>
                You have not added any study sessions. Add your first
                session using the form above.
              </p>
            </div>
          ) : (
            <div className="sessions-grid">

              {sessionsWithStatus.map((session) => (
                <div className="study-session-card" key={session._id}>

                  <div className="study-card-top">
                    <div className="subject-icon">
                      <BookOpen size={22} />
                    </div>

                    <span
                      className={`status-badge ${session.displayStatus.toLowerCase()}`}
                    >
                      {session.displayStatus}
                    </span>
                  </div>

                  <h3>{session.subject}</h3>

                  <p className="session-topic">
                    {session.topic}
                  </p>

                  <div className="session-details">

                    <div>
                      <CalendarDays size={17} />
                      <span>
                        {formatDisplayDate(session.studyDate)}
                      </span>
                    </div>

                    <div>
                      <Clock size={17} />
                      <span>
                        {session.duration} minutes
                      </span>
                    </div>

                    <div>
                      <Clock size={17} />
                      <span>
                        Reminder: {session.reminderTime || "Not set"}
                      </span>
                    </div>

                  </div>

                  <div className="session-actions">

                    <button
                      type="button"
                      className="complete-button"
                      onClick={() => handleStatusChange(session)}
                      title={
                        session.status === "Completed"
                          ? "Mark as Pending"
                          : "Mark as Completed"
                      }
                    >
                      {session.status === "Completed" ? (
                        <>
                          <RefreshCw size={16} />
                          Mark Pending
                        </>
                      ) : (
                        <>
                          <CheckCircle size={16} />
                          Complete
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => handleEdit(session)}
                      title="Edit session"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => handleDelete(session._id)}
                      title="Delete session"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>
                </div>
              ))}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudySessions;
