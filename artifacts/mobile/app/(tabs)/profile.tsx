import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "@/components/EmptyState";
import { NoteCard } from "@/components/NoteCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function StatBox({ icon, value, label }: { icon: keyof typeof Feather.glyphMap; value: string | number; label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Feather name={icon} size={18} color={colors.primary} />
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, notes, downloadedNotes, savedNotes, logout, upgradeToPremium } = useApp();
  const [tab, setTab] = useState<"uploads" | "downloads">("uploads");

  const myUploads = useMemo(() => notes.filter((n) => n.uploaderId === user?.id), [notes, user]);
  const myDownloads = useMemo(() => notes.filter((n) => downloadedNotes.includes(n.id)), [notes, downloadedNotes]);

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: () => {
          logout();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  const handleUpgrade = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Go Premium",
      "Unlock unlimited downloads and remove ads for free in this demo.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Upgrade", onPress: upgradeToPremium },
      ]
    );
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;
  const listData = tab === "uploads" ? myUploads : myDownloads;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, borderBottomColor: colors.border }]}>
        <View style={styles.topRow}>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name}</Text>
            <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user?.email}</Text>
            <View style={styles.badgeRow}>
              <View style={[styles.deptBadge, { backgroundColor: colors.tag }]}>
                <Text style={[styles.deptBadgeText, { color: colors.tagText }]}>{user?.department}</Text>
              </View>
              <View style={[styles.deptBadge, { backgroundColor: colors.tag }]}>
                <Text style={[styles.deptBadgeText, { color: colors.tagText }]}>Sem {user?.semester}</Text>
              </View>
              {user?.isPremium && (
                <View style={[styles.deptBadge, { backgroundColor: colors.premium }]}>
                  <Feather name="star" size={10} color={colors.premiumText} />
                  <Text style={[styles.deptBadgeText, { color: colors.premiumText }]}>Premium</Text>
                </View>
              )}
            </View>
          </View>
          <Pressable onPress={handleLogout} hitSlop={8}>
            <Feather name="log-out" size={20} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <StatBox icon="upload-cloud" value={user?.uploadsCount ?? 0} label="Uploads" />
          <StatBox icon="download" value={user?.downloadCount ?? 0} label="Downloads" />
          <StatBox icon="bookmark" value={savedNotes.length} label="Saved" />
        </View>

        {!user?.isPremium && (
          <Pressable
            style={[styles.premiumBanner, { backgroundColor: colors.premium }]}
            onPress={handleUpgrade}
          >
            <Feather name="star" size={16} color={colors.premiumText} />
            <Text style={[styles.premiumText, { color: colors.premiumText }]}>Upgrade to Premium — Unlimited Downloads</Text>
            <Feather name="chevron-right" size={16} color={colors.premiumText} />
          </Pressable>
        )}

        <View style={[styles.tabRow, { borderColor: colors.border }]}>
          {(["uploads", "downloads"] as const).map((t) => (
            <Pressable
              key={t}
              style={[styles.tabBtn, { borderBottomColor: tab === t ? colors.primary : "transparent" }]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabBtnText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
                {t === "uploads" ? `My Uploads (${myUploads.length})` : `Downloaded (${myDownloads.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NoteCard note={item} />}
        contentContainerStyle={[styles.list, { paddingBottom: 100 + bottomPad }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={listData.length > 0}
        ListEmptyComponent={
          <EmptyState
            icon={tab === "uploads" ? "upload-cloud" : "download"}
            title={tab === "uploads" ? "No uploads yet" : "No downloads yet"}
            subtitle={
              tab === "uploads"
                ? "Share your notes by tapping the Upload tab."
                : "Browse and download notes to see them here."
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 0, borderBottomWidth: 1, gap: 16 },
  topRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  userEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  badgeRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2 },
  deptBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  deptBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  statsRow: { flexDirection: "row", gap: 10 },
  statBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    paddingVertical: 12,
    gap: 4,
  },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  premiumBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  premiumText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    marginHorizontal: -18,
    paddingHorizontal: 18,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    borderBottomWidth: 2,
    alignItems: "center",
  },
  tabBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { paddingHorizontal: 18, paddingTop: 12 },
});
