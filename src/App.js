import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import { Navbar, Nav } from 'react-bootstrap';
import Home from './components/Home';
import About from './components/About';
import Dashboard from './components/Dashboard';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';
import Progress from './components/Progress';
import FlagIcon from './components/FlagIcon';
import './App.css'; // Import custom CSS for additional styling
import { AuthProvider, useAuth } from './context/AuthContext';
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
      <Navbar bg="light" expand="lg" className="shadow-sm">
        <div className="container-fluid">
          <Navbar.Brand as={Link} to="/" className="navbar-brand">StudyHub</Navbar.Brand>
          <Navbar.Toggle aria-controls="navbarNav" />
          <Navbar.Collapse id="navbarNav">
            <Nav className="mx-auto">
              <Nav.Link as={Link} to="/" className="nav-link">Home</Nav.Link>
              <Nav.Link as={Link} to="/about" className="nav-link">About</Nav.Link>
              {currentUser ? (
                <>
                  <Nav.Link as={Link} to="/dashboard" className="nav-link">Dashboard</Nav.Link>
                  <Nav.Link as={Link} to="/progress" className="nav-link">Progress</Nav.Link>
                  <Nav.Link onClick={logout}>Logout</Nav.Link>
                </>
              ) : (
                <>
                  <Nav.Link as={Link} to="/login">Login</Nav.Link>
                  <Nav.Link as={Link} to="/register">Sign Up</Nav.Link>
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
          <Route path="/dashboard" element={<Dashboard />} /> {/* Removed ProtectedRoute */}
          <Route path="/progress" element={<Progress />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset" element={<ForgotPassword />} />
        </Routes>
      </div>

      <FlagIcon />
    </Router>
  );
}

export default App;
