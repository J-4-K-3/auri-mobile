import { useEffect } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { useDispatch, useSelector } from "react-redux";

import { updateUserPushToken } from "../lib/usersApi";
import { upsertUser } from "../store/slices/usersSlice";

const resolveProjectId = () => {
  const expoConfig = Constants?.expoConfig ?? {};
  return (
    expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    expoConfig?.projectId ??
    expoConfig?.id ??
    null
  );
};

export const useRegisterPushNotifications = () => {
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);

  useEffect(() => {
    let cancelled = false;

    const registerAsync = async () => {
      if (!authUserId) {
        return;
      }

      // Only register on physical devices (not simulators or web)
      if (!Device.isDevice) {
        console.log("Push notifications require a physical device");
        return;
      }

      try {
        const existing = await Notifications.getPermissionsAsync();
        let status = existing.status;

        if (status !== "granted") {
          const request = await Notifications.requestPermissionsAsync();
          status = request.status;
        }

        if (status !== "granted") {
          await updateUserPushToken(authUserId, null);
          dispatch(upsertUser({ id: authUserId, pushToken: null }));
          return;
        }

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#FF6F61",
            sound: "default",
          });
        }

        let pushToken = null;

        // prefer the device token when running in a custom client or standalone
        if (Constants.appOwnership !== 'expo') {
          try {
            const deviceTokenResp = await Notifications.getDevicePushTokenAsync();
            pushToken = deviceTokenResp?.data;
          } catch (err) {
            console.log('getDevicePushTokenAsync failed', err);
          }
        } else {
          // Expo Go does not support remote notifications at all anymore
          console.warn(
            'Running inside Expo Go - remote push notifications will not be delivered. ' +
              'Use a development or standalone build instead.',
          );
        }

        // fallback to Expo token if we didn’t manage to get a device token
        if (!pushToken) {
          const projectId = resolveProjectId();
          const tokenResponse = await Notifications.getExpoPushTokenAsync(
            projectId ? { projectId } : undefined
          );
          pushToken = tokenResponse?.data;
        }

        if (!pushToken || cancelled) {
          return;
        }

        // remove fcm: prefix if present (Android device tokens sometimes include it)
        if (pushToken.startsWith("fcm:")) {
          pushToken = pushToken.replace(/^fcm:/, "");
        }

        await updateUserPushToken(authUserId, pushToken);
        dispatch(upsertUser({ id: authUserId, pushToken }));
      } catch (error) {
        console.warn("Push notification registration failed", error);
      }
    };

    if (authUserId) {
      registerAsync();
    }

    return () => {
      cancelled = true;
    };
  }, [authUserId, dispatch]);
};
