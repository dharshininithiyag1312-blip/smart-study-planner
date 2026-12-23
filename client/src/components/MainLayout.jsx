
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";

import Navbar from "./Navbar";
import Sidebar from "./Sidebar";


function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="main-layout">

      <Navbar />

      <div className="layout-body">

        <Sidebar
          isOpen={sidebarOpen}
          onClose={closeSidebar}
        />

        <main className="main-content">

          <button
            className="sidebar-toggle"
            onClick={toggleSidebar}
            aria-label="Open navigation menu"
          >
            <Menu size={23} />
          </button>

          

          <Outlet />

        </main>
      </div>
    </div>
  );
}

export default MainLayout;
