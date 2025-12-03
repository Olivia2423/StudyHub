import React from "react";
import { BrowserRouter as Router, Route, Routes, Link } from "react-router-dom";
import { Navbar, Nav } from "react-bootstrap";
import Home from "./components/Home";
import About from "./components/About";
import Dashboard from "./components/Dashboard";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import ForgotPassword from "./components/auth/ForgotPassword";
import Progress from "./components/Progress";
import Discussion from "./components/Discussion";
import FlagIcon from "./components/FlagIcon";
import OwnerProfile from "./components/OwnerProfile";
import GroupDetails from "./components/GroupDetails";
import CalendarPage from "./components/CalendarPage";
import "./App.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
//import ProtectedRoute from './components/auth/ProtectedRoutes';

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const { currentUser, logout } = useAuth();

  return (
    <Router>
      <Navbar expand="lg" variant="dark" className="shadow-sm navbar-custom">
        <div className="container-fluid">
          <Navbar.Brand
            as={Link}
            to="/"
            className="navbar-brand brand-gradient"
            style={{ fontWeight: 800, letterSpacing: "-0.02em" }}
          >
            StudyHub
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="navbarNav" />
          <Navbar.Collapse id="navbarNav">
            <Nav className="me-auto">
              <Nav.Link as={Link} to="/" className="nav-link">
                Home
              </Nav.Link>
              <Nav.Link as={Link} to="/about" className="nav-link">
                About
              </Nav.Link>
              <Nav.Link as={Link} to="/calendar" className="nav-link">
                Calendar
              </Nav.Link>
              {currentUser && (
                <>
                  <Nav.Link as={Link} to="/dashboard" className="nav-link">
                    Dashboard
                  </Nav.Link>
                  <Nav.Link as={Link} to="/progress" className="nav-link">
                    Progress
                  </Nav.Link>
                </>
              )}
            </Nav>
            <Nav>
              {currentUser ? (
                <>
                  <Nav.Link
                    as={Link}
                    to="/owner"
                    className="nav-link"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      marginRight: "10px",
                      fontWeight: 600,
                    }}
                    title="Owner Profile"
                    aria-label="Owner Profile"
                  >
                    👤{" "}
                    {currentUser?.displayName || currentUser?.email || "User"}
                  </Nav.Link>

                  <Nav.Link onClick={logout} className="nav-link cta-pill">
                    Logout
                  </Nav.Link>
                </>
              ) : (
                <>
                  <Nav.Link as={Link} to="/login" className="nav-link">
                    Login
                  </Nav.Link>
                  <Nav.Link
                    as={Link}
                    to="/register"
                    className="nav-link cta-pill"
                  >
                    Sign Up
                  </Nav.Link>
                </>
              )}
            </Nav>
          </Navbar.Collapse>
        </div>
      </Navbar>

      <div className="container mt-5">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/dashboard" element={<Dashboard />} />{" "}
          {/* Removed ProtectedRoute */}
          <Route path="/progress" element={<Progress />} />
          <Route path="/discussion/:groupId" element={<Discussion />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset" element={<ForgotPassword />} />
          <Route path="/owner" element={<OwnerProfile />} />
          <Route path="/groups/:groupId" element={<GroupDetails />} />
        </Routes>
      </div>

      <FlagIcon />
    </Router>
  );
}

export default App;
