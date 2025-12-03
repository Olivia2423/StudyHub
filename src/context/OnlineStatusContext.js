import React, { createContext, useState, useContext, useEffect, useMemo, useCallback } from 'react';

// Status types: 'online' | 'offline' | 'busy'
const OnlineStatusContext = createContext(null);

export const OnlineStatusProvider = ({ children }) => {
  const [status, setStatus] = useState(() => {
    // Initialize from localStorage, default to 'online'
    const saved = localStorage.getItem('userOnlineStatus');
    return saved || 'online';
  });

  useEffect(() => {
    // Save to localStorage whenever it changes
    localStorage.setItem('userOnlineStatus', status);
  }, [status]);

  const setOnlineStatus = useCallback((newStatus) => {
    if (['online', 'offline', 'busy'].includes(newStatus)) {
      setStatus(newStatus);
    }
  }, []);

  // Helper to check if user is online (for socket.io connections)
  const isOnline = status === 'online';

  // Memoize the value object to prevent unnecessary re-renders
  const value = useMemo(() => ({
    status,
    setStatus: setOnlineStatus,
    isOnline, // For backward compatibility and socket.io logic
    // Status helpers
    isOffline: status === 'offline',
    isBusy: status === 'busy'
  }), [status, setOnlineStatus, isOnline]);

  return (
    <OnlineStatusContext.Provider value={value}>
      {children}
    </OnlineStatusContext.Provider>
  );
};

export const useOnlineStatus = () => {
  const context = useContext(OnlineStatusContext);
  if (!context) {
    throw new Error('useOnlineStatus must be used within OnlineStatusProvider');
  }
  return context;
};

