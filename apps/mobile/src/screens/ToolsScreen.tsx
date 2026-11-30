import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GuidelinesTabScreen from "../modules/clinicalGuidelines/screens/GuidelinesTabScreen";
import { ReferenceHubPanel } from "./reference/ReferenceHubPanel";
import {
  CLINICAL_TOOLS,
  TOOL_CATEGORY_LABELS,
  type ClinicalTool,
  type DoctorRole,
  type ToolCategory,
} from "@repo/clinical-tools";

import {
  MiniUltrasoundPreview,
  OrganMedicalIllustration,
  type OrganIllustrationVariant,
} from "../components/calculators/OrganMedicalIllustration";
import { ClinicalToolSearchBar, PinnedToolsRow } from "../components/clinical/ClinicalToolSearch";
import { loadDoctorRole, loadRecentToolActions, resolvePinnedIds } from "../lib/doctorWorkspacePrefs";
import type { MobileToolAction } from "@repo/clinical-tools";
import { openClinicalToolAction, openWebPath } from "../lib/clinical-tools/openClinicalTool";
import type { MainTabParamList, RootStackParamList } from "../navigation/paramLists";

export type ToolsTabScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, "ToolsTab">,
  NativeStackScreenProps<RootStackParamList>
>;

const CATEGORY_ORDER: ToolCategory[] = [
  "ovary",
  "uterus",
  "breast",
  "thyroid",
  "lymph",
  "pregnancy",
  "pelvic",
  "assistant",
];

const ART_BY_CATEGORY: Partial<Record<ToolCategory, OrganIllustrationVariant>> = {
  ovary: "ovary",
  uterus: "uterus",
  breast: "breast",
  thyroid: "thyroid",
  lymph: "lymph",
  pregnancy: "prenatal",
  pelvic: "prolapse",
};

function ToolCard({
  tool,
  width,
  onPress,
}: {
  tool: ClinicalTool;
  width: number;
  onPress: () => void;
}) {
  const art = ART_BY_CATEGORY[tool.category] ?? "uterus";
  return (
    <Pressable style={[styles.card, { width }]} onPress={onPress}>
      <View style={styles.artZone}>
        <OrganMedicalIllustration variant={art} width={width} height={90} />
        <View style={styles.usBadge}>
          <MiniUltrasoundPreview size={36} />
        </View>
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>
        {tool.title}
      </Text>
      <Text style={styles.cardSub} numberOfLines={2}>
        {tool.subtitle}
      </Text>
    </Pressable>
  );
}

type ToolsPanel = "calculators" | "reference";

function ToolsPanelSwitch({
  panel,
  onChange,
}: {
  panel: ToolsPanel;
  onChange: (next: ToolsPanel) => void;
}) {
  return (
    <View style={styles.panelRow}>
      <Pressable
        style={[styles.panelChip, panel === "calculators" && styles.panelChipActive]}
        onPress={() => onChange("calculators")}
        accessibilityRole="button"
        accessibilityState={{ selected: panel === "calculators" }}
      >
        <Text style={[styles.panelChipText, panel === "calculators" && styles.panelChipTextActive]}>
          Калькуляторы
        </Text>
      </Pressable>
      <Pressable
        style={[styles.panelChip, panel === "reference" && styles.panelChipActive]}
        onPress={() => onChange("reference")}
        accessibilityRole="button"
        accessibilityState={{ selected: panel === "reference" }}
      >
        <Text style={[styles.panelChipText, panel === "reference" && styles.panelChipTextActive]}>
          Справочник
        </Text>
      </Pressable>
    </View>
  );
}

export default function ToolsScreen({ navigation, route }: ToolsTabScreenProps) {
  const panel: ToolsPanel = route.params?.panel ?? "calculators";
  const referenceSection = route.params?.referenceSection;

  const { width: winW } = useWindowDimensions();
  const colW = Math.floor((winW - 32 - 14) / 2);
  const [role, setRole] = useState<DoctorRole | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  const [recent, setRecent] = useState<MobileToolAction[]>([]);

  useEffect(() => {
    void loadDoctorRole().then((r) => {
      setRole(r);
      void resolvePinnedIds(r).then(setPins);
    });
    void loadRecentToolActions().then(setRecent);
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener("focus", () => {
      void loadRecentToolActions().then(setRecent);
    });
    return unsub;
  }, [navigation]);

  const byCategory = useMemo(() => {
    const map = new Map<ToolCategory, ClinicalTool[]>();
    for (const t of CLINICAL_TOOLS) {
      if (t.category === "community" || t.category === "reference") continue;
      if (role && !t.roles.includes(role)) continue;
      const list = map.get(t.category) ?? [];
      list.push(t);
      map.set(t.category, list);
    }
    return CATEGORY_ORDER.filter((c) => map.has(c)).map((c) => ({
      category: c,
      tools: map.get(c)!,
    }));
  }, [role]);

  const backToSections = () => {
    navigation.setParams({ panel: undefined, referenceSection: undefined });
  };

  const setPanel = (next: ToolsPanel) => {
    navigation.setParams({
      panel: next,
      referenceSection: next === "reference" ? referenceSection : undefined,
    });
  };

  if (panel === "reference" && referenceSection === "guidelines") {
    return (
      <View style={{ flex: 1 }}>
        <Pressable style={styles.backBar} onPress={backToSections}>
          <Text style={styles.backBarText}>← Разделы</Text>
        </Pressable>
        <GuidelinesTabScreen navigation={navigation} route={route as never} />
      </View>
    );
  }

  if (panel === "reference") {
    return (
      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <View style={styles.header}>
          <Pressable onPress={backToSections}>
            <Text style={styles.backBarText}>← Разделы</Text>
          </Pressable>
          <Text style={styles.kicker}>Инструменты</Text>
          <Text style={styles.title}>Справочник</Text>
          <ToolsPanelSwitch panel={panel} onChange={setPanel} />
        </View>
        <ReferenceHubPanel navigation={navigation} embedded />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <View style={styles.header}>
          <Pressable onPress={backToSections}>
            <Text style={styles.backBarText}>← Разделы</Text>
          </Pressable>
          <Text style={styles.kicker}>Приём · УЗИ</Text>
          <Text style={styles.title}>Инструменты</Text>
        <Text style={styles.sub}>Калькуляторы · O-RADS · поиск по синонимам</Text>
        <ToolsPanelSwitch panel={panel} onChange={setPanel} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.domainRow}>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "ambulatory_intake")}>
            <Text style={styles.domainChipText}>Чек-лист</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "orads_hub")}>
            <Text style={styles.domainChipText}>O-RADS US</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "fmf_hub")}>
            <Text style={styles.domainChipText}>FMF</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "acr_rads_hub")}>
            <Text style={styles.domainChipText}>ACR RADS</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "figo_uterus_hub")}>
            <Text style={styles.domainChipText}>FIGO</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "consensus_hub")}>
            <Text style={styles.domainChipText}>Стандарты</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "isuog_ob_hub")}>
            <Text style={styles.domainChipText}>ISUOG</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "gyn_us_morphology_hub")}>
            <Text style={styles.domainChipText}>Гин морф.</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => void openWebPath("/tools/pharmacy")}>
            <Text style={styles.domainChipText}>Аптека</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "contraception_hub")}>
            <Text style={styles.domainChipText}>MEC</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => void openWebPath("/tools/calc/ob")}>
            <Text style={styles.domainChipText}>Кальк. Б</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => void openWebPath("/tools/calc/gyn")}>
            <Text style={styles.domainChipText}>Кальк. гин.</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => void openWebPath("/tools/obstetrics")}>
            <Text style={styles.domainChipText}>Акушерство</Text>
          </Pressable>
          <Pressable
            style={styles.domainChip}
            onPress={() =>
              navigation.navigate("StructuredReportPreview", {
                domain: "obstetric",
                obstetricInput: { domain: "obstetric", biometry: {} },
              })
            }
          >
            <Text style={styles.domainChipText}>SRE Акуш.</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => void openWebPath("/tools/gynecology")}>
            <Text style={styles.domainChipText}>Гинекология</Text>
          </Pressable>
          <Pressable style={styles.domainChip} onPress={() => openClinicalToolAction(navigation, "cervix_pathology")}>
            <Text style={styles.domainChipText}>Цитология РШМ</Text>
          </Pressable>
        </View>
        <ClinicalToolSearchBar navigation={navigation} role={role} />
        <PinnedToolsRow navigation={navigation} toolIds={pins} recentActions={recent} />

        {byCategory.map(({ category, tools }) => (
          <View key={category} style={styles.section}>
            <Text style={styles.sectionTitle}>{TOOL_CATEGORY_LABELS[category]}</Text>
            <View style={styles.grid}>
              {tools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  width={colW}
                  onPress={() => tool.mobileAction && openClinicalToolAction(navigation, tool.mobileAction)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const shadow =
  Platform.OS === "ios"
    ? { shadowColor: "#0F2744", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.07, shadowRadius: 12 }
    : { elevation: 3 };

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F9FB" },
  header: { paddingHorizontal: 16, paddingBottom: 8 },
  kicker: { fontSize: 11, fontWeight: "700", color: "#6B7C8F", letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "800", color: "#0F2744", marginTop: 4 },
  sub: { fontSize: 14, color: "#5C6B7A", marginTop: 4 },
  scroll: { padding: 16, paddingBottom: 32, gap: 20 },
  domainRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  domainChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  domainChipText: { fontSize: 12, fontWeight: "700", color: "#0f2744" },
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  card: {
    borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(15,39,68,0.06)",
    overflow: "hidden",
    paddingBottom: 12,
    ...shadow,
  },
  artZone: { height: 90, position: "relative" },
  usBadge: { position: "absolute", right: 8, bottom: 6 },
  cardTitle: { fontSize: 15, fontWeight: "800", color: "#0F2744", paddingHorizontal: 12, marginTop: 4 },
  cardSub: { fontSize: 11, color: "#64748b", paddingHorizontal: 12, marginTop: 4, lineHeight: 15 },
  panelRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  panelChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#fff",
    paddingVertical: 10,
    alignItems: "center",
  },
  panelChipActive: { borderColor: "#059669", backgroundColor: "#ecfdf5" },
  panelChipText: { fontSize: 13, fontWeight: "700", color: "#64748b" },
  panelChipTextActive: { color: "#047857" },
  backBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  backBarText: { fontWeight: "700", color: "#0f172a" },
});
