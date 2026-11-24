import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type PermissionResult = "granted" | "denied" | "blocked";
export type When =
  | { kind: "in"; seconds: number }
  | { kind: "daily"; hour: number; minute: number };

export async function ensurePermission(): Promise<PermissionResult> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Study reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return "granted";
  if (!current.canAskAgain) return "blocked";
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted ? "granted" : answer.canAskAgain ? "denied" : "blocked";
}

export function parseTime(text: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

export function describe(when: When): string {
  if (when.kind === "in") {
    return when.seconds < 60 ? `In ${when.seconds} s` : `In ${when.seconds / 60} min`;
  }
  return `Every day at ${String(when.hour).padStart(2, "0")}:${String(when.minute).padStart(2, "0")}`;
}

export function scheduleReminder(subject: string, when: When): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Time to study ${subject}`,
      body: "Your study session is waiting for you!",
      data: { subject, label: describe(when) },
    },
    trigger: when.kind === "in" ? {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: when.seconds,
      channelId: "reminders",
    } : {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: when.hour,
      minute: when.minute,
      channelId: "reminders",
    },
  });
}
