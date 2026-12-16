import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { myAccess } from "@/lib/mail";

// Gler-flipastika og -haus í Reir verk litum
function GlassBar() {
  return (
    <View style={StyleSheet.absoluteFill}>
      <BlurView
        intensity={55}
        tint="light"
        style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.6)" }]}
      />
    </View>
  );
}

// Botnvalmynd appsins. Skilaboð-flipinn sést aðeins hjá þeim sem hafa
// innhólf (hóps-2 hak eða stjórnandi) — aðrir sjá Heim/Tilkynningar/Tíma.
export default function TabsLayout() {
  const [hasMail, setHasMail] = useState(true);
  const [isManager, setIsManager] = useState(false);

  useEffect(() => {
    myAccess()
      .then((a) => {
        setHasMail(a.hasMail);
        setIsManager(a.isManager);
      })
      .catch(() => {});
  }, []);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#2F5F9E",
        tabBarInactiveTintColor: "#9FB3CC",
        tabBarStyle: {
          backgroundColor: "transparent",
          borderTopColor: "rgba(255,255,255,0.75)",
        },
        tabBarBackground: () => <GlassBar />,
        headerTitleStyle: { fontWeight: "700", color: "#2F5F9E" },
        headerTintColor: "#2F5F9E",
        headerStyle: { backgroundColor: "transparent" },
        headerTransparent: false,
        headerBackground: () => <GlassBar />,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: "transparent" },
      }}
    >
      <Tabs.Screen
        name="projects"
        options={{
          title: "Verkefni",
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="construct" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Skilaboð",
          href: hasMail ? "/messages" : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="timesheet"
        options={{
          title: "Tímar",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: "Stjórnun",
          href: isManager ? "/admin" : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="shield-checkmark" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
