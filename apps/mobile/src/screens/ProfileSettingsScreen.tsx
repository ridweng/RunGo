import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { GlassCard } from "../components/GlassCard";
import { HealthDevicesSection } from "../components/health/HealthDevicesSection";
import { PrimaryButton } from "../components/PrimaryButton";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { colors } from "../theme/colors";

export function ProfileSettingsScreen() {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const logout = useAuthStore((state) => state.logout);
  const [form, setForm] = useState({ username: user?.username ?? "", city: user?.city ?? "", country: user?.country ?? "" });
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const next = await api.updateMe(form);
      updateUser(next);
      Alert.alert("Profile updated", "Your settings are synced.");
    } catch (error) {
      Alert.alert("Update failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>Settings</Text>
      <Text style={styles.title}>Runner profile</Text>
      <GlassCard style={{ marginTop: 18 }}>
        {(["username", "city", "country"] as const).map((field) => (
          <TextInput
            key={field}
            style={styles.input}
            placeholder={field}
            placeholderTextColor={colors.muted}
            value={form[field]}
            onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
          />
        ))}
        <PrimaryButton label="Save settings" onPress={save} loading={saving} />
        <PrimaryButton label="Log out" variant="rose" onPress={logout} style={{ marginTop: 12 }} />
      </GlassCard>
      <HealthDevicesSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: 20, paddingTop: 76, paddingBottom: 32 },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 36, fontWeight: "900", marginTop: 8 },
  input: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    marginBottom: 12,
    color: colors.text,
    backgroundColor: "rgba(8,10,15,0.72)",
  },
});
