import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { colors } from "../theme/colors";

export function PrimaryButton({
  label,
  onPress,
  loading,
  variant = "lime",
  style,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "lime" | "cyan" | "rose";
  style?: ViewStyle;
}) {
  const backgroundColor = variant === "cyan" ? colors.cyan : variant === "rose" ? colors.rose : colors.lime;
  return (
    <Pressable disabled={loading} onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor, opacity: pressed ? 0.86 : 1 }, style]}>
      {loading ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.label}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  label: {
    color: colors.ink,
    fontWeight: "800",
    fontSize: 16,
  },
});
