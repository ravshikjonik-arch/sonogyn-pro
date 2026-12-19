import { getOradsResultTeachingCard, type OradsTreePathStep, type OradsTreeResult } from "@repo/orads-us";
import { Image, StyleSheet, Text, View } from "react-native";

import { getWebAssetBase } from "../../api/chatBackend";

type Props = {
  path: readonly OradsTreePathStep[];
  result: OradsTreeResult;
  rationale: string;
  management: string;
};

/** Учебная карточка выбранного образования рядом с итогом калькулятора. */
export default function OradsResultTeachingCard({ path, result, rationale, management }: Props) {
  const card = getOradsResultTeachingCard(path, result);
  if (!card) return null;

  const base = getWebAssetBase();
  const uri = base ? `${base}${card.src}` : null;
  const categoryDiffers = card.typicalCategory !== null && card.typicalCategory !== result.categoryNumber;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{card.title}</Text>
      <Text style={styles.body}>
        Итог калькулятора: {result.category}. {rationale} {management}
      </Text>
      {categoryDiffers ? (
        <Text style={styles.note}>
          На учебной карточке показан типичный вариант. Категорию для этого случая посчитал калькулятор по вашим ответам.
        </Text>
      ) : null}
      <Text style={styles.note}>
        Картинка учебная, не снимок пациентки. Категорию O-RADS считает калькулятор по признакам, не по картинке. Не
        является диагнозом. Интерпретацию выполняет лечащий специалист.
      </Text>
      {uri ? <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityLabel={card.title} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 16, gap: 6 },
  title: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  body: { fontSize: 13, lineHeight: 18, color: "#0f172a" },
  note: { fontSize: 12, lineHeight: 17, color: "#475569" },
  image: { width: "100%", height: 280, marginTop: 4, borderRadius: 12, backgroundColor: "#0f172a" },
});
