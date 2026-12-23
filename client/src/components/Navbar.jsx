
import { useEffect, useState } from "react";

import {
  BookOpen,
  LogOut,
  UserCircle,
  Settings
} from "lucide-react";

import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    return JSON.parse(localStorage.getItem("user") || "{}");
  });

  useEffect(() => {
    const updateUser = () => {
      setUser(
        JSON.parse(localStorage.getItem("user") || "{}")
      );
    };

    window.addEventListener("profileUpdated", updateUser);

    return () => {
      window.removeEventListener("profileUpdated", updateUser);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/");
  };

  return (
    <nav className="main-navbar">

      <div className="navbar-brand">
        <div className="navbar-logo">
          <BookOpen size={24} />
        </div>

        <span>Smart Study Planner</span>
      </div>

      <div className="navbar-user">

        <div className="navbar-user-info">
          <UserCircle size={21} />
          <span>{user.name || "Student"}</span>
        </div>

        <button
          className="navbar-profile"
          onClick={() => navigate("/profile")}
          aria-label="Open profile"
        >
          <Settings size={17} />
          <span>Profile</span>
        </button>

        <button
          className="navbar-logout"
          onClick={handleLogout}
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>

      </div>
    </nav>
  );
}

export default Navbar;
