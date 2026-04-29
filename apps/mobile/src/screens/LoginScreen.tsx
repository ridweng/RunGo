import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { GlassCard } from "../components/GlassCard";
import { LanguageSelector } from "../components/LanguageSelector";
import { PasswordField } from "../components/PasswordField";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { colors } from "../theme/colors";

const schema = z.object({ email: z.string().email(), password: z.string().min(10) });

export function LoginScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, "Login">) {
  const { t } = useTranslation();
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);
  const bootstrapError = useAuthStore((state) => state.bootstrapError);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [inlineError, setInlineError] = useState("");

  useEffect(() => {
    const value = route.params?.email;
    if (value) setEmail(value);
  }, [route.params?.email]);

  async function submit() {
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setInlineError(t("alerts.invalidCredentials"));
      return;
    }
    setInlineError("");
    try {
      await login(email, password);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Try again.";
      if (message.toLowerCase().includes("verification")) {
        setNeedsVerification(true);
        navigation.navigate("Register", { verificationEmail: email, password });
      } else if (message === "Authentication failed" || message === "Unauthorized") {
        setInlineError(t("alerts.loginFailed"));
      } else {
        setInlineError(message);
      }
    }
  }

  async function resend() {
    const parsed = z.string().email().safeParse(email);
    if (!parsed.success) {
      Alert.alert(t("alerts.emailRequiredTitle"), t("alerts.emailRequiredBody"));
      return;
    }
    setResending(true);
    try {
      await api.resendVerificationEmail(email);
      Alert.alert(t("alerts.verificationEmailSentTitle"), t("alerts.verificationEmailSentBody"));
    } catch (error) {
      Alert.alert(t("alerts.resendFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    } finally {
      setResending(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>{t("auth.heroEyebrow")}</Text>
        <Text style={styles.title}>{t("common.appName")}</Text>
        <Text style={styles.copy}>{t("auth.heroCopy")}</Text>
      </View>
      <GlassCard>
        <TextInput autoCapitalize="none" keyboardType="email-address" placeholder={t("auth.emailPlaceholder")} placeholderTextColor={colors.muted} style={styles.input} value={email} onChangeText={setEmail} />
        <PasswordField
          placeholder={t("auth.passwordPlaceholder")}
          value={password}
          onChangeText={setPassword}
          visible={showPassword}
          onToggle={() => setShowPassword((current) => !current)}
          toggleLabel={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
        />
        {bootstrapError ? <Text style={styles.inlineError}>{bootstrapError}</Text> : null}
        {inlineError ? <Text style={styles.inlineError}>{inlineError}</Text> : null}
        <PrimaryButton label={t("auth.login")} onPress={submit} loading={loading} />
        {needsVerification ? <PrimaryButton label={t("auth.resendVerificationEmail")} variant="cyan" onPress={resend} loading={resending} style={{ marginTop: 12 }} /> : null}
        <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkButton}>
          <Text style={styles.link}>{t("auth.createAccount")}</Text>
        </Pressable>
      </GlassCard>
      <LanguageSelector floating />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    gap: 24,
    padding: 20,
    backgroundColor: colors.ink,
  },
  hero: { gap: 8 },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "800" },
  title: { color: colors.text, fontSize: 56, fontWeight: "900" },
  copy: { color: colors.muted, fontSize: 17, lineHeight: 25 },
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
  inlineError: { color: colors.muted, fontSize: 12, marginBottom: 10 },
  linkButton: { alignItems: "center", marginTop: 14 },
  link: { color: colors.cyan, fontWeight: "700" },
});
