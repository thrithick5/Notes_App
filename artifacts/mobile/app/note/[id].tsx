import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StarPicker } from "@/components/StarPicker";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { notes, downloadedNotes, savedNotes, downloadNote, toggleSave, rateNote, getUserRating, user } = useApp();
  const [downloading, setDownloading] = useState(false);

  const note = notes.find((n) => n.id === id);
  const isDownloaded = downloadedNotes.includes(id ?? "");
  const isSaved = savedNotes.includes(id ?? "");
  const userRating = getUserRating(id ?? "");

  if (!note) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.error, { color: colors.mutedForeground }]}>Note not found.</Text>
      </View>
    );
  }

  const handleDownload = () => {
    if (!user) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDownloading(true);
    setTimeout(() => {
      downloadNote(note.id);
      setDownloading(false);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Downloaded!", `"${note.title}" has been saved to your device.`);
    }, 1000);
  };

  const handleRate = (value: number) => {
    if (!user) {
      Alert.alert("Sign in required", "Please sign in to rate notes.");
      return;
    }
    rateNote(note.id, value);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.navBar, { paddingTop: topPad + 10, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.navActions}>
          <Pressable onPress={() => toggleSave(note.id)} hitSlop={8}>
            <Feather name="bookmark" size={22} color={isSaved ? colors.primary : colors.mutedForeground} />
          </Pressable>
          <Pressable
            onPress={() => Alert.alert("Report", "Are you sure you want to report this note?", [
              { text: "Cancel", style: "cancel" },
              { text: "Report", style: "destructive" },
            ])}
            hitSlop={8}
          >
            <Feather name="flag" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 }]}>
        <View style={[styles.previewBox, { backgroundColor: note.fileType === "pdf" ? "#e8effe" : "#f0e8fe" }]}>
          <Feather name={note.fileType === "pdf" ? "file-text" : "image"} size={48} color={note.fileType === "pdf" ? "#3a5bd9" : "#8b5cf6"} />
          <Text style={[styles.previewLabel, { color: note.fileType === "pdf" ? "#3a5bd9" : "#8b5cf6" }]}>
            {note.fileType.toUpperCase()} • {note.size}
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.tagsRow}>
            {note.tags.map((tag) => (
              <View key={tag} style={[styles.tag, { backgroundColor: colors.tag }]}>
                <Text style={[styles.tagText, { color: colors.tagText }]}>{tag}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.title, { color: colors.foreground }]}>{note.title}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather name="user" size={13} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{note.uploaderName}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="clock" size={13} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                {new Date(note.timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </Text>
            </View>
          </View>

          <Text style={[styles.description, { color: colors.foreground }]}>{note.description}</Text>

          <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {[
              { icon: "star" as const, label: "Rating", value: `${note.ratingAvg.toFixed(1)} (${note.ratingCount} ratings)` },
              { icon: "download" as const, label: "Downloads", value: note.downloadsCount.toString() },
              { icon: "hard-drive" as const, label: "File Size", value: note.size },
              { icon: "layers" as const, label: "Department", value: note.department },
              { icon: "book" as const, label: "Subject", value: note.subject },
            ].map(({ icon, label, value }) => (
              <View key={label} style={[styles.statRow, { borderBottomColor: colors.border }]}>
                <View style={styles.statLeft}>
                  <Feather name={icon} size={14} color={colors.mutedForeground} />
                  <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
                </View>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.ratingSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.ratingTitle, { color: colors.foreground }]}>Rate this note</Text>
            <StarPicker value={userRating} onChange={handleRate} size={32} />
            {userRating > 0 && (
              <Text style={[styles.ratingFeedback, { color: colors.primary }]}>
                You rated this {userRating}/5
              </Text>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.downloadBar, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16) }]}>
        <Pressable
          style={[
            styles.downloadBtn,
            { backgroundColor: isDownloaded ? colors.secondary : colors.primary },
          ]}
          onPress={isDownloaded ? undefined : handleDownload}
          disabled={downloading}
        >
          <Feather
            name={isDownloaded ? "check-circle" : "download"}
            size={20}
            color={isDownloaded ? colors.primary : colors.primaryForeground}
          />
          <Text style={[styles.downloadBtnText, { color: isDownloaded ? colors.primary : colors.primaryForeground }]}>
            {downloading ? "Downloading..." : isDownloaded ? "Downloaded" : "Download Note"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  error: { textAlign: "center", marginTop: 80, fontSize: 16 },
  navBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: {},
  navActions: { flexDirection: "row", gap: 16 },
  scroll: {},
  previewBox: {
    height: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  previewLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  content: { padding: 18, gap: 16 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 30 },
  metaRow: { flexDirection: "row", gap: 16, flexWrap: "wrap" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, color: "#555" },
  statsCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  statLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  statLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statValue: { fontSize: 13, fontFamily: "Inter_500Medium" },
  ratingSection: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
    gap: 12,
  },
  ratingTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  ratingFeedback: { fontSize: 13, fontFamily: "Inter_500Medium" },
  downloadBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  downloadBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  downloadBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
