import { useCallback, useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { branding } from "../../config/branding";
import { webAppUrl } from "../../lib/clinical-tools/openClinicalTool";

type LexiconResponse =
  | { found: false; query: string }
  | {
      found: true;
      topic?: string;
      excerpt: string;
      citation?: string | { organization?: string; document?: string };
      disclaimer?: string;
    };

type Props = {
  query: string;
  accessibilityLabel?: string;
};

/** Кнопка «i» — краткая справка с prod web API (лексикон). */
export function LexiconTermHint({ query, accessibilityLabel = "Справка по термину" }: Props) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LexiconResponse | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${webAppUrl("/api/ai/lexicon/term")}?q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (!res.ok) {
        setError("Не удалось загрузить справку");
        return;
      }
      setData((await res.json()) as LexiconResponse);
    } catch {
      setError("Сеть недоступна");
    } finally {
      setLoading(false);
    }
  }, [query]);

  function open() {
    setVisible(true);
    void load();
  }

  function close() {
    setVisible(false);
  }

  const citationText =
    data && data.found && data.citation
      ? typeof data.citation === "string"
        ? data.citation
        : [data.citation.organization, data.citation.document].filter(Boolean).join(" · ")
      : null;

  return (
    <>
      <Pressable
        onPress={open}
        hitSlop={10}
        style={styles.iconBtn}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <Text style={styles.iconText}>i</Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType={reduceMotion ? "none" : "slide"}
        transparent
        accessibilityViewIsModal
        onRequestClose={close}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{accessibilityLabel}</Text>
            <Text style={styles.sheetSub}>Единый лексикон · справочно</Text>
            {loading ? <ActivityIndicator style={styles.spinner} /> : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {!loading && !error && data && !data.found ? (
              <Text style={styles.muted}>Термин не найден.</Text>
            ) : null}
            {!loading && !error && data && data.found ? (
              <View style={styles.body}>
                {data.topic ? <Text style={styles.topic}>{data.topic}</Text> : null}
                <Text style={styles.excerpt}>{data.excerpt}</Text>
                {citationText ? <Text style={styles.cite}>{citationText}</Text> : null}
                {data.disclaimer ? <Text style={styles.disclaimer}>{data.disclaimer}</Text> : null}
              </View>
            ) : null}
            <Pressable style={styles.closeBtn} onPress={close} accessibilityRole="button">
              <Text style={styles.closeBtnText}>Закрыть</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const c = branding.colors;

const styles = StyleSheet.create({
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.bannerBorder,
  },
  iconText: {
    fontSize: 14,
    fontWeight: "700",
    color: c.primary,
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 32,
    maxHeight: "70%",
  },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: c.text },
  sheetSub: { fontSize: 11, color: c.textSecondary, marginTop: 4, marginBottom: 12 },
  spinner: { marginVertical: 16 },
  error: { color: "#b91c1c", fontSize: 14 },
  muted: { color: "#64748b", fontSize: 14 },
  body: { gap: 8 },
  topic: { fontSize: 12, fontWeight: "700", color: c.primary },
  excerpt: { fontSize: 14, lineHeight: 20, color: c.text },
  cite: { fontSize: 11, color: c.textSecondary },
  disclaimer: { fontSize: 11, fontStyle: "italic", color: c.textSecondary },
  closeBtn: {
    marginTop: 16,
    backgroundColor: c.primary,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  closeBtnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
});