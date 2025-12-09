import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import { Navbar, Nav, NavDropdown } from 'react-bootstrap';
import Home from './components/Home';
import About from './components/About';
import Dashboard from './components/Dashboard';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';
import Progress from './components/Progress';
import Discussion from './components/Discussion';
import FlagIcon from './components/FlagIcon';
import OwnerProfile from './components/OwnerProfile';
import GroupDetails from './components/GroupDetails';
import CalendarPage from './components/CalendarPage';
import './App.css'; // Import custom CSS for additional styling
import { AuthProvider, useAuth } from './context/AuthContext';
import { OnlineStatusProvider, useOnlineStatus } from './context/OnlineStatusContext';
//import ProtectedRoute from './components/auth/ProtectedRoutes';

function App() {
  return (
    <AuthProvider>
      <OnlineStatusProvider>
        <AppContent />
      </OnlineStatusProvider>
    </AuthProvider>
  );
}

function AppContent() {
  const { currentUser, logout } = useAuth();
  const { status, setStatus, isOnline } = useOnlineStatus();

  // Get status icon and color
  const getStatusIcon = () => {
    switch (status) {
      case 'online':
        return { icon: '🟢', color: '#10b981', label: 'Online' };
      case 'busy':
        return { icon: '🔴', color: '#ef4444', label: 'Busy' };
      case 'offline':
        return { icon: '⚪', color: '#9ca3af', label: 'Offline' };
      default:
        return { icon: '⚪', color: '#9ca3af', label: 'Offline' };
    }
  };

  const statusInfo = getStatusIcon();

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
                  <NavDropdown
                    title={
                      <span style={{ display: "flex", alignItems: "center", fontWeight: 600, gap: "8px" }}>
                        <span 
                          style={{ 
                            width: "10px", 
                            height: "10px", 
                            borderRadius: "50%", 
                            backgroundColor: statusInfo.color,
                            display: "inline-block",
                            boxShadow: `0 0 0 2px rgba(255,255,255,0.1), 0 0 8px ${statusInfo.color}40`
                          }}
                          title={statusInfo.label}
                        />
                        <span>{currentUser?.displayName || currentUser?.email || "User"}</span>
                      </span>
                    }
                    id="user-dropdown"
                    className="nav-link user-dropdown"
                    align="end"
                    style={{ marginRight: "10px" }}
                  >
                    <NavDropdown.Divider />
                    <div style={{ padding: "4px 0" }}>
                      <div style={{ padding: "4px 16px", fontSize: "0.75rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        Status
                      </div>
                      <NavDropdown.Item 
                        onClick={() => setStatus('online')}
                        className={`dropdown-item-custom ${status === 'online' ? 'active-status' : ''}`}
                      >
                        <span 
                          style={{ 
                            width: "8px", 
                            height: "8px", 
                            borderRadius: "50%", 
                            backgroundColor: "#10b981",
                            display: "inline-block",
                            marginRight: "8px"
                          }}
                        />
                        Online
                      </NavDropdown.Item>
                      <NavDropdown.Item 
                        onClick={() => setStatus('busy')}
                        className={`dropdown-item-custom ${status === 'busy' ? 'active-status' : ''}`}
                      >
                        <span 
                          style={{ 
                            width: "8px", 
                            height: "8px", 
                            borderRadius: "50%", 
                            backgroundColor: "#ef4444",
                            display: "inline-block",
                            marginRight: "8px"
                          }}
                        />
                        Busy
                      </NavDropdown.Item>
                      <NavDropdown.Item 
                        onClick={() => setStatus('offline')}
                        className={`dropdown-item-custom ${status === 'offline' ? 'active-status' : ''}`}
                      >
                        <span 
                          style={{ 
                            width: "8px", 
                            height: "8px", 
                            borderRadius: "50%", 
                            backgroundColor: "#9ca3af",
                            display: "inline-block",
                            marginRight: "8px"
                          }}
                        />
                        Offline
                      </NavDropdown.Item>
                    </div>
                    <NavDropdown.Divider />
                    <NavDropdown.Item as={Link} to="/owner" className="dropdown-item-custom">
                      <span style={{ marginRight: "8px" }}>👤</span>
                      Owner Profile
                    </NavDropdown.Item>
                    <NavDropdown.Item onClick={logout} className="dropdown-item-custom">
                      <span style={{ marginRight: "8px" }}>🚪</span>
                      Logout
                    </NavDropdown.Item>
                  </NavDropdown>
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
          <Route path="/dashboard" element={<Dashboard />} />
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
