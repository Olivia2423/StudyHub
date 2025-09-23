import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // If we have a token, assume user is logged in
      // In a real app, you'd verify the token with the server
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.exp * 1000 > Date.now()) {
          // Token is still valid
          setCurrentUser({ 
            id: payload.id, 
            email: payload.email,
            name: payload.name
          });
        } else {
          // Token expired
          localStorage.removeItem('token');
        }
      } catch (error) {
        // Invalid token
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  // In the return statement of AuthProvider
if (loading) {
  return <div>Loading...</div>;
}

  

  const logout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    setCurrentUser,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
