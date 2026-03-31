import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;

const isWeb = Platform.OS === "web";
const GOOGLE_CONFIGURED =
  (isWeb && Boolean(GOOGLE_WEB_CLIENT_ID)) ||
  (!isWeb && Platform.OS === "ios" && Boolean(GOOGLE_IOS_CLIENT_ID)) ||
  (!isWeb && Platform.OS === "android" && Boolean(GOOGLE_ANDROID_CLIENT_ID));

export default function LoginScreen() {
  return GOOGLE_CONFIGURED ? <LoginWithGoogle /> : <LoginForm />;
}

function LoginWithGoogle() {
  const Google = require("expo-auth-session/providers/google");
  const WebBrowser = require("expo-web-browser");
  WebBrowser.maybeCompleteAuthSession();

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
  });

  return (
    <LoginForm
      googleRequest={request}
      googleResponse={response}
      promptAsync={promptAsync}
    />
  );
}

interface LoginFormProps {
  googleRequest?: any;
  googleResponse?: any;
  promptAsync?: () => void;
}

function LoginForm({ googleRequest, googleResponse, promptAsync }: LoginFormProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, departments } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dept, setDept] = useState("CSE");
  const [sem, setSem] = useState(1);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showDeptPicker, setShowDeptPicker] = useState(false);

  React.useEffect(() => {
    if (!googleResponse) return;
    if (googleResponse.type === "success") {
      handleGoogleSuccess(googleResponse.authentication?.accessToken ?? "");
    } else if (googleResponse.type === "error") {
      setGoogleLoading(false);
      Alert.alert("Google Sign-In Failed", "Could not sign in with Google. Please try again.");
    } else if (googleResponse.type === "cancel" || googleResponse.type === "dismiss") {
      setGoogleLoading(false);
    }
  }, [googleResponse]);

  const handleGoogleSuccess = async (accessToken: string) => {
    if (!accessToken) {
      setGoogleLoading(false);
      return;
    }
    try {
      const res = await fetch("https://www.googleapis.com/userinfo/v2/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const userInfo = await res.json();
      await login(
        userInfo.email,
        userInfo.name ?? userInfo.email,
        dept,
        sem,
        userInfo.id,
        userInfo.picture ?? null,
      );
      router.replace("/(tabs)/browse");
    } catch {
      Alert.alert("Error", "Failed to get Google profile. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    if (!GOOGLE_CONFIGURED || !promptAsync) {
      Alert.alert(
        "Google Sign-In Not Configured",
        "Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to your environment secrets to enable Google sign-in.",
      );
      return;
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setGoogleLoading(true);
    promptAsync();
  };

  const handleLogin = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert("Missing Info", "Please enter your name and email.");
      return;
    }
    if (!email.includes("@")) {
      Alert.alert("Invalid Email", "Please enter a valid email.");
      return;
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      await login(email.trim(), name.trim(), dept, sem);
      router.replace("/(tabs)/browse");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={[styles.logoWrap, { backgroundColor: colors.accent }]}>
            <Feather name="book-open" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>NoteShare</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            Your college notes marketplace
          </Text>
        </View>

        <View style={styles.form}>
          <Pressable
            style={[styles.googleBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={handleGoogleSignIn}
            disabled={googleLoading || (GOOGLE_CONFIGURED ? !googleRequest : false)}
          >
            <GoogleLogo />
            <Text style={[styles.googleBtnText, { color: colors.foreground }]}>
              {googleLoading ? "Signing in..." : "Continue with Google"}
            </Text>
          </Pressable>

          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>or continue with email</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Get Started</Text>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Full Name</Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
              <Feather name="user" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>College Email</Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
              <Feather name="mail" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={email}
                onChangeText={setEmail}
                placeholder="you@college.edu"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Department</Text>
            <Pressable
              style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.input }]}
              onPress={() => setShowDeptPicker(!showDeptPicker)}
            >
              <Feather name="layers" size={16} color={colors.mutedForeground} />
              <Text style={[styles.input, { color: colors.foreground }]}>{dept}</Text>
              <Feather name={showDeptPicker ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
            </Pressable>
            {showDeptPicker && (
              <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {departments.map((d) => (
                  <Pressable
                    key={d}
                    style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                    onPress={() => { setDept(d); setShowDeptPicker(false); }}
                  >
                    <Text style={[styles.dropdownText, { color: d === dept ? colors.primary : colors.foreground }]}>{d}</Text>
                    {d === dept && <Feather name="check" size={14} color={colors.primary} />}
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Semester</Text>
            <View style={styles.semRow}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <Pressable
                  key={s}
                  style={[
                    styles.semChip,
                    {
                      backgroundColor: sem === s ? colors.primary : colors.input,
                      borderColor: sem === s ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setSem(s)}
                >
                  <Text style={[styles.semText, { color: sem === s ? colors.primaryForeground : colors.foreground }]}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            style={[styles.loginBtn, { backgroundColor: loading ? colors.secondary : colors.primary }]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={[styles.loginBtnText, { color: colors.primaryForeground }]}>
              {loading ? "Signing in..." : "Continue"}
            </Text>
            {!loading && <Feather name="arrow-right" size={18} color={colors.primaryForeground} />}
          </Pressable>

          <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
            By continuing, you agree to share knowledge and respect academic integrity.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GoogleLogo() {
  return (
    <View style={styles.googleLogo}>
      <Text style={styles.googleLogoG}>G</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24 },
  header: { alignItems: "center", marginBottom: 36 },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  appName: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 4 },
  tagline: { fontSize: 14, fontFamily: "Inter_400Regular" },
  form: { gap: 18 },
  googleBtn: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleLogo: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#4285f4",
    alignItems: "center",
    justifyContent: "center",
  },
  googleLogoG: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  googleBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  inputGroup: { gap: 7 },
  label: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  dropdown: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 4,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  dropdownText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  semRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  semChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  semText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  loginBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  loginBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  disclaimer: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17 },
});
