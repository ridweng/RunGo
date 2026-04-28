import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { colors } from "../theme/colors";

export function SplashScreen() {
  const { t } = useTranslation();
  return (
    <View style={styles.screen}>
      <View style={styles.mark} />
      <Text style={styles.title}>{t("common.appName")}</Text>
      <Text style={styles.copy}>{t("splash.loadingNetwork")}</Text>
      <ActivityIndicator color={colors.lime} style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: colors.lime,
  },
  title: {
    marginTop: 18,
    fontSize: 42,
    fontWeight: "900",
    color: colors.text,
  },
  copy: {
    marginTop: 6,
    color: colors.muted,
  },
});
