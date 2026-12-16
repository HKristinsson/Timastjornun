import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import GradientBg from "@/components/GradientBg";

// MVP: netfang + lykilorð til prófunar.
// Framtíð (skv. hönnun): OTP á síma við nýskráningu + PIN daglega.
export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError("Innskráning mistókst. Athugaðu netfang og lykilorð.");
      return;
    }
    router.replace("/projects");
  }

  return (
    <GradientBg>
    <View style={styles.container}>
      <Text style={styles.logo}>Tímaverk</Text>
      <Text style={styles.subtitle}>Innskráning starfsmanns</Text>
      <View style={styles.card}>

      <TextInput
        style={styles.input}
        placeholder="Netfang"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Lykilorð"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.button} onPress={signIn} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Innskrá</Text>
        )}
      </TouchableOpacity>
      </View>
    </View>
    </GradientBg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  card: {
    backgroundColor: "rgba(255,255,255,0.65)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    padding: 20,
    shadowColor: "#2F5F9E",
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  logo: { fontSize: 28, fontWeight: "700", color: "#558ED2", textAlign: "center" },
  subtitle: { fontSize: 14, color: "#6B7C93", textAlign: "center", marginBottom: 28 },
  input: {
    backgroundColor: "rgba(255,255,255,0.82)",
    borderWidth: 1,
    borderColor: "#BDD5F0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#558ED2",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  error: { color: "#dc2626", marginBottom: 12, textAlign: "center" },
});
