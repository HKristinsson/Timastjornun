// Bakgrunnur appsins í Reir verk litum: mjúkur blár halli sem gler-spjöldin
// (hálfgegnsæ hvít spjöld með ljósum ramma) sitja ofan á.
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, ViewStyle } from "react-native";

export default function GradientBg({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <LinearGradient
      colors={["#CFE2F6", "#EAF2FB", "#F8FBFE"]}
      locations={[0, 0.45, 1]}
      style={[styles.fill, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
