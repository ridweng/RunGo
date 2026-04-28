import { useEffect, useMemo, useState } from "react";
import { Alert, ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Mail } from "lucide-react-native";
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
  const [form, setForm] = useState({ username: user?.username ?? "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setForm({ username: user?.username ?? "" });
    setSaveError(null);
  }, [user?.id, user?.username]);

  const normalizedUsername = useMemo(() => form.username.trim(), [form.username]);
  const hasChanges = normalizedUsername !== (user?.username ?? "");

  async function save() {
    if (!user) return;
    if (!normalizedUsername) {
      setSaveError(t("profile.usernameRequired"));
      return;
    }
    if (!hasChanges) return;

    setSaving(true);
    setSaveError(null);
    try {
      const next = await api.updateMe({ username: normalizedUsername });
      updateUser(next);
      Alert.alert(t("alerts.profileUpdatedTitle"), t("alerts.profileUpdatedBody"));
    } catch (error) {
      const message = error instanceof Error ? error.message : t("common.tryAgain");
      setSaveError(message);
      Alert.alert(t("alerts.updateFailed"), message);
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
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!user ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={colors.lime} />
            <Text style={styles.loadingCopy}>{t("profile.loading")}</Text>
          </View>
        ) : (
          <>
            <View style={styles.body}>
              <Text style={styles.eyebrow}>{t("profile.eyebrow")}</Text>
              <Text style={styles.title}>{t("profile.title")}</Text>
              <GlassCard style={styles.card}>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>{t("profile.username")}</Text>
                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder={t("profile.username")}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                    value={form.username}
                    onChangeText={(value) => {
                      setSaveError(null);
                      setForm({ username: value });
                    }}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>{t("profile.email")}</Text>
                  <TextInput
                    editable={false}
                    selectTextOnFocus={false}
                    style={[styles.input, styles.disabledInput]}
                    value={user.email}
                  />
                  <View style={styles.emailHintRow}>
                    <Mail color={colors.muted} size={14} />
                    <Text style={styles.emailHint}>{t("profile.emailReadOnlyHint")}</Text>
                  </View>
                </View>
                {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
                <PrimaryButton label={t("profile.save")} onPress={() => void save()} loading={saving} />
                <PrimaryButton label={t("profile.logout")} variant="rose" onPress={() => void logout()} style={styles.logoutButton} />
              </GlassCard>
              <HealthDevicesSection />
            </View>
            <View style={styles.footer}>
              <LanguageSelector compact />
            </View>
          </>
        )}
      </ScrollView>
      <CenterCloseButton label={t("common.close")} onPress={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "space-between", padding: 20, paddingTop: 76, paddingBottom: 112 },
  body: { gap: 18 },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 36, fontWeight: "900", marginTop: 8 },
  card: { marginTop: 2, gap: 14 },
  field: { gap: 8 },
  fieldLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  input: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    color: colors.text,
    backgroundColor: "rgba(8,10,15,0.72)",
  },
  disabledInput: { color: colors.muted, opacity: 0.72 },
  emailHintRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  emailHint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  errorText: { color: colors.rose, fontSize: 12, lineHeight: 18 },
  logoutButton: { marginTop: 12 },
  footer: { marginTop: 26 },
  loadingState: { minHeight: 240, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingCopy: { color: colors.muted, fontSize: 14 },
});
