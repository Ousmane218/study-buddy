import * as Notifications from "expo-notifications";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, FlatList, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SUBJECTS } from "../subjects";
import { ensurePermission, parseTime, scheduleReminder, type When } from "../reminders";

const choices = ["In 10 s", "In 1 hour", "Every day"] as const;
type Choice = typeof choices[number];

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, selected && styles.selected]}>
    <Text style={selected ? styles.white : styles.blue}>{label}</Text>
  </Pressable>;
}

export default function RemindersScreen() {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [choice, setChoice] = useState<Choice>("In 10 s");
  const [time, setTime] = useState("20:00");
  const [pending, setPending] = useState<Notifications.NotificationRequest[]>([]);
  const [notice, setNotice] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const refresh = useCallback(async () => {
    if (Platform.OS === "web") return;
    try {
      setPending(await Notifications.getAllScheduledNotificationsAsync());
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not read reminders.");
    }
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useEffect(() => {
    if (Platform.OS === "web") return;
    const received = Notifications.addNotificationReceivedListener(() => { void refresh(); });
    const appState = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => { received.remove(); appState.remove(); };
  }, [refresh]);

  async function schedule() {
    if (busyRef.current) return;
    setNotice("");
    setBlocked(false);
    let when: When;
    // Validate daily times before requesting permission.
    if (choice === "Every day") {
      const parsed = parseTime(time);
      if (!parsed) {
        setNotice("Write the time as HH:MM, for example 20:30.");
        return;
      }
      when = { kind: "daily", ...parsed };
    } else {
      when = { kind: "in", seconds: choice === "In 10 s" ? 10 : 3600 };
    }
    if (Platform.OS === "web") {
      setNotice("Local reminders require the app on a phone or Android emulator.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const permission = await ensurePermission();
      if (permission === "denied") {
        setNotice("Reminders need notifications. Tap Schedule to be asked again.");
        return;
      }
      if (permission === "blocked") {
        setBlocked(true);
        setNotice("Notifications are blocked. Allow them in Settings.");
        return;
      }
      await scheduleReminder(subject, when);
      setNotice("Reminder scheduled.");
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not schedule reminder.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function cancel(id?: string) {
    try {
      if (id === undefined) await Notifications.cancelAllScheduledNotificationsAsync();
      else await Notifications.cancelScheduledNotificationAsync(id);
      setNotice("");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not cancel reminder."); }
  }

  return <View style={styles.screen}>
    <FlatList data={pending} keyExtractor={item => item.identifier} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={styles.header}>
        <Text style={styles.heading}>Study reminders</Text>
        <Text style={styles.label}>Subject</Text>
        <View style={styles.chips}>{SUBJECTS.map(s => <Chip key={s} label={s} selected={s === subject} onPress={() => setSubject(s)} />)}</View>
        <Text style={styles.label}>When</Text>
        <View style={styles.chips}>{choices.map(c => <Chip key={c} label={c} selected={c === choice} onPress={() => setChoice(c)} />)}</View>
        {choice === "Every day" && <TextInput style={styles.input} value={time} onChangeText={setTime} placeholder="20:00" accessibilityLabel="Daily reminder time" />}
        <Pressable disabled={busy} onPress={schedule} style={[styles.primary, busy && styles.disabled]}><Text style={styles.white}>{busy ? "Scheduling..." : "Schedule"}</Text></Pressable>
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
        {blocked && <Pressable onPress={() => { void Linking.openSettings().catch(() => setNotice("Open app settings manually.")); }} style={styles.chip}><Text style={styles.blue}>Open Settings</Text></Pressable>}
        <View style={styles.listHeading}><Text style={styles.label}>Pending ({pending.length})</Text>{pending.length > 0 && <Pressable onPress={() => cancel()}><Text style={styles.danger}>Cancel all</Text></Pressable>}</View>
      </View>}
      ListEmptyComponent={<Text style={styles.muted}>No reminders scheduled.</Text>}
      renderItem={({item}) => <View style={styles.row}>
        <View style={styles.details}><Text style={styles.title}>{item.content.title}</Text><Text style={styles.muted}>{typeof item.content.data?.label === "string" ? item.content.data.label : "Reminder"}</Text></View>
        <Pressable onPress={() => cancel(item.identifier)}><Text style={styles.danger}>Cancel</Text></Pressable>
      </View>}
    />
  </View>;
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: "#f6f8fa"}, content: {padding: 20, width: "100%", maxWidth: 620, alignSelf: "center"},
  header: {gap: 12}, heading: {fontSize: 26, fontWeight: "700", color: "#143d59", marginBottom: 6},
  label: {fontSize: 17, fontWeight: "600", color: "#172b3a"}, chips: {flexDirection: "row", flexWrap: "wrap", gap: 8},
  chip: {borderWidth: 1, borderColor: "#1a5276", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, alignItems: "center"},
  selected: {backgroundColor: "#1a5276"}, white: {color: "white", fontWeight: "600"}, blue: {color: "#1a5276", fontWeight: "500"},
  input: {backgroundColor: "white", borderWidth: 1, borderColor: "#bbc8d0", borderRadius: 8, padding: 12, fontSize: 16},
  primary: {backgroundColor: "#1a5276", borderRadius: 8, padding: 14, alignItems: "center"}, disabled: {opacity: 0.5},
  notice: {color: "#374151", lineHeight: 21}, listHeading: {flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 16, marginBottom: 8},
  row: {backgroundColor: "white", borderRadius: 8, padding: 14, marginBottom: 8, flexDirection: "row", alignItems: "center", gap: 12},
  details: {flex: 1, gap: 4}, title: {fontWeight: "600", color: "#172b3a"}, muted: {color: "#64748b"}, danger: {color: "#b42318", fontWeight: "600"},
});
