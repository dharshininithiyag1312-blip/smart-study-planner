
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  UserCircle,
  Mail,
  CalendarDays,
  Save,
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff
} from "lucide-react";

import api from "../services/api";

function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    id: "",
    name: "",
    email: "",
    createdAt: ""
  });

  const [formData, setFormData] = useState({
    name: "",
    email: ""
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/profile");

        const user = response.data.user;

        setProfile(user);

        setFormData({
          name: user.name || "",
          email: user.email || ""
        });
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          navigate("/", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message || "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  // Handle profile fields
  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Handle password fields
  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Show or hide individual passwords
  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field]
    }));
  };

  // Update profile
  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    setProfileMessage("");
    setPasswordMessage("");
    setError("");

    if (!formData.name.trim() || !formData.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.put("/profile", {
        name: formData.name,
        email: formData.email
      });

      const updatedUser = response.data.user;

      setProfile(updatedUser);

      setFormData({
        name: updatedUser.name,
        email: updatedUser.email
      });

      // Update locally stored user information.
      localStorage.setItem(
        "user",
        JSON.stringify({
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email
        })
      );

      // Update Navbar username immediately.
      window.dispatchEvent(new Event("profileUpdated"));

      setProfileMessage(response.data.message);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  // Change password
  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    setPasswordMessage("");
    setProfileMessage("");
    setError("");

    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      setError("Please fill in all password fields.");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError("New password must contain at least 6 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await api.put(
        "/profile/change-password",
        passwordData
      );

      setPasswordMessage(response.data.message);

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setShowPasswords({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false
      });

      // Log out after password change.
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setTimeout(() => {
        navigate("/", { replace: true });
      }, 2000);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message || "Unable to change password."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="profile-page">

      {/* Page heading */}
      <div className="profile-page-heading">
        <div>
          <h1>My Profile</h1>
          <p>
            Manage your personal information and account settings.
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="profile-error" role="alert">
          {error}
        </div>
      )}

      {/* Profile overview */}
      <div className="profile-overview">
        <div className="profile-avatar">
          <UserCircle size={54} />
        </div>

        <div>
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
          <span>Smart Study Planner Student</span>
        </div>
      </div>

      <div className="profile-content-grid">

        {/* Personal information */}
        <section className="profile-card">

          <div className="profile-card-heading">
            <User size={21} />

            <div>
              <h2>Personal Information</h2>
              <p>Update your name and email address.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit}>

            <label htmlFor="profile-name">
              Full Name
            </label>

            <div className="profile-input-wrap">
              <User size={18} />

              <input
                id="profile-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleProfileChange}
                placeholder="Enter your name"
                required
              />
            </div>

            <label htmlFor="profile-email">
              Email Address
            </label>

            <div className="profile-input-wrap">
              <Mail size={18} />

              <input
                id="profile-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleProfileChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={saving}
            >
              <Save size={17} />

              {saving ? "Saving..." : "Save Changes"}
            </button>

            {profileMessage && (
              <p className="profile-success" role="status">
                {profileMessage}
              </p>
            )}

          </form>
        </section>

        {/* Change password */}
        <section className="profile-card">

          <div className="profile-card-heading">
            <Lock size={21} />

            <div>
              <h2>Change Password</h2>
              <p>Keep your account secure.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit}>

            {/* Current password */}
            <label htmlFor="current-password">
              Current Password
            </label>

            <div className="profile-input-wrap password-input-wrap">
              <KeyRound size={18} />

              <input
                id="current-password"
                type={
                  showPasswords.currentPassword ? "text" : "password"
                }
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                placeholder="Enter current password"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  togglePasswordVisibility("currentPassword")
                }
                aria-label={
                  showPasswords.currentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
              >
                {showPasswords.currentPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {/* New password */}
            <label htmlFor="new-password">
              New Password
            </label>

            <div className="profile-input-wrap password-input-wrap">
              <KeyRound size={18} />

              <input
                id="new-password"
                type={
                  showPasswords.newPassword ? "text" : "password"
                }
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                placeholder="Enter new password"
                autoComplete="new-password"
                minLength={6}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  togglePasswordVisibility("newPassword")
                }
                aria-label={
                  showPasswords.newPassword
                    ? "Hide new password"
                    : "Show new password"
                }
              >
                {showPasswords.newPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {/* Confirm password */}
            <label htmlFor="confirm-password">
              Confirm New Password
            </label>

            <div className="profile-input-wrap password-input-wrap">
              <KeyRound size={18} />

              <input
                id="confirm-password"
                type={
                  showPasswords.confirmPassword ? "text" : "password"
                }
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                placeholder="Confirm new password"
                autoComplete="new-password"
                minLength={6}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  togglePasswordVisibility("confirmPassword")
                }
                aria-label={
                  showPasswords.confirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showPasswords.confirmPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={changingPassword}
            >
              <Lock size={17} />

              {changingPassword
                ? "Updating..."
                : "Change Password"}
            </button>

            {passwordMessage && (
              <p className="profile-success" role="status">
                {passwordMessage}
              </p>
            )}

          </form>
        </section>
      </div>

      {/* Account information */}
      <section className="profile-card profile-account-card">

        <div className="profile-card-heading">
          <CalendarDays size={21} />

          <div>
            <h2>Account Information</h2>
            <p>Your account details.</p>
          </div>
        </div>

        <div className="profile-account-row">
          <span>Account email</span>
          <strong>{profile.email}</strong>
        </div>

        <div className="profile-account-row">
          <span>Member since</span>

          <strong>
            {profile.createdAt
              ? new Date(profile.createdAt).toLocaleDateString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "long",
                    year: "numeric"
                  }
                )
              : "Not available"}
          </strong>
        </div>

      </section>
    </div>
  );
}

export default Profile;
