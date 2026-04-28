import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CenterCloseButton } from "../components/CenterCloseButton";
import { GlassCard } from "../components/GlassCard";
import { HealthDevicesSection } from "../components/health/HealthDevicesSection";
import { LanguageSelector } from "../components/LanguageSelector";
import { PrimaryButton } from "../components/PrimaryButton";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import type { RootStackParamList } from "../navigation/types";
import { colors } from "../theme/colors";

export function ProfileSettingsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
      Alert.alert(t("alerts.profileUpdatedTitle"), t("alerts.profileUpdatedBody"));
    } catch (error) {
      Alert.alert(t("alerts.updateFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    } finally {
      setSaving(false);
    }
  }

  function close() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.replace("MainMap");
  }

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>{t("profile.eyebrow")}</Text>
      <Text style={styles.title}>{t("profile.title")}</Text>
      <GlassCard style={{ marginTop: 18 }}>
        {(["username", "city", "country"] as const).map((field) => (
          <TextInput
            key={field}
            style={styles.input}
            placeholder={field === "username" ? t("profile.username") : field === "city" ? t("profile.city") : t("profile.country")}
            placeholderTextColor={colors.muted}
            value={form[field]}
            onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
          />
        ))}
        <LanguageSelector />
        <PrimaryButton label={t("profile.save")} onPress={save} loading={saving} />
        <PrimaryButton label={t("profile.logout")} variant="rose" onPress={logout} style={{ marginTop: 12 }} />
      </GlassCard>
      <HealthDevicesSection />
      </ScrollView>
      <CenterCloseButton label={t("common.close")} onPress={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  scroll: { flex: 1 },
  content: { padding: 20, paddingTop: 76, paddingBottom: 112 },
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
