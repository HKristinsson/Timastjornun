// Litlu táknin í þema appsins (tillaga A): blá útlínutákn á fölbláum hring.
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface Props {
  name: IoniconName;
  /** Þvermál hringsins (sjálfgefið 44) */
  size?: number;
  /** Litur táknsins (sjálfgefið appblár) */
  color?: string;
}

export default function ThemeIcon({ name, size = 44, color = "#558ED2" }: Props) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Ionicons name={name} size={Math.round(size * 0.55)} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: "#DCE9F8",
    alignItems: "center",
    justifyContent: "center",
  },
});
