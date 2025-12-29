import { useEffect, useState } from 'react';
import * as Updates from 'expo-updates';
import { Alert } from 'react-native';

/**
 * Hook to check for and handle EAS over-the-air updates
 * 
 * Features:
 * - Automatically checks for updates on app load
 * - Prompts user to download and install updates
 * - Handles update errors gracefully
 * - Provides manual update check capability
 */
export const useUpdateCheck = () => {
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  /**
   * Check for available updates
   */
  const checkForUpdates = async () => {
    if (isChecking || isDownloading) return;

    setIsChecking(true);
    try {
      const update = await Updates.checkAsync();
      
      if (update.isAvailable) {
        setUpdateAvailable(true);
        return true;
      }
      return false;
    } catch (error) {
      console.warn('Failed to check for updates:', error);
      return false;
    } finally {
      setIsChecking(false);
    }
  };

  /**
   * Download and install available update
   */
  const downloadAndInstallUpdate = async () => {
    if (!updateAvailable || isDownloading) return;

    setIsDownloading(true);
    try {
      await Updates.fetchUpdateAsync();
      
      // Reload the app with the new update
      await Updates.reloadAsync();
    } catch (error) {
      console.warn('Failed to download update:', error);
      Alert.alert(
        'Update Failed',
        'We encountered an issue downloading the update. Please try again later.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Prompt user to install update
   */
  const promptForUpdate = () => {
    Alert.alert(
      'Update Available',
      'A new version of Auri is available. Would you like to update now?',
      [
        {
          text: 'Later',
          onPress: () => setUpdateAvailable(false),
          style: 'cancel',
        },
        {
          text: 'Update',
          onPress: downloadAndInstallUpdate,
          style: 'default',
        },
      ]
    );
  };

  /**
   * Auto-check for updates on app load
   */
  useEffect(() => {
    const autoCheckUpdates = async () => {
      const available = await checkForUpdates();
      if (available) {
        promptForUpdate();
      }
    };

    // Only check if not in development mode
    if (!__DEV__) {
      autoCheckUpdates();
    }
  }, []);

  return {
    isChecking,
    isDownloading,
    updateAvailable,
    checkForUpdates,
    downloadAndInstallUpdate,
    promptForUpdate,
  };
};

export default useUpdateCheck;

