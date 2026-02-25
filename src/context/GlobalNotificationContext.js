import React, { createContext, useState, useCallback, useRef } from 'react';

export const GlobalNotificationContext = createContext();

export const GlobalNotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);
  const timeoutRef = useRef(null);

  const showNotification = useCallback((message, options = {}) => {
    const {
      duration = 4000,
      type = 'default', // 'default', 'success', 'error', 'warning', 'info'
      action = null,
      actionLabel = 'Undo',
    } = options;

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Show notification
    setNotification({
      message,
      type,
      action,
      actionLabel,
      id: Date.now(),
    });

    // Auto-dismiss after duration
    if (duration > 0) {
      timeoutRef.current = setTimeout(() => {
        setNotification(null);
      }, duration);
    }
  }, []);

  const dismissNotification = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setNotification(null);
  }, []);

  const value = {
    notification,
    showNotification,
    dismissNotification,
  };

  return (
    <GlobalNotificationContext.Provider value={value}>
      {children}
    </GlobalNotificationContext.Provider>
  );
};

// Hook to use global notifications
export const useGlobalNotification = () => {
  const context = React.useContext(GlobalNotificationContext);
  if (!context) {
    console.warn('useGlobalNotification must be used within GlobalNotificationProvider');
    return {
      showNotification: () => {},
      dismissNotification: () => {},
    };
  }
  return context;
};
