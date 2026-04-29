import "react-native-gesture-handler";
import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { RootStackParamList } from "./src/navigation/types";
import { useAuthStore } from "./src/state/authStore";
import { colors } from "./src/theme/colors";
import { LoginScreen } from "./src/screens/LoginScreen";
import { MainMapScreen } from "./src/screens/MainMapScreen";
import { ProfileSettingsScreen } from "./src/screens/ProfileSettingsScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { RunSummaryScreen } from "./src/screens/RunSummaryScreen";
import { RunTrackingScreen } from "./src/screens/RunTrackingScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { TeamScreen } from "./src/screens/TeamScreen";
import { TerritoryDetailsScreen } from "./src/screens/TerritoryDetailsScreen";
import { UserStatsScreen } from "./src/screens/UserStatsScreen";
import { initI18n, setAppLanguage } from "./src/i18n";
import { DevGpsSimulatorProvider } from "./src/features/devGps/DevGpsSimulatorProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.ink,
    card: colors.panel,
    text: colors.text,
    border: colors.border,
    primary: colors.lime,
  },
};

export default function App() {
  const user = useAuthStore((state) => state.user);
  const isReady = useAuthStore((state) => state.isReady);
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    void initI18n().then(() => setI18nReady(true));
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!user?.languagePreference) return;
    void setAppLanguage(user.languagePreference);
  }, [user?.languagePreference]);

  if (!isReady || !i18nReady) return <SplashScreen />;

  return (
    <QueryClientProvider client={queryClient}>
      <DevGpsSimulatorProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="light" />
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {user ? (
              <>
                <Stack.Screen name="MainMap" component={MainMapScreen} />
                <Stack.Screen name="RunTracking" component={RunTrackingScreen} />
                <Stack.Screen name="RunSummary" component={RunSummaryScreen} />
                <Stack.Screen name="TerritoryDetails" component={TerritoryDetailsScreen} />
                <Stack.Screen name="Team" component={TeamScreen} />
                <Stack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
                <Stack.Screen name="UserStats" component={UserStatsScreen} />
              </>
            ) : (
              <>
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </DevGpsSimulatorProvider>
    </QueryClientProvider>
  );
}
