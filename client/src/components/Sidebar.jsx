
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  ClipboardList,
  UserCircle,
  X,
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar({ isOpen = true, onClose }) {
  const menuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Study Sessions",
      path: "/sessions",
      icon: ClipboardList,
    },
    {
      name: "Calendar",
      path: "/calendar",
      icon: CalendarDays,
    },
    {
      name: "My Profile",
      path: "/profile",
      icon: UserCircle,
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
        />
      )}

      <aside className={`main-sidebar ${isOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-heading">
          <div className="sidebar-title">
            <BookOpen size={21} />
            <span>Study Menu</span>
          </div>

          <button
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <p className="sidebar-label">MENU</p>

        <div className="sidebar-links">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={onClose}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <p>Stay focused.</p>
          <small>
            Plan your learning, achieve your goals.
          </small>
        </div>

      </aside>
    </>
  );
}

export default Sidebar;
