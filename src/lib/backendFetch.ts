import Constants from "expo-constants";
import { Platform } from "react-native";
import { buildUserAgent, withUserAgent } from "./userAgent";

// Se arma una sola vez: ni la versión ni la plataforma cambian en runtime.
const USER_AGENT = buildUserAgent(Constants.expoConfig?.version, Platform.OS);

export const backendFetch = async (
  url: string,
  init: RequestInit = {},
): Promise<Response> => fetch(url, withUserAgent(init, USER_AGENT));
