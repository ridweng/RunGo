import { Pressable, StyleSheet, Text } from "react-native";
import { X } from "lucide-react-native";
import { colors } from "../theme/colors";

export function CenterCloseButton({
  label,
  onPress,
  bottom = 20,
}: {
  label: string;
  onPress: () => void;
  bottom?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { bottom }, pressed && styles.pressed]}
    >
      <X color={colors.text} size={18} strokeWidth={2.25} />
      <Text style={styles.srOnly}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    left: "50%",
    width: 56,
    height: 56,
    marginLeft: -28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(147, 161, 173, 0.34)",
    backgroundColor: "rgba(8,10,15,0.88)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
});
