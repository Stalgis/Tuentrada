import React from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppStackParamList } from "../navigation/types";
import AppHeader from "../components/stitch/AppHeader";
import SurfaceCard from "../components/stitch/SurfaceCard";
import Chip from "../components/stitch/Chip";
import { useAppState } from "../store/appState";
import { useAuth } from "../store/auth";
import { useTranslation } from "../hooks/useTranslation";
import { useAppVersion } from "../hooks/useAppVersion";
import { useAppUpdate } from "../hooks/useAppUpdate";
import { useAnalyticsPreference } from "../hooks/useAnalyticsPreference";
import { getPalette } from "../lib/theme";
import { radius, spacing, typography } from "../lib/design";

const themeOptions: { key: "light" | "dark" | "system"; label: string }[] = [
  { key: "light", label: "Claro" },
  { key: "dark", label: "Oscuro" },
  { key: "system", label: "Sistema" },
];

const SUPPORT_EMAIL = "soportetecnico@tuentrada.com";
const PANEL_URL = "https://panel.tuentrada.com/reportes";

const ProfileScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user, biometricEnabled, disableBiometric, logout } = useAuth();
  const { themePreference, setTheme, theme } = useAppState();
  const { t } = useTranslation();
  const palette = getPalette(theme);
  const appVersion = useAppVersion();
  const update = useAppUpdate();
  const analytics = useAnalyticsPreference();

  const openPanel = async () => {
    try {
      await Linking.openURL(PANEL_URL);
    } catch {
      Alert.alert("No se pudo abrir el panel", PANEL_URL);
    }
  };

  const openMail = async () => {
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
    } catch {
      Alert.alert("No se pudo abrir el correo", `Escribinos a ${SUPPORT_EMAIL}`);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      t("signOutConfirmTitle"),
      t("signOutConfirmMessage"),
      [
        { text: t("signOutConfirmCancel"), style: "cancel" },
        { text: t("signOut"), style: "destructive", onPress: () => { logout(); } },
      ],
    );
  };

  // Estados en los que la tarjeta tiene algo que decir. `checking` y
  // `upToDate` se resuelven con la línea del pie.
  const updateCardBody =
    update.status === "available"
      ? t("updateAvailable")
      : update.status === "downloading"
        ? t("updateDownloading")
        : update.status === "ready"
          ? t("updateReady")
          : update.status === "restarting"
            ? t("updateRestarting")
            : update.status === "error"
              ? t("updateErrorTitle")
              : null;

  const updateActionLabel =
    update.status === "available"
      ? t("updateDownload")
      : update.status === "ready"
        ? t("updateRestart")
        : update.status === "error"
          ? t("updateRetry")
          : null;

  const updateFooterNote =
    update.status === "checking"
      ? t("updateChecking")
      : update.status === "upToDate"
        ? t("updateUpToDate")
        : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing["2xl"] }}>
        <AppHeader title="Perfil" subtitle="Preferencias" avatarInitials={user?.initials} onBackPress={() => navigation.goBack()} />
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md + 2 }}>
          <SurfaceCard>
            <Text style={{ ...typography.heading, color: palette.text }}>
              {user?.name ?? "Dashboard Preview"}
            </Text>
            <Text style={{ fontSize: 14, color: palette.subtext, marginTop: spacing.xs + 2 }}>
              {user?.email ?? "preview@tuentrada.com"}
            </Text>
          </SurfaceCard>

          <SurfaceCard>
            <Text style={{ ...typography.title, color: palette.text }}>Apariencia</Text>
            <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
              Cambiá entre modo claro, oscuro o sistema.
            </Text>
            <View style={{ flexDirection: "row", gap: spacing.sm + 2, marginTop: spacing.base }}>
              {themeOptions.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={themePreference === option.key}
                  onPress={() => setTheme(option.key)}
                />
              ))}
            </View>
          </SurfaceCard>

          <SurfaceCard>
            <Text style={{ ...typography.title, color: palette.text }}>{t("securityTitle")}</Text>
            <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
              {t("securityBody")}
            </Text>
            {biometricEnabled ? (
              <Pressable
                onPress={disableBiometric}
                style={({ pressed }) => ({
                  marginTop: spacing.base,
                  backgroundColor: palette.surfaceMuted,
                  borderRadius: radius.lg,
                  paddingHorizontal: spacing.base,
                  paddingVertical: spacing.md + 2,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ color: palette.text, fontWeight: "700", fontSize: 14 }}>
                  {t("faceIdDisable")}
                </Text>
              </Pressable>
            ) : null}
          </SurfaceCard>

          {analytics.available ? (
            <SurfaceCard>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.base }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ ...typography.title, color: palette.text }}>
                    Compartir datos de uso
                  </Text>
                  <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
                    Nos ayuda a mejorar la app. No incluye montos ni datos personales.
                  </Text>
                </View>
                <Switch
                  value={analytics.enabled ?? false}
                  disabled={analytics.enabled === null}
                  onValueChange={analytics.setEnabled}
                  trackColor={{ true: palette.primary, false: palette.border }}
                  accessibilityLabel="Compartir datos de uso"
                />
              </View>
            </SurfaceCard>
          ) : null}

          <SurfaceCard>
            <Text style={{ ...typography.title, color: palette.text }}>Ayuda</Text>
            <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
              Accedé al panel de reportes o contactá a soporte técnico.
            </Text>
            <View style={{ marginTop: spacing.base, gap: spacing.sm }}>
              <Pressable
                onPress={openPanel}
                accessibilityRole="link"
                style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
              >
                <View style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: palette.surfaceMuted,
                  borderRadius: radius.lg,
                  paddingHorizontal: spacing.base,
                  paddingVertical: spacing.md + 2,
                }}>
                  <Feather name="external-link" size={16} color={palette.primary} />
                  <Text style={{ marginLeft: spacing.sm, color: palette.primary, fontWeight: "700", fontSize: 14 }}>
                    Panel de reportes
                  </Text>
                </View>
              </Pressable>
              <Pressable
                onPress={openMail}
                accessibilityRole="link"
                style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
              >
                <View style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: palette.surfaceMuted,
                  borderRadius: radius.lg,
                  paddingHorizontal: spacing.base,
                  paddingVertical: spacing.md + 2,
                }}>
                  <Feather name="mail" size={16} color={palette.primary} />
                  <Text style={{ marginLeft: spacing.sm, color: palette.primary, fontWeight: "700", fontSize: 14 }}>
                    soportetecnico@tuentrada.com
                  </Text>
                </View>
              </Pressable>
            </View>
          </SurfaceCard>

          {/* La tarjeta aparece sólo cuando hay algo que hacer. Cuando la app
              está al día basta la línea del pie: una tarjeta permanente que
              casi siempre dice "todo bien" es ruido. */}
          {updateCardBody ? (
            <SurfaceCard tone={update.status === "error" ? "base" : "hero"}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm + 2 }}>
                <Feather
                  name={update.status === "error" ? "alert-circle" : "download"}
                  size={18}
                  color={update.status === "error" ? palette.danger : palette.primary}
                />
                <Text style={{ ...typography.label, color: palette.text, flex: 1 }}>
                  {updateCardBody}
                </Text>
              </View>

              {/* También en "ready": si falló el reinicio, la actualización
                  sigue lista y el botón sigue siendo reintentar, pero hay que
                  decir por qué no se aplicó. */}
              {(update.status === "error" || update.status === "ready") && update.error ? (
                <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
                  {update.error.message}
                </Text>
              ) : null}

              {update.status === "downloading" && update.progress != null ? (
                <Text style={{ ...typography.body, color: palette.subtext, marginTop: spacing.xs }}>
                  {`${Math.round(update.progress * 100)}%`}
                </Text>
              ) : null}

              {updateActionLabel ? (
                <Pressable
                  onPress={update.run}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    marginTop: spacing.base,
                    backgroundColor: palette.primary,
                    borderRadius: radius.lg,
                    paddingVertical: spacing.md + 2,
                    alignItems: "center",
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 14 }}>
                    {updateActionLabel}
                  </Text>
                </Pressable>
              ) : (
                <ActivityIndicator color={palette.primary} style={{ marginTop: spacing.base }} />
              )}
            </SurfaceCard>
          ) : null}

          <Pressable
            onPress={handleSignOut}
            style={{
              backgroundColor: palette.danger,
              borderRadius: radius.pill,
              paddingVertical: spacing.base,
              alignItems: "center",
              marginTop: spacing.xs + 2,
            }}
          >
            <Text style={{ color: "#ffffff", fontWeight: "800", fontSize: 15 }}>{t("signOut")}</Text>
          </Pressable>

          <Text
            accessibilityRole="text"
            style={{
              ...typography.caption,
              color: palette.subtext,
              textAlign: "center",
              marginTop: spacing.sm,
            }}
          >
            {`${t("appVersionLabel")} ${appVersion}`}
          </Text>

          {updateFooterNote ? (
            <Text
              style={{
                ...typography.caption,
                color: palette.subtext,
                textAlign: "center",
                marginTop: spacing.xs,
              }}
            >
              {updateFooterNote}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;
