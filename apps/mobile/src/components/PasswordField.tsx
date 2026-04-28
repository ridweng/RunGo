import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { colors } from "../theme/colors";

type PasswordFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  toggleLabel: string;
};

export function PasswordField({ placeholder, value, onChangeText, visible, onToggle, toggleLabel }: PasswordFieldProps) {
  return (
    <View style={styles.field}>
      <TextInput
        autoCapitalize="none"
        autoComplete="new-password"
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={!visible}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
      />
      <Pressable accessibilityLabel={toggleLabel} hitSlop={8} onPress={onToggle} style={styles.toggle}>
        {visible ? <EyeOff color={colors.muted} size={16} /> : <Eye color={colors.muted} size={16} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    backgroundColor: "rgba(8,10,15,0.72)",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 6,
  },
  input: {
    flex: 1,
    minHeight: 50,
    color: colors.text,
    paddingVertical: 0,
    paddingRight: 10,
  },
  toggle: {
    minWidth: 34,
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
});
