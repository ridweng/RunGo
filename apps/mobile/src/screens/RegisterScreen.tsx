import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { z } from "zod";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import type { RootStackParamList } from "../navigation/types";
import { useAuthStore } from "../state/authStore";
import { colors } from "../theme/colors";

const schema = z.object({
  email: z.string().email(),
  username: z.string().min(3),
  password: z.string().min(10),
  country: z.string().min(2),
  city: z.string().min(2),
});

export function RegisterScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Register">) {
  const register = useAuthStore((state) => state.register);
  const loading = useAuthStore((state) => state.loading);
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    country: "United Kingdom",
    city: "London",
  });

  async function submit() {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      Alert.alert("Check your profile", "All fields are required and passwords need at least 10 characters.");
      return;
    }
    try {
      await register(form);
    } catch (error) {
      Alert.alert("Registration failed", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Create your runner identity</Text>
        <GlassCard>
          {(["email", "username", "password", "country", "city"] as const).map((field) => (
            <TextInput
              key={field}
              autoCapitalize={field === "email" ? "none" : "words"}
              secureTextEntry={field === "password"}
              placeholder={field}
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={form[field]}
              onChangeText={(value) => setForm((current) => ({ ...current, [field]: value }))}
            />
          ))}
          <PrimaryButton label="Join RunGo" onPress={submit} loading={loading} />
          <Pressable onPress={() => navigation.goBack()} style={styles.linkButton}>
            <Text style={styles.link}>I already have an account</Text>
          </Pressable>
        </GlassCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 20 },
  title: { color: colors.text, fontSize: 38, fontWeight: "900", lineHeight: 42 },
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
