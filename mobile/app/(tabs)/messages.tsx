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
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Swipeable } from "react-native-gesture-handler";
import GradientBg from "@/components/GradientBg";
import {
  listInbox,
  listSent,
  deleteMessage,
  deleteSentMessage,
  deleteMessagesMany,
  deleteSentMany,
  markRead,
  markUnread,
  type InboundMessage,
  type OutboundMessage,
} from "@/lib/mail";

const STATUS: Record<string, string> = {
  sent: "Afhent",
  mock_sent: "Í bið (ytra)",
  queued: "Í bið",
  failed: "Mistókst",
};

function when(ts: string): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("is-IS", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("is-IS", { day: "numeric", month: "short" });
}

export default function Messages() {
  const router = useRouter();
  const [box, setBox] = useState<"inbox" | "sent">("inbox");
  const [inbox, setInbox] = useState<InboundMessage[]>([]);
  const [sent, setSent] = useState<OutboundMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [i, s] = await Promise.all([listInbox(), listSent()]);
    setInbox(i);
    setSent(s);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setSelecting(false);
      setSelected([]);
      load();
    }, [load])
  );

  const unread = inbox.filter((m) => !m.read_at).length;

  function switchBox(b: "inbox" | "sent") {
    setBox(b);
    setSelecting(false);
    setSelected([]);
  }

  function toggleSelected(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function startSelect(id?: string) {
    setSelecting(true);
    if (id) setSelected([id]);
  }

  function deleteSelected() {
    if (selected.length === 0) return;
    Alert.alert(
      "Eyða skeytum",
      `Eyða ${selected.length} skeyti${selected.length === 1 ? "" : "um"} úr ${
        box === "inbox" ? "innhólfinu" : "úthólfinu"
      } þínu?`,
      [
        { text: "Hætta við", style: "cancel" },
        {
          text: "Eyða",
          style: "destructive",
          onPress: async () => {
            try {
              if (box === "inbox") await deleteMessagesMany(selected);
              else await deleteSentMany(selected);
              setSelecting(false);
              setSelected([]);
              load();
            } catch (e) {
              Alert.alert("Villa", e instanceof Error ? e.message : "Tókst ekki að eyða.");
            }
          },
        },
      ]
    );
  }

  function Checkbox({ on }: { on: boolean }) {
    return (
      <View style={[styles.checkbox, on && styles.checkboxOn]}>
        {on && <Text style={styles.checkmark}>✓</Text>}
      </View>
    );
  }

  // Swipe til vinstri = eyða; swipe til hægri = merkja lesið/ólesið
  async function swipeDelete(id: string, isSent: boolean) {
    try {
      if (isSent) await deleteSentMessage(id);
      else await deleteMessage(id);
      if (isSent) setSent((arr) => arr.filter((m) => m.id !== id));
      else setInbox((arr) => arr.filter((m) => m.id !== id));
    } catch (e) {
      Alert.alert("Villa", e instanceof Error ? e.message : "Tókst ekki að eyða.");
    }
  }

  async function swipeToggleRead(m: InboundMessage) {
    try {
      if (m.read_at) {
        await markUnread(m.id);
        setInbox((arr) =>
          arr.map((x) => (x.id === m.id ? { ...x, read_at: null } : x))
        );
      } else {
        await markRead(m.id);
        setInbox((arr) =>
          arr.map((x) =>
            x.id === m.id ? { ...x, read_at: new Date().toISOString() } : x
          )
        );
      }
    } catch {
      // þögult — næsta uppfærsla leiðréttir
    }
  }

  function DeleteAction() {
    return (
      <View style={styles.swipeDelete}>
        <Ionicons name="trash" size={19} color="#fff" />
        <Text style={styles.swipeText}>Eyða</Text>
      </View>
    );
  }

  function ReadAction({ read }: { read: boolean }) {
    return (
      <View style={styles.swipeRead}>
        <Ionicons name={read ? "mail-unread" : "mail-open"} size={19} color="#fff" />
        <Text style={styles.swipeText}>{read ? "Ólesið" : "Lesið"}</Text>
      </View>
    );
  }

  return (
    <GradientBg>
    <View style={styles.container}>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, box === "inbox" && styles.tabActive]}
          onPress={() => switchBox("inbox")}
        >
          <Text style={[styles.tabText, box === "inbox" && styles.tabTextActive]}>
            Innhólf{unread ? ` (${unread})` : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, box === "sent" && styles.tabActive]}
          onPress={() => switchBox("sent")}
        >
          <Text style={[styles.tabText, box === "sent" && styles.tabTextActive]}>
            Sent
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.selectRow}>
        <Text style={styles.selectHint}>
          {selecting
            ? `${selected.length} valin`
            : "Haltu inni skeyti (eða ýttu á Velja) til að eyða mörgum"}
        </Text>
        <TouchableOpacity
          onPress={() => {
            if (selecting) {
              setSelecting(false);
              setSelected([]);
            } else {
              startSelect();
            }
          }}
        >
          <Text style={styles.selectToggle}>{selecting ? "Hætta við" : "Velja"}</Text>
        </TouchableOpacity>
      </View>

      {box === "inbox" ? (
        <FlatList
          data={inbox}
          keyExtractor={(m) => m.id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          ListEmptyComponent={
            !loading ? <Text style={styles.muted}>Innhólfið er tómt.</Text> : null
          }
          renderItem={({ item }) => (
            <Swipeable
              enabled={!selecting}
              overshootLeft={false}
              overshootRight={false}
              renderRightActions={() => <DeleteAction />}
              renderLeftActions={() => <ReadAction read={!!item.read_at} />}
              onSwipeableOpen={(direction, swipeable) => {
                swipeable.close();
                if (direction === "right") swipeDelete(item.id, false);
                else swipeToggleRead(item);
              }}
            >
              <TouchableOpacity
                style={styles.row}
                onPress={() =>
                  selecting ? toggleSelected(item.id) : router.push(`/message/${item.id}`)
                }
                onLongPress={() => !selecting && startSelect(item.id)}
              >
                {selecting && <Checkbox on={selected.includes(item.id)} />}
                {!item.read_at && !selecting && <View style={styles.dot} />}
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text
                      style={[styles.sender, !item.read_at && styles.bold]}
                      numberOfLines={1}
                    >
                      {item.sender_name || item.sender_email}
                    </Text>
                    <Text style={styles.time}>{when(item.received_at)}</Text>
                  </View>
                  <Text style={styles.subject} numberOfLines={1}>
                    {item.is_starred ? "★ " : ""}
                    {item.subject || "(ekkert efni)"}
                  </Text>
                </View>
              </TouchableOpacity>
            </Swipeable>
          )}
        />
      ) : (
        <FlatList
          data={sent}
          keyExtractor={(m) => m.id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          ListEmptyComponent={
            !loading ? <Text style={styles.muted}>Engin send skeyti.</Text> : null
          }
          renderItem={({ item }) => (
            <Swipeable
              enabled={!selecting}
              overshootRight={false}
              renderRightActions={() => <DeleteAction />}
              onSwipeableOpen={(direction, swipeable) => {
                swipeable.close();
                if (direction === "right") swipeDelete(item.id, true);
              }}
            >
              <TouchableOpacity
                style={styles.row}
                onPress={() => selecting && toggleSelected(item.id)}
                onLongPress={() => !selecting && startSelect(item.id)}
              >
                {selecting && <Checkbox on={selected.includes(item.id)} />}
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={styles.sender} numberOfLines={1}>
                      Til: {item.to_email}
                    </Text>
                    <Text style={styles.time}>{when(item.created_at)}</Text>
                  </View>
                  <Text style={styles.subject} numberOfLines={1}>
                    {item.subject || "(ekkert efni)"}
                  </Text>
                  <Text style={styles.status}>{STATUS[item.status] ?? item.status}</Text>
                </View>
              </TouchableOpacity>
            </Swipeable>
          )}
        />
      )}

      {selecting ? (
        <TouchableOpacity
          style={[styles.deleteBar, selected.length === 0 && styles.disabled]}
          disabled={selected.length === 0}
          onPress={deleteSelected}
        >
          <Ionicons name="trash" size={17} color="#fff" />
          <Text style={styles.deleteBarText}>Eyða völdum ({selected.length})</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.fab} onPress={() => router.push("/compose")}>
          <Ionicons name="add" size={19} color="#fff" />
          <Text style={styles.fabText}>Nýtt skeyti</Text>
        </TouchableOpacity>
      )}
    </View>
    </GradientBg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  tabs: { flexDirection: "row", margin: 16, marginBottom: 8, backgroundColor: "#D7E4F4", borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center" },
  tabActive: { backgroundColor: "rgba(255,255,255,0.82)" },
  tabText: { fontWeight: "600", color: "#6B7C93" },
  tabTextActive: { color: "#2F5F9E" },
  selectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 8,
  },
  selectHint: { fontSize: 12, color: "#9FB3CC", flex: 1 },
  swipeDelete: {
    backgroundColor: "#dc2626",
    justifyContent: "center",
    alignItems: "center",
    gap: 3,
    width: 96,
    marginRight: 16,
    marginBottom: 8,
    borderRadius: 14,
  },
  swipeRead: {
    backgroundColor: "#558ED2",
    justifyContent: "center",
    alignItems: "center",
    gap: 3,
    width: 96,
    marginLeft: 16,
    marginBottom: 8,
    borderRadius: 14,
  },
  swipeText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  selectToggle: { color: "#558ED2", fontWeight: "700", fontSize: 14, marginLeft: 8 },
  muted: { color: "#9FB3CC", textAlign: "center", marginTop: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#558ED2" },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#BDD5F0",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.82)",
  },
  checkboxOn: { backgroundColor: "#dc2626", borderColor: "#dc2626" },
  checkmark: { color: "#fff", fontWeight: "800", fontSize: 13 },
  rowBody: { flex: 1, minWidth: 0 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  sender: { flex: 1, fontSize: 15, color: "#4F4C4C" },
  bold: { fontWeight: "700", color: "#2F5F9E" },
  time: { fontSize: 12, color: "#9FB3CC" },
  subject: { marginTop: 2, fontSize: 14, color: "#6B7C93" },
  status: { marginTop: 4, fontSize: 12, color: "#9FB3CC" },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    backgroundColor: "#558ED2",
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  deleteBar: {
    position: "absolute",
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: "#dc2626",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  deleteBarText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.5 },
});
