import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { isSubject } from "../subjects";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function openFrom(notification: Notifications.Notification) {
  const subject = notification.request.content.data?.subject;
  if (isSubject(subject)) {
    router.push({ pathname: "/subject/[name]", params: { name: subject } });
  }
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      openFrom(response.notification);
      Notifications.clearLastNotificationResponse();
    });
    const launch = Notifications.getLastNotificationResponse();
    if (launch) {
      openFrom(launch.notification);
      Notifications.clearLastNotificationResponse();
    }
    return () => subscription.remove();
  }, []);

  return <Stack>
    <Stack.Screen name="index" options={{ title: "Study Buddy" }} />
    <Stack.Screen name="subject/[name]" options={{ title: "Study session" }} />
  </Stack>;
}
