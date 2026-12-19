import { UTERUS_TEACHING_GALLERY } from "@repo/clinical-reference";
import { Image, StyleSheet, Text, View } from "react-native";

import { getWebAssetBase } from "../../api/chatBackend";

/** Учебные карточки эндометрия. Оценку считает калькулятор, не картинка. */
export function EndometriumTeachingGallery() {
  const base = getWebAssetBase();

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Матка и эндометрий</Text>
      <Text style={styles.note}>
        Учебные картинки для сравнения. Оценку эндометрия считает калькулятор по введённым признакам, не по картинке. Не
        является диагнозом. Интерпретацию выполняет лечащий специалист.
      </Text>
      {UTERUS_TEACHING_GALLERY.map((card) => {
        const uri = base ? `${base}${card.src}` : null;
        return (
          <View key={card.id} style={styles.card}>
            <Text style={styles.cardTitle}>{card.title}</Text>
            {card.note ? <Text style={styles.note}>{card.note}</Text> : null}
            {uri ? (
              <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityLabel={card.title} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  note: { fontSize: 12, lineHeight: 17, color: "#475569" },
  card: {
    gap: 6,
    padding: 10,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  image: { width: "100%", height: 220, borderRadius: 12, backgroundColor: "#0f172a" },
});
