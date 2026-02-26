import React, { useContext, useState, useEffect, useRef } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Navbar, Nav, Container, Button } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import "../style/cashier.css";

const CashierLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef();

  // Close sidebar if click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setSidebarOpen(false);
      }
    };

    if (sidebarOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen]);

  return (
    <div className="cashier-wrapper">

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`cashier-sidebar ${sidebarOpen ? "open" : ""}`}
      >
        <h4 className="sidebar-title">
          <i className="bi bi-cash-coin me-2"></i>
          POS Cashier
        </h4>

        <Nav className="flex-column">
          {/* <NavLink to="/cashier" end className="sidebar-link">
            <i className="bi bi-speedometer2 me-2"></i>
            Dashboard
          </NavLink> */}
          <NavLink to="/cashier/products" className="sidebar-link">
            <i className="bi bi-box-seam me-2"></i>
            Products
          </NavLink>
          <NavLink to="/cashier/orders" className="sidebar-link">
            <i className="bi bi-cart-check me-2"></i>
            Orders
          </NavLink>
          <NavLink to="/cashier/dailyReport" className="sidebar-link">
            <i className="bi bi-bar-chart-line me-2"></i>
            DailyReport
          </NavLink>
          <NavLink to="/cashier/settings" className="sidebar-link">
            <i className="bi bi-gear me-2"></i>
            Settings
          </NavLink>
        </Nav>
      </div>

      {/* Overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      {/* Main Area */}
      <div className="cashier-main">
        {/* Navbar */}
        <Navbar className="cashier-navbar">
          <Container fluid>

            <div className="d-flex align-items-center">

              {/* Toggle Icon */}
              <i
                className="bi bi-list text-white fs-3 me-3 toggle-icon"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{ cursor: "pointer" }}
              ></i>

              <Navbar.Brand className="fw-bold text-white m-0">
                Cashier Panel
              </Navbar.Brand>
            </div>

            <div className="d-flex align-items-center text-white">
              <div className="me-4">
                <i className="bi bi-person-circle me-1"></i>
                {user?.email || "Cashier"}
              </div>

              <Button
                variant="light"
                size="sm"
                onClick={logout}
              >
                <i className="bi bi-box-arrow-right me-1"></i>
                Logout
              </Button>
            </div>

          </Container>
        </Navbar>

        {/* Page Content */}
        <div className="cashier-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default CashierLayout;