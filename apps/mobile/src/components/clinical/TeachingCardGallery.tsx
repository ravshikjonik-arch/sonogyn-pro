import { Image, StyleSheet, Text, View } from "react-native";

import { getWebAssetBase } from "../../api/chatBackend";

export type TeachingCardGalleryItem = {
  id: string;
  src: string;
  title: string;
  note?: string;
};

/** Учебные карточки. Картинка не ставит диагноз. */
export function TeachingCardGallery({
  title,
  intro,
  cards,
}: {
  title: string;
  intro: string;
  cards: readonly TeachingCardGalleryItem[];
}) {
  const base = getWebAssetBase();

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{intro}</Text>
      {cards.map((card) => {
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
  wrap: { gap: 10, marginBottom: 12 },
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
