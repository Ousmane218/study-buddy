import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { isSubject } from "../../subjects";
import { scheduleReminder } from "../../reminders";

export default function SubjectScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const [snoozed, setSnoozed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  if (!isSubject(name)) return <View style={styles.screen}><Text>Unknown subject.</Text></View>;
  const subject = name;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function snooze() {
    if (busy || snoozed) return;
    if (Platform.OS === "web") { setNotice("Snoozing requires a native device."); return; }
    setBusy(true);
    try {
      await scheduleReminder(subject, { kind: "in", seconds: 600 });
      setSnoozed(true);
      setNotice("Snoozed for 10 minutes");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not snooze reminder.");
    } finally { setBusy(false); }
  }

  return <View style={styles.screen}>
    <Text style={styles.heading}>Time to study <Text style={styles.bold}>{subject}</Text> 📚</Text>
    <Pressable style={styles.button} onPress={goBack}><Text style={styles.white}>Start</Text></Pressable>
    <Pressable disabled={busy || snoozed} style={[styles.button, (busy || snoozed) && styles.disabled]} onPress={snooze}><Text style={styles.white}>Snooze 10 minutes</Text></Pressable>
    {!!notice && <Text accessibilityLiveRegion="polite">{notice}</Text>}
  </View>;
}
const styles = StyleSheet.create({screen: {flex: 1, padding: 24, justifyContent: "center", alignItems: "center", gap: 18}, heading: {fontSize: 24, textAlign: "center"}, bold: {fontWeight: "700"}, button: {backgroundColor: "#1a5276", padding: 14, borderRadius: 8, minWidth: 200, alignItems: "center"}, white: {color: "white", fontWeight: "600"}, disabled: {opacity: 0.45}});
