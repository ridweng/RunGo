import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ExpoLocalization from "expo-localization";
import * as Location from "expo-location";

export type SupportedLanguage = "en" | "es";
export const LANGUAGE_STORAGE_KEY = "rungo.language";

const SPANISH_COUNTRIES = new Set([
  "AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "SV", "GQ", "GT", "HN", "MX", "NI", "PA", "PY", "PE", "PR", "ES", "UY", "VE",
]);

const ENGLISH_COUNTRIES = new Set([
  "US", "GB", "CA", "AU", "NZ", "IE", "ZA", "IN", "SG", "PH", "NG", "KE", "JM", "TT",
]);

export function languageFromDeviceLocale(locale: string | null | undefined): SupportedLanguage {
  if (!locale) return "en";
  const normalized = locale.toLowerCase();
  if (normalized.startsWith("es")) return "es";
  if (normalized.startsWith("en")) return "en";
  return "en";
}

export function languageFromCountryCode(countryCode: string | null | undefined): SupportedLanguage {
  if (!countryCode) return "en";
  const normalized = countryCode.toUpperCase();
  if (SPANISH_COUNTRIES.has(normalized)) return "es";
  if (ENGLISH_COUNTRIES.has(normalized)) return "en";
  return "en";
}

export function sanitizeLanguagePreference(value: string | null | undefined): SupportedLanguage | null {
  if (value === "en" || value === "es") return value;
  return null;
}

async function detectLanguageFromGps(timeoutMs: number): Promise<SupportedLanguage | null> {
  const detection = (async () => {
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== "granted") return null;
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
    const [geo] = await Location.reverseGeocodeAsync({
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
    });
    return languageFromCountryCode(geo?.isoCountryCode ?? null);
  })();

  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  return Promise.race([detection, timeout]);
}

export async function detectInitialLanguage(): Promise<SupportedLanguage> {
  const saved = sanitizeLanguagePreference(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY));
  if (saved) return saved;

  const gpsLanguage = await detectLanguageFromGps(1200);
  if (gpsLanguage) return gpsLanguage;

  const deviceLocale = ExpoLocalization.getLocales()?.[0]?.languageTag ?? null;
  return languageFromDeviceLocale(deviceLocale);
}

export async function saveLanguagePreference(language: SupportedLanguage): Promise<void> {
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}
