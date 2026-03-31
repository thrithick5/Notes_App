import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface StarPickerProps {
  value: number;
  onChange: (value: number) => void;
  size?: number;
}

export function StarPicker({ value, onChange, size = 28 }: StarPickerProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable
          key={i}
          onPress={() => {
            if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onChange(i);
          }}
          style={styles.star}
          hitSlop={4}
        >
          <Feather name="star" size={size} color={i <= value ? colors.star : colors.starEmpty} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 6,
  },
  star: {},
});
