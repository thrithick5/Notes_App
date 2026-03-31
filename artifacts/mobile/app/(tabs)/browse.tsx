import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "@/components/EmptyState";
import { FilterBar } from "@/components/FilterBar";
import { NoteCard } from "@/components/NoteCard";
import { SearchBar } from "@/components/SearchBar";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const SEMS = ["All", "1", "2", "3", "4", "5", "6", "7", "8"];

export default function BrowseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { notes, departments } = useApp();

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [sem, setSem] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const deptOptions = ["All", ...departments];

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      const matchDept = dept === "All" || n.department === dept;
      const matchSem = sem === "All" || n.semester === parseInt(sem);
      const q = search.toLowerCase();
      const matchSearch = !q || n.title.toLowerCase().includes(q) || n.subject.toLowerCase().includes(q) || n.department.toLowerCase().includes(q);
      return matchDept && matchSem && matchSearch;
    });
  }, [notes, dept, sem, search]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.heading, { color: colors.foreground }]}>Browse Notes</Text>
        <SearchBar value={search} onChangeText={setSearch} />
        <View style={styles.filters}>
          <FilterBar items={deptOptions} selected={dept} onSelect={setDept} label="Department" />
          <FilterBar items={SEMS} selected={sem} onSelect={setSem} label="Semester" />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NoteCard note={item} />}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: 100 + bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="search"
            title="No notes found"
            subtitle="Try adjusting your filters or search terms."
          />
        }
        ListHeaderComponent={
          <Text style={[styles.count, { color: colors.mutedForeground }]}>
            {filtered.length} note{filtered.length !== 1 ? "s" : ""} found
          </Text>
        }
        scrollEnabled={filtered.length > 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 12,
    borderBottomWidth: 1,
  },
  heading: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  filters: { gap: 12 },
  list: { paddingHorizontal: 18, paddingTop: 12 },
  count: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 10 },
});
