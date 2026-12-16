// Tímaskráningar félagsins fyrir stjórnendur: nýjustu færslur með stöðusíu.
import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";

interface Entry {
  id: string;
  employee_name: string;
  project_no: string;
  project_name: string;
  task_no: string | null;
  task_name: string | null;
  check_in_at: string;
  check_out_at: string | null;
  worked_hours: number | null;
  status: string;
}

const STATUS: Record<string, { label: string; color: string }> = {
  active: { label: "Virk", color: "#16a34a" },
  pending: { label: "Í bið", color: "#d97706" },
  approved: { label: "Samþykkt", color: "#558ED2" },
  rejected: { label: "Hafnað", color: "#dc2626" },
};

type Filter = "all" | "active" | "pending" | "approved";

export default function AdminTimes() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    let q = supabase
      .from("v_time_entries")
      .select(
        "id, employee_name, project_no, project_name, task_no, task_name, check_in_at, check_out_at, worked_hours, status"
      )
      .order("check_in_at", { ascending: false })
      .limit(100);
    if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setEntries((data as Entry[]) ?? []);
    setLoading(false);
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function review(e: Entry, decision: "approved" | "rejected") {
    const { error } = await supabase.rpc("review_time_entry", {
      p_time_entry_id: e.id,
      p_decision: decision,
      p_reason: null,
    });
    if (error) {
      Alert.alert("Villa", error.message);
      return;
    }
    load();
  }

  const chips: { key: Filter; label: string }[] = [
    { key: "all", label: "Allt" },
    { key: "active", label: "Virkar" },
    { key: "pending", label: "Í bið" },
    { key: "approved", label: "Samþykktar" },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.chips}>
        {chips.map((c) => (
          <TouchableOpacity
            key={c.key}
            style={[styles.chip, filter === c.key && styles.chipActive]}
            onPress={() => setFilter(c.key)}
          >
            <Text style={[styles.chipText, filter === c.key && styles.chipTextActive]}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        contentContainerStyle={{ padding: 16, paddingTop: 4 }}
        ListEmptyComponent={
          !loading ? <Text style={styles.muted}>Engar skráningar.</Text> : null
        }
        renderItem={({ item }) => {
          const s = STATUS[item.status] ?? { label: item.status, color: "#6B7C93" };
          return (
            <View style={styles.rowWrap}>
            <View style={styles.row}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name}>{item.employee_name}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {item.project_no} {item.project_name}
                  {item.task_no ? ` ↳ ${item.task_no} ${item.task_name}` : ""}
                </Text>
                <Text style={styles.date}>
                  {new Date(item.check_in_at).toLocaleDateString("is-IS", {
                    day: "numeric",
                    month: "short",
                  })}{" "}
                  {new Date(item.check_in_at).toLocaleTimeString("is-IS", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {item.check_out_at
                    ? `–${new Date(item.check_out_at).toLocaleTimeString("is-IS", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : " → virk"}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.hours}>
                  {item.worked_hours != null ? `${item.worked_hours} klst` : "—"}
                </Text>
                <Text style={[styles.status, { color: s.color }]}>{s.label}</Text>
              </View>
            </View>
            {item.status === "pending" && (
              <View style={styles.reviewRow}>
                <TouchableOpacity
                  style={styles.approveButton}
                  onPress={() => review(item, "approved")}
                >
                  <Ionicons name="checkmark" size={15} color="#fff" />
                  <Text style={styles.approveText}>Samþykkja</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.rejectButton}
                  onPress={() => review(item, "rejected")}
                >
                  <Ionicons name="close" size={15} color="#dc2626" />
                  <Text style={styles.rejectText}>Hafna</Text>
                </TouchableOpacity>
              </View>
            )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#EEF4FB" },
  chips: { flexDirection: "row", gap: 8, padding: 16, paddingBottom: 10 },
  chip: {
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.82)",
    borderWidth: 1,
    borderColor: "#D7E4F4",
  },
  chipActive: { backgroundColor: "#558ED2", borderColor: "#558ED2" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#6B7C93" },
  chipTextActive: { color: "#fff" },
  muted: { color: "#9FB3CC", textAlign: "center", marginTop: 40 },
  rowWrap: {
    backgroundColor: "rgba(255,255,255,0.82)",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  row: { flexDirection: "row", gap: 10 },
  reviewRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  approveButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#16a34a",
    borderRadius: 9,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  approveText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  rejectButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 9,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.82)",
  },
  rejectText: { color: "#dc2626", fontWeight: "700", fontSize: 13 },
  name: { fontSize: 15, fontWeight: "600", color: "#2F5F9E" },
  sub: { fontSize: 13, color: "#6B7C93", marginTop: 1 },
  date: { fontSize: 12, color: "#9FB3CC", marginTop: 3 },
  hours: { fontSize: 15, fontWeight: "700", color: "#2F5F9E" },
  status: { fontSize: 12, fontWeight: "600", marginTop: 3 },
});
