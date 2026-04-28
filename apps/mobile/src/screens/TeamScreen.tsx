import { useState } from "react";
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CenterCloseButton } from "../components/CenterCloseButton";
import { api } from "../services/api";
import { useAuthStore } from "../state/authStore";
import type { RootStackParamList } from "../navigation/types";
import { colors } from "../theme/colors";

export function TeamScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const teams = useQuery({ queryKey: ["teams"], queryFn: api.teams });
  const sent = useQuery({ queryKey: ["team-invites", "sent"], queryFn: api.sentTeamInvites });
  const received = useQuery({ queryKey: ["team-invites", "received"], queryFn: api.receivedTeamInvites });
  const [email, setEmail] = useState("");
  const currentTeam = teams.data?.find((team) => team.teamId === user?.teamId);
  const sendInvite = useMutation({
    mutationFn: api.sendTeamInvite,
    onSuccess: async () => {
      setEmail("");
      await queryClient.invalidateQueries({ queryKey: ["team-invites"] });
    },
    onError: (error) => Alert.alert(t("alerts.inviteFailed"), error instanceof Error ? error.message : t("common.tryAgain")),
  });
  const acceptInvite = useMutation({
    mutationFn: api.acceptTeamInvite,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["team-invites"] }),
        queryClient.invalidateQueries({ queryKey: ["teams"] }),
      ]);
    },
  });
  const declineInvite = useMutation({
    mutationFn: api.declineTeamInvite,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["team-invites"] }),
  });

  function submitInvite() {
    if (!email.includes("@")) {
      Alert.alert(t("alerts.invalidInviteEmailTitle"), t("alerts.invalidInviteEmailBody"));
      return;
    }
    sendInvite.mutate(email.trim());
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
      <Text style={styles.eyebrow}>{t("team.eyebrow")}</Text>
      <Text style={styles.title}>{currentTeam?.name ?? t("team.chooseSquad")}</Text>
      <View style={styles.heroCard}>
        <View style={[styles.swatchLarge, { backgroundColor: currentTeam?.color ?? colors.cyan }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.teamName}>{currentTeam ? `${currentTeam.city}, ${currentTeam.country}` : t("team.noActiveTeam")}</Text>
          <Text style={styles.meta}>{t("team.heroCopy")}</Text>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("team.inviteByEmail")}</Text>
        <View style={styles.inviteRow}>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder={t("team.invitePlaceholder")}
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={email}
            onChangeText={setEmail}
          />
          <Pressable style={styles.sendButton} onPress={submitInvite} disabled={sendInvite.isPending}>
            <Text style={styles.sendLabel}>{sendInvite.isPending ? t("team.sending") : t("team.send")}</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("team.receivedInvites")}</Text>
        {(received.data ?? []).filter((invite) => invite.status === "PENDING").length ? (
          (received.data ?? []).filter((invite) => invite.status === "PENDING").map((invite) => (
            <View key={invite.id} style={styles.inviteCard}>
              <Text style={styles.teamName}>{invite.teamName}</Text>
              <Text style={styles.meta}>{t("team.invitedBy", { name: invite.invitedByName, email: invite.invitedEmail })}</Text>
              <View style={styles.actionRow}>
                <Pressable style={styles.acceptButton} onPress={() => acceptInvite.mutate(invite.id)}>
                  <Text style={styles.acceptLabel}>{t("team.accept")}</Text>
                </Pressable>
                <Pressable style={styles.declineButton} onPress={() => declineInvite.mutate(invite.id)}>
                  <Text style={styles.declineLabel}>{t("team.decline")}</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>{t("team.noPendingInvites")}</Text>
        )}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("team.sentInvites")}</Text>
        {(sent.data ?? []).map((invite) => (
          <View key={invite.id} style={styles.inviteCard}>
            <Text style={styles.teamName}>{invite.invitedEmail}</Text>
            <Text style={styles.meta}>{inviteStatusLabel(invite.status, t)} · {new Date(invite.createdAt).toLocaleDateString()}</Text>
          </View>
        ))}
        {sent.data?.length === 0 ? <Text style={styles.empty}>{t("team.noSentInvites")}</Text> : null}
      </View>
      <Text style={styles.sectionTitle}>{t("team.leaderboard")}</Text>
      <FlatList
        scrollEnabled={false}
        data={teams.data ?? []}
        keyExtractor={(item) => item.teamId}
        contentContainerStyle={{ paddingTop: 18, gap: 12 }}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <View style={[styles.swatch, { backgroundColor: item.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.teamName}>{index + 1}. {item.name}</Text>
              <Text style={styles.meta}>{item.city}, {item.country}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.score}>{item.score}</Text>
              <Text style={styles.meta}>{t("team.zones", { count: item.territories })}</Text>
            </View>
          </View>
        )}
      />
      </ScrollView>
      <CenterCloseButton label={t("common.close")} onPress={close} />
    </View>
  );
}

function inviteStatusLabel(status: string, t: (key: string) => string) {
  if (status === "ACCEPTED") return t("team.statusAccepted");
  if (status === "DECLINED") return t("team.statusDeclined");
  if (status === "EXPIRED") return t("team.statusExpired");
  return t("team.statusPending");
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  scroll: { flex: 1 },
  content: { padding: 20, paddingTop: 76, paddingBottom: 112 },
  eyebrow: { color: colors.lime, textTransform: "uppercase", letterSpacing: 2, fontWeight: "900" },
  title: { color: colors.text, fontSize: 34, fontWeight: "900", marginTop: 8 },
  section: { marginTop: 20 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "900", marginBottom: 10 },
  heroCard: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 16,
    marginTop: 18,
  },
  swatchLarge: { width: 52, height: 52, borderRadius: 14 },
  inviteRow: { flexDirection: "row", gap: 10 },
  input: {
    flex: 1,
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: 12,
    backgroundColor: colors.glass,
  },
  sendButton: { minWidth: 78, borderRadius: 10, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  sendLabel: { color: colors.ink, fontWeight: "900" },
  inviteCard: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass, padding: 14, marginBottom: 10 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  acceptButton: { flex: 1, minHeight: 42, borderRadius: 10, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  declineButton: { flex: 1, minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  acceptLabel: { color: colors.ink, fontWeight: "900" },
  declineLabel: { color: colors.text, fontWeight: "900" },
  empty: { color: colors.muted, lineHeight: 21 },
  card: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelSoft,
    padding: 14,
  },
  swatch: { width: 18, height: 44, borderRadius: 4 },
  teamName: { color: colors.text, fontSize: 17, fontWeight: "900" },
  meta: { color: colors.muted, marginTop: 4, fontSize: 12 },
  score: { color: colors.lime, fontSize: 22, fontWeight: "900" },
});
