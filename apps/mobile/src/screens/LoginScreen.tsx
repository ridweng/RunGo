import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { z } from "zod";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { useAuthStore } from "../state/authStore";
import { colors } from "../theme/colors";

const schema = z.object({ email: z.string().email(), password: z.string().min(10) });

export function LoginScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Login">) {
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);
  const [email, setEmail] = useState("alex.runner@example.com");
  const [password, setPassword] = useState("Runner123!");

  async function submit() {
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      Alert.alert("Check your details", "Use a valid email and password.");
      return;
    }
    try {
      await login(email, password);
    } catch (error) {
      Alert.alert("Login failed", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Run the map</Text>
        <Text style={styles.title}>RunGo</Text>
        <Text style={styles.copy}>Claim trails, conquer territory, and move your team across the city.</Text>
      </View>
      <GlassCard>
        <TextInput autoCapitalize="none" keyboardType="email-address" placeholder="Email" placeholderTextColor={colors.muted} style={styles.input} value={email} onChangeText={setEmail} />
        <TextInput secureTextEntry placeholder="Password" placeholderTextColor={colors.muted} style={styles.input} value={password} onChangeText={setPassword} />
        <PrimaryButton label="Log in" onPress={submit} loading={loading} />
        <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkButton}>
          <Text style={styles.link}>Create a runner account</Text>
        </Pressable>
      </GlassCard>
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
  linkButton: { alignItems: "center", marginTop: 14 },
  link: { color: colors.cyan, fontWeight: "700" },
});
