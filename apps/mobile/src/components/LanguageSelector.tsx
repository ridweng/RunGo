import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronDown, Globe } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { setAppLanguage, type SupportedLanguage } from "../i18n";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import { colors } from "../theme/colors";

export function LanguageSelector({ compact = false, floating = false }: { compact?: boolean; floating?: boolean }) {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [open, setOpen] = useState(false);
  const current = (i18n.language?.startsWith("es") ? "es" : "en") as SupportedLanguage;

  async function changeLanguage(language: SupportedLanguage) {
    if (language === current) return;
    await setAppLanguage(language);
    if (!user) return;
    try {
      const next = await api.updateMe({ languagePreference: language });
      updateUser(next);
    } catch {
      // Local preference remains applied even if server update fails.
    }
  }

  if (floating) {
    return (
      <View pointerEvents="box-none" style={styles.floatingShell}>
        {open ? (
          <View style={styles.menu}>
            <View style={styles.menuPointer} />
            <Text style={styles.label}>{t("language.switchTitle")}</Text>
            <Option
              active={current === "en"}
              label={t("common.english")}
              onPress={() => {
                void changeLanguage("en");
                setOpen(false);
              }}
            />
            <Option
              active={current === "es"}
              label={t("common.spanish")}
              onPress={() => {
                void changeLanguage("es");
                setOpen(false);
              }}
            />
          </View>
        ) : null}
        <Pressable onPress={() => setOpen((value) => !value)} style={styles.floatingTrigger}>
          <Globe color={colors.muted} size={15} />
          <Text style={styles.floatingTriggerText}>{current.toUpperCase()}</Text>
          <ChevronDown color={colors.muted} size={14} />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <Text style={styles.label}>{t("language.label")}</Text>
      <View style={styles.options}>
        <Option active={current === "en"} label={t("common.english")} onPress={() => void changeLanguage("en")} />
        <Option active={current === "es"} label={t("common.spanish")} onPress={() => void changeLanguage("es")} />
      </View>
    </View>
  );
}

function Option({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.option, active && styles.optionActive]}>
      <Text style={[styles.optionText, active && styles.optionTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, marginTop: 12, marginBottom: 10 },
  compactContainer: { marginTop: 8, marginBottom: 6 },
  label: { color: colors.muted, fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 1.1 },
  options: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(147, 161, 173, 0.22)",
    overflow: "hidden",
    backgroundColor: "rgba(8,10,15,0.38)",
  },
  option: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center" },
  optionActive: { backgroundColor: "rgba(56,232,255,0.12)" },
  optionText: { color: colors.muted, fontWeight: "600" },
  optionTextActive: { color: colors.text },
  floatingTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(147, 161, 173, 0.26)",
    backgroundColor: "rgba(8,10,15,0.62)",
  },
  floatingTriggerText: { color: colors.text, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  floatingShell: {
    position: "absolute",
    right: 20,
    bottom: 20,
    zIndex: 10,
    alignItems: "flex-end",
    gap: 8,
  },
  menu: {
    width: 186,
    gap: 6,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(147, 161, 173, 0.2)",
    backgroundColor: colors.ink,
  },
  menuPointer: {
    position: "absolute",
    right: 18,
    bottom: -6,
    width: 12,
    height: 12,
    transform: [{ rotate: "45deg" }],
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(147, 161, 173, 0.2)",
    backgroundColor: colors.ink,
  },
});
