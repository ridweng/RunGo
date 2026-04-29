import { useEffect, useRef, useState } from "react";
import { Alert, Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as Location from "expo-location";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ArrowLeft } from "lucide-react-native";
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

export function RegisterScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, "Register">) {
  const { t } = useTranslation();
  const register = useAuthStore((state) => state.register);
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    country: "United Kingdom",
    city: "London",
  });
  const [formError, setFormError] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationStatusMessage, setVerificationStatusMessage] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [locationHint, setLocationHint] = useState(t("verification.detectingLocation"));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const autoLoginInFlight = useRef(false);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const verificationEmail = route.params?.verificationEmail?.trim();
    if (!verificationEmail) return;

    setVerificationEmail(verificationEmail);
    setVerificationStatusMessage(t("verification.sentStatus", { email: verificationEmail }));
    setForm((current) => ({
      ...current,
      email: verificationEmail,
      password: route.params?.password ?? current.password,
      confirmPassword: route.params?.password ?? current.confirmPassword,
      country: route.params?.country ?? current.country,
      city: route.params?.city ?? current.city,
    }));
    setFormError("");
    setFieldErrors({});
  }, [route.params?.city, route.params?.country, route.params?.password, route.params?.verificationEmail, t]);

  useEffect(() => {
    let isMounted = true;
    async function detectLocation() {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== "granted") {
          if (isMounted) setLocationHint(t("verification.locationDeniedDefault"));
          return;
        }
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const [geo] = await Location.reverseGeocodeAsync({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        });
        if (!isMounted) return;
        const detectedCountry = geo?.country?.trim() || "United Kingdom";
        const detectedCity = geo?.city?.trim() || geo?.region?.trim() || "London";
        setForm((existing) => ({ ...existing, country: detectedCountry, city: detectedCity }));
        setLocationHint(t("verification.detectedLocation", { city: detectedCity, country: detectedCountry }));
      } catch {
        if (isMounted) setLocationHint(t("verification.locationDetectFailedDefault"));
      }
    }
    void detectLocation();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isVerified) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [isVerified, pulse]);

  useEffect(() => {
    if (!verificationEmail || isVerified) return;
    let cancelled = false;
    const intervals = [3000, 5000, 8000, 12000, 18000];
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = async () => {
      if (cancelled || isVerified) return;
      await checkVerificationStatus(true);
      if (cancelled || isVerified) return;
      const delay = intervals[Math.min(attempt, intervals.length - 1)];
      attempt += 1;
      timer = setTimeout(() => {
        void schedule();
      }, delay);
    };

    timer = setTimeout(() => {
      void schedule();
    }, intervals[0]);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [verificationEmail, isVerified]);

  async function submit() {
    const schema = z
      .object({
        name: z.string().trim().min(2, t("auth.errors.nameRequired")),
        email: z.string().trim().email(t("auth.errors.emailInvalid")),
        password: z
          .string()
          .min(10, t("auth.errors.passwordTooShort"))
          .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, t("auth.errors.passwordWeak")),
        confirmPassword: z.string().min(1, t("auth.errors.confirmPasswordRequired")),
        country: z.string().min(2),
        city: z.string().min(2),
      })
      .refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"], message: t("auth.errors.passwordMismatch") });
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flattened.name?.[0] ?? "",
        email: flattened.email?.[0] ?? "",
        password: flattened.password?.[0] ?? "",
        confirmPassword: flattened.confirmPassword?.[0] ?? "",
      });
      setFormError(t("auth.registerValidationError"));
      return;
    }
    setFormError("");
    setFieldErrors({});
    try {
      const response = await register(form);
      setVerificationEmail(response.email);
      setVerificationStatusMessage(t("verification.sentStatus", { email: response.email }));
    } catch (error) {
      Alert.alert(t("alerts.registrationFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    }
  }

  async function resend() {
    if (!verificationEmail) return;
    setResending(true);
    try {
      await api.resendVerificationEmail(verificationEmail);
      setVerificationStatusMessage(t("verification.resentStatus"));
    } catch (error) {
      Alert.alert(t("alerts.resendFailed"), error instanceof Error ? error.message : t("common.tryAgain"));
    } finally {
      setResending(false);
    }
  }

  async function checkVerificationStatus(silent = false) {
    if (!verificationEmail) return;
    if (!silent) setCheckingVerification(true);
    try {
      const status = await api.emailVerificationStatus(verificationEmail);
      if (status.verified) {
        if (form.password) {
          if (autoLoginInFlight.current) return;
          autoLoginInFlight.current = true;
          setVerificationStatusMessage(t("verification.openingMainView"));
          try {
            await login(verificationEmail, form.password);
            setIsVerified(true);
            setVerificationStatusMessage(t("verification.verifiedStatus"));
          } catch {
            setVerificationStatusMessage(t("alerts.loginFailed"));
          } finally {
            autoLoginInFlight.current = false;
          }
        } else if (!silent) {
          setVerificationStatusMessage(t("verification.verifiedStatus"));
        }
      } else if (!silent) {
        setVerificationStatusMessage(t("verification.waitingStatus"));
      }
    } catch (error) {
      if (!silent) setVerificationStatusMessage(error instanceof Error ? error.message : t("verification.checkFailedStatus"));
    } finally {
      if (!silent) setCheckingVerification(false);
    }
  }

  function handleBack() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate("Login");
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={handleBack} style={styles.backButton}>
          <ArrowLeft color={colors.text} size={18} />
        </Pressable>
        <Text style={styles.title}>{t("auth.createRunnerIdentity")}</Text>
        <Text style={styles.subtitle}>{t("auth.registerSubtitle")}</Text>
        <GlassCard>
          {verificationEmail ? (
            <>
              {isVerified ? (
                <Animated.View style={[styles.verifiedWrap, { transform: [{ scale: pulse }] }]}>
                  <Text style={styles.verifiedCheck}>{t("verification.verifiedBadge")}</Text>
                </Animated.View>
              ) : null}
              <Text style={styles.noticeTitle}>{isVerified ? t("verification.verifiedTitle") : t("verification.checkEmailTitle")}</Text>
              <Text style={styles.noticeCopy}>{isVerified ? t("verification.verifiedCopy") : t("verification.checkEmailCopy", { email: verificationEmail })}</Text>
              {verificationStatusMessage ? <Text style={styles.statusCopy}>{verificationStatusMessage}</Text> : null}
              {!isVerified ? (
                <View style={styles.actions}>
                  <PrimaryButton label={checkingVerification ? t("verification.checking") : t("verification.manualCheck")} onPress={() => void checkVerificationStatus()} loading={checkingVerification} />
                  <PrimaryButton label={t("auth.resendVerificationEmail")} onPress={resend} loading={resending} variant="cyan" />
                </View>
              ) : null}
            </>
          ) : (
            <>
              {formError ? <Text style={styles.error}>{formError}</Text> : null}
              <Text style={styles.locationHint}>{locationHint}</Text>
              <TextInput
                autoCapitalize="words"
                autoComplete="name"
                placeholder={t("auth.namePlaceholder")}
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={form.name}
                onChangeText={(value) => setForm((current) => ({ ...current, name: value }))}
              />
              {fieldErrors.name ? <Text style={styles.fieldError}>{fieldErrors.name}</Text> : null}
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder={t("auth.emailPlaceholder")}
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={form.email}
                onChangeText={(value) => setForm((current) => ({ ...current, email: value }))}
              />
              {fieldErrors.email ? <Text style={styles.fieldError}>{fieldErrors.email}</Text> : null}
              <PasswordField
                placeholder={t("auth.passwordPlaceholder")}
                value={form.password}
                onChangeText={(value) => setForm((current) => ({ ...current, password: value }))}
                onToggle={() => setShowPassword((current) => !current)}
                toggleLabel={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                visible={showPassword}
              />
              {fieldErrors.password ? <Text style={styles.fieldError}>{fieldErrors.password}</Text> : null}
              <PasswordField
                placeholder={t("auth.confirmPasswordPlaceholder")}
                value={form.confirmPassword}
                onChangeText={(value) => setForm((current) => ({ ...current, confirmPassword: value }))}
                onToggle={() => setShowConfirmPassword((current) => !current)}
                toggleLabel={showConfirmPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                visible={showConfirmPassword}
              />
              {fieldErrors.confirmPassword ? <Text style={styles.fieldError}>{fieldErrors.confirmPassword}</Text> : null}
              <PrimaryButton label={t("auth.join")} onPress={submit} loading={loading} />
              <Pressable onPress={() => navigation.goBack()} style={styles.linkButton}>
                <Text style={styles.link}>{t("auth.alreadyHaveAccount")}</Text>
              </Pressable>
            </>
          )}
        </GlassCard>
      </ScrollView>
      <LanguageSelector floating />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 20 },
  backButton: {
    alignSelf: "flex-start",
    width: 40,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { color: colors.text, fontSize: 38, fontWeight: "900", lineHeight: 42 },
  subtitle: { color: colors.muted, lineHeight: 21, marginTop: -10 },
  error: { color: colors.rose, fontWeight: "700", marginBottom: 12 },
  locationHint: { color: colors.muted, marginBottom: 12, fontSize: 12, lineHeight: 18 },
  fieldError: { color: colors.rose, fontSize: 12, lineHeight: 16, marginTop: -6, marginBottom: 10 },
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
  linkButton: { alignItems: "center", marginTop: 14 },
  link: { color: colors.cyan, fontWeight: "700" },
  noticeTitle: { color: colors.text, fontSize: 22, fontWeight: "900", marginBottom: 8 },
  noticeCopy: { color: colors.muted, lineHeight: 21, marginBottom: 16 },
  statusCopy: { color: colors.cyan, lineHeight: 20, marginBottom: 12, fontSize: 13 },
  actions: { gap: 10, marginBottom: 14 },
  verifiedWrap: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(52,211,153,.15)",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,.45)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
  },
  verifiedCheck: { color: colors.lime, fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 1.1 },
});
