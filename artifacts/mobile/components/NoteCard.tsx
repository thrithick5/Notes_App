import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useApp, type Note } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface NoteCardProps {
  note: Note;
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  const colors = useColors();
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <View style={styles.ratingRow}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Feather
          key={i}
          name="star"
          size={10}
          color={i <= full ? colors.star : half && i === full + 1 ? colors.star : colors.starEmpty}
          style={{ marginRight: 1 }}
        />
      ))}
      <Text style={[styles.ratingText, { color: colors.mutedForeground }]}>
        {rating.toFixed(1)} ({count})
      </Text>
    </View>
  );
}

export function NoteCard({ note }: NoteCardProps) {
  const colors = useColors();
  const { savedNotes, toggleSave } = useApp();
  const isSaved = savedNotes.includes(note.id);

  const handleSave = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(note.id);
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.93 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
      onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })}
    >
      <View style={styles.topRow}>
        <View style={[styles.fileIcon, { backgroundColor: note.fileType === "pdf" ? "#e8effe" : "#f0e8fe" }]}>
          <Feather name={note.fileType === "pdf" ? "file-text" : "image"} size={18} color={note.fileType === "pdf" ? "#3a5bd9" : "#8b5cf6"} />
        </View>
        <View style={styles.titleArea}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>{note.title}</Text>
          <Text style={[styles.uploader, { color: colors.mutedForeground }]}>by {note.uploaderName}</Text>
        </View>
        <Pressable onPress={handleSave} style={styles.saveBtn} hitSlop={8}>
          <Feather name="bookmark" size={18} color={isSaved ? colors.primary : colors.mutedForeground} fill={isSaved ? colors.primary : "none"} />
        </Pressable>
      </View>

      <View style={styles.tagsRow}>
        {note.tags.slice(0, 3).map((tag) => (
          <View key={tag} style={[styles.tag, { backgroundColor: colors.tag }]}>
            <Text style={[styles.tagText, { color: colors.tagText }]}>{tag}</Text>
          </View>
        ))}
      </View>

      <View style={styles.bottomRow}>
        <StarRating rating={note.ratingAvg} count={note.ratingCount} />
        <View style={styles.metaRight}>
          <Feather name="download" size={11} color={colors.mutedForeground} />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{note.downloadsCount}</Text>
          <Text style={[styles.metaText, { color: colors.mutedForeground, marginLeft: 8 }]}>{note.size}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 10,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  titleArea: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 19,
    marginBottom: 2,
  },
  uploader: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  saveBtn: {
    paddingTop: 2,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  ratingText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginLeft: 2,
  },
  metaRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
