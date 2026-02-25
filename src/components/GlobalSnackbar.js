import React from 'react';
import { Snackbar } from 'react-native-paper';
import { colors } from '../theme/tokens';
import { useAppTheme } from '../theme';
import { useGlobalNotification } from '../context/GlobalNotificationContext';

export const GlobalSnackbar = () => {
  const theme = useAppTheme();
  const { notification, dismissNotification } = useGlobalNotification();

  if (!notification) {
    return null;
  }

  // Map notification type to color
  const backgroundColorMap = {
    success: colors.success || '#10B981',
    error: colors.danger || '#EF4444',
    warning: colors.orange || '#F59E0B',
    info: colors.peach || '#FFA378',
    default: theme.subText || '#6B7280',
  };

  const backgroundColor = backgroundColorMap[notification.type] || backgroundColorMap.default;

  return (
    <Snackbar
      visible={!!notification}
      onDismiss={dismissNotification}
      duration={4000}
      style={{
        backgroundColor,
        paddingBottom: 16,
        zIndex: 9999,
      }}
      action={
        notification.action
          ? {
              label: notification.actionLabel || 'Undo',
              onPress: () => {
                if (notification.action) {
                  notification.action();
                }
                dismissNotification();
              },
              textColor: colors.white || '#FFFFFF',
            }
          : undefined
      }
    >
      {notification.message}
    </Snackbar>
  );
};

export default GlobalSnackbar;
