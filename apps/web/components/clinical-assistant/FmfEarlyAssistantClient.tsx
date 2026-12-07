"use client";

import { AlertTriangle, ArrowRight, ClipboardList, GraduationCap, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useState,
  type Dispatch,
  type ReactElement,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";

import { ClinicalAssistStrip } from "@/components/clinical-assistant/ClinicalAssistStrip";
import { CalculatorLiteraturePanel } from "@/components/pubmed/CalculatorLiteraturePanel";
import { EarlyGrowthReferencePanel } from "@/components/clinical-assistant/EarlyGrowthReferencePanel";
import { FirstTrimesterPercentilePanel } from "@/components/clinical-assistant/FirstTrimesterPercentilePanel";
import { SecondThirdPercentilePanel } from "@/components/clinical-assistant/SecondThirdPercentilePanel";
import {
  MedvedevMarkerTeachInline,
  MedvedevScreeningWindowsTeach,
} from "@/components/clinical-assistant/MedvedevTeachPanel";
import { FetalSliceAtlasPanel } from "@/components/clinical-assistant/FetalSliceAtlasPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GestationalAgeSummary } from "@/components/clinical/GestationalAgeSummary";
import { LmpDateField } from "@/components/clinical/LmpDateField";
import { Input } from "@/components/ui/input";
import { parseIsoDate } from "@/lib/utils/ru-date";
import {
  estimateCrownHeelLengthCmFromFl,
  gaDaysFromLmp,
  splitGaDays,
  formatMeasurementDecimal,
  parseMeasurementMm,
} from "@repo/medical-calculations";
import { SEX_DOCUMENTATION_DISCLAIMER } from "@repo/clinical-tools/obstetric-terminology.ru";
import { assessEarlyPregnancyGrowth } from "@repo/medical-calculations/early-pregnancy";
import { assessFirstTrimesterScreening } from "@repo/fmf";
import { assessSecondThirdScreening } from "@repo/obstetric-engine";
import {
  buildCervixProtocol,
  buildDopplerProtocol,
  buildEarlyProtocol,
  buildFirstTrimesterProtocol,
  buildScarProtocol,
  buildSecondThirdProtocol,
  isFirstTrimesterScreeningWindow,
  resolveGestationalAgeText,
  type CervixInput,
  type DopplerInput,
  type ScarInput,
} from "@/lib/clinical-assistant/fmf-protocol";
import { FmfPreeclampsiaReportPanel } from "@/components/clinical-assistant/FmfPreeclampsiaReportPanel";
import { FmfProtocolTemplatePicker } from "@/components/clinical-assistant/FmfProtocolTemplatePicker";
import { useSecondThirdProtocolTemplate } from "@/lib/clinical-assistant/fmf-protocol-template-prefs";
import { nosologyAssistContextForFmf } from "@/lib/clinical-assistant/nosology-assist-context";
import { cn } from "@/lib/utils/cn";
import {
  assistantOutputComplete,
  useFmfModuleProgress,
} from "@/lib/achievements/use-calculator-achievements";
import {
  analyzeCervix,
  analyzeDoppler,
  analyzeEarly,
  analyzeFirst,
  analyzeScar,
  analyzeSecondThird,
} from "../../../mobile/src/features/fmf/logic/assistantEngine";
import {
  assessFirstTrimesterMedvedev,
  MEDVEDEV_FIRST_TRIMESTER_SOURCE,
  type MedvedevMarkerAssessment,
} from "@repo/medvedev-reference";
import {
  assessSecondThirdMedvedev,
  MEDVEDEV_BIOMETRY_SOURCE,
  type MedvedevBiometryAssessment,
} from "@repo/medvedev-reference";
import { MEDVEDEV_ANATOMY_SOURCE } from "@repo/medvedev-reference";
import {
  assessMedvedevDoppler,
  MEDVEDEV_DV_SOURCE,
  MEDVEDEV_DV_LATE_SOURCE,
  MEDVEDEV_MCA_SOURCE,
  MEDVEDEV_MCA_PSV_SOURCE,
  MEDVEDEV_UA_RI_SOURCE,
  MEDVEDEV_UTA_SOURCE,
  type MedvedevDopplerAssessment,
} from "@repo/medvedev-reference";
import {
  MEDVEDEV_AFI_SOURCE,
  MEDVEDEV_PLACENTA_SOURCE,
  type MedvedevPlacentaAfiAssessment,
} from "@repo/medvedev-reference";
import { gaDaysByCrl, hadlockEfwGrams } from "../../../mobile/src/features/fmf/logic/fmfMath";
import { teachHintForAlert } from "@repo/medvedev-reference";
import type { AssistantOutput, EarlyInput, FirstTrimesterInput, SecondThirdInput } from "../../../mobile/src/features/fmf/types";

export type FmfAssistantSection = "early" | "first" | "second" | "third" | "doppler" | "cervix" | "scar";

const SECTIONS: { id: FmfAssistantSection; label: string; hint: string }[] = [
  { id: "early", label: "Малый срок", hint: "до 11 нед." },
  { id: "first", label: "I скрининговый срок", hint: "11+0 — 13+6" },
  { id: "second", label: "II скрининговый срок", hint: "18–22 нед." },
  { id: "third", label: "III скрининговый срок", hint: "34–36 нед." },
  { id: "cervix", label: "Цервикометрия", hint: "длина шейки · воронка" },
  { id: "doppler", label: "Допплерометрия", hint: "МА · ПА · СМА" },
  { id: "scar", label: "Рубец", hint: "КС · миометрий" },
];

const SECTION_META: Record<
  FmfAssistantSection,
  { formTitle: string; formDescription: string }
> = {
  early: {
    formTitle: "Малый срок — входные данные",
    formDescription: "ДПМ, СДП, желточный мешок, КТР — перцентили P3–P97 по референсным кривым малого срока.",
  },
  first: {
    formTitle: "I скрининговый срок — входные данные",
    formDescription:
      "КТР, ТВП, венозный проток, PI маточных артерий, среднее АД — перцентили FMF (z-оценка, MoM, P3–P97).",
  },
  second: {
    formTitle: "II скрининговый срок — входные данные",
    formDescription: "Фетометрия, анатомия, плацента — перцентили (16–40 нед).",
  },
  third: {
    formTitle: "III скрининговый срок — входные данные",
    formDescription: "Рост, ИАЖ (амниотический индекс), допплер — перцентили фетометрии. Окно 34–36 нед.",
  },
  doppler: {
    formTitle: "Допплерометрия — входные данные",
    formDescription: "PI маточных артерий, венозный проток, пупочная и средняя мозговая артерии — перцентили FMF.",
  },
  cervix: {
    formTitle: "Цервикометрия — входные данные",
    formDescription: "Трансвагинально: длина шейки матки, воронкообразное раскрытие. Риск ПР при длине <25 мм.",
  },
  scar: {
    formTitle: "Рубец на матке — входные данные",
    formDescription: "Толщина миометрия в зоне рубца после КС, однородность структуры.",
  },
};

const FIRST_CHECKLIST = [
  "Срединный сагиттальный срез, нейтральное положение головы",
  "Плод 70–80% экрана, увеличение (zoom) для ТВП",
  "ТВП — строго по FMF (максимум, не среднее)",
  "Носовые кости + допплер DV и TR по протоколу",
  "КТР для датировки, затем расчёт комбинированного риска",
];

type Props = {
  initialSection?: FmfAssistantSection;
};

function parseNum(value: string): number | undefined {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

export function FmfAssistantClient({ initialSection = "early" }: Props) {
  const router = useRouter();
  const section = initialSection;
  const { templateId, setTemplateId, loading: templateLoading, syncing, syncError, syncedToProfile } =
    useSecondThirdProtocolTemplate();
  const [calcMode, setCalcMode] = useState<"quick" | "strict">("strict");
  const [teachMode, setTeachMode] = useState(true);
  const [early, setEarly] = useState<EarlyInput>({});
  const [first, setFirst] = useState<FirstTrimesterInput>({});
  const [secondThird, setSecondThird] = useState<SecondThirdInput>({});
  const [doppler, setDoppler] = useState<DopplerInput>({});
  const [cervix, setCervix] = useState<CervixInput>({});
  const [scar, setScar] = useState<ScarInput>({});

  const earlyOut = useMemo(() => analyzeEarly(early), [early]);
  const firstOut = useMemo(() => analyzeFirst(first), [first]);
  const secondOut = useMemo(() => analyzeSecondThird(secondThird, "second", calcMode), [secondThird, calcMode]);
  const thirdOut = useMemo(() => analyzeSecondThird(secondThird, "third", calcMode), [secondThird, calcMode]);
  const obstetricScreening = useMemo(() => {
    if (secondThird.gaWeeksByLmp == null) return null;
    return assessSecondThirdScreening({
      gaWeeks: secondThird.gaWeeksByLmp,
      gaDays: secondThird.gaDaysByLmp ?? 0,
      bpdMm: secondThird.bpd,
      ofdMm: secondThird.ofd,
      hcMm: secondThird.hc,
      acMm: secondThird.ac,
      flMm: secondThird.fl,
      hlMm: secondThird.hlMm,
      footLengthMm: secondThird.footLengthMm,
      lateralVentriclesMm: secondThird.lateralVentriclesMm,
      cisternaMagnaMm: secondThird.cisternaMagnaMm,
      cerebellumMm: secondThird.cerebellumMm,
    });
  }, [secondThird]);
  const dopplerOut = useMemo(() => analyzeDoppler(doppler), [doppler]);
  const cervixOut = useMemo(() => analyzeCervix(cervix), [cervix]);
  const scarOut = useMemo(() => analyzeScar(scar), [scar]);

  useFmfModuleProgress({
    early: assistantOutputComplete(earlyOut.conclusion, Boolean(early.lmpDate || early.crlMm)),
    first: assistantOutputComplete(firstOut.conclusion, Boolean(first.crlMm)),
    second: assistantOutputComplete(secondOut.conclusion, Boolean(secondThird.gaWeeksByLmp != null)),
    third: assistantOutputComplete(thirdOut.conclusion, Boolean(secondThird.gaWeeksByLmp != null)),
    doppler: assistantOutputComplete(dopplerOut.conclusion, Boolean(doppler.gaWeeks != null)),
    cervix: assistantOutputComplete(cervixOut.conclusion, Boolean(cervix.lengthMm)),
    scar: assistantOutputComplete(scarOut.conclusion, Boolean(scar.thicknessMm)),
  });

  useEffect(() => {
    if (!early.lmpDate) return;
    const lmp = parseIsoDate(early.lmpDate);
    if (!lmp) return;
    const total = gaDaysFromLmp(lmp, new Date());
    if (total < 0) return;
    const { weeks, days } = splitGaDays(total);
    setSecondThird((p) => ({ ...p, gaWeeksByLmp: weeks, gaDaysByLmp: days, lmpDate: early.lmpDate }));
    setDoppler((p) => ({ ...p, gaWeeks: weeks, gaDays: days }));
  }, [early.lmpDate]);

  const out: AssistantOutput =
    section === "early"
      ? earlyOut
      : section === "first"
        ? firstOut
        : section === "second"
          ? secondOut
          : section === "third"
            ? thirdOut
            : section === "cervix"
              ? cervixOut
              : section === "scar"
                ? scarOut
                : dopplerOut;

  const earlyGa = useMemo(() => resolveGestationalAgeText(early), [early]);
  const firstGa = useMemo(() => resolveGestationalAgeText(first), [first]);
  const screeningWindow = useMemo(() => isFirstTrimesterScreeningWindow(first.crlMm), [first.crlMm]);
  const meta = SECTION_META[section];
  const fmfAssistContext = useMemo(
    () => nosologyAssistContextForFmf(SECTIONS.find((s) => s.id === section)?.label ?? "FMF"),
    [section],
  );

  const gaWeekForTeach = useMemo(() => {
    if (section === "second" || section === "third") return secondThird.gaWeeksByLmp;
    if (section === "first" && first.crlMm != null) {
      const days = gaDaysByCrl(first.crlMm);
      return days != null ? Math.floor(days / 7) : undefined;
    }
    return undefined;
  }, [section, secondThird.gaWeeksByLmp, first.crlMm]);

  const protocolText = useMemo(() => {
    if (section === "early") return buildEarlyProtocol(early, earlyOut.conclusion, earlyOut.recommendations);
    if (section === "first") return buildFirstTrimesterProtocol(first, firstOut.conclusion, firstOut.recommendations);
    if (section === "second") {
      return buildSecondThirdProtocol(secondThird, "second", secondOut.conclusion, secondOut.recommendations, templateId);
    }
    if (section === "third") {
      return buildSecondThirdProtocol(secondThird, "third", thirdOut.conclusion, thirdOut.recommendations, templateId);
    }
    if (section === "cervix") {
      return buildCervixProtocol(cervix, cervixOut.conclusion, cervixOut.recommendations);
    }
    if (section === "scar") {
      return buildScarProtocol(scar, scarOut.conclusion, scarOut.recommendations);
    }
    return buildDopplerProtocol(doppler, dopplerOut.conclusion, dopplerOut.recommendations);
  }, [
    section,
    early,
    earlyOut,
    first,
    firstOut,
    secondThird,
    secondOut,
    thirdOut,
    doppler,
    dopplerOut,
    cervix,
    cervixOut,
    scar,
    scarOut,
    templateId,
  ]);

  function goToFirstWithTransfer() {
    setFirst((prev) => ({
      ...prev,
      crlMm: early.crlMm ?? prev.crlMm,
      fhr: early.fhr ?? prev.fhr,
      betaHcg: early.bHcg ?? prev.betaHcg,
    }));
    router.replace("/ai/consultants/fmf?section=first", { scroll: false });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 lg:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/ai/consultants/obstetrics">← Помощник акушера</Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/tools/refs/norms">Клин. нормы УЗИ</Link>
        </Button>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-800 p-6 text-white shadow-xl sm:p-8">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70">FMF · беременность</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">FMF · беременность</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/90">
          Помощник врача и учитель одновременно: перцентили фетометрии, алерты по протоколу FMF и подсказки «как
          мерить / что значит» на каждом срезе.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTeachMode((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              teachMode
                ? "border-white/40 bg-white/20 text-white"
                : "border-white/20 text-white/70 hover:bg-white/10",
            )}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            {teachMode ? "Учебные подсказки: вкл" : "Учебные подсказки: выкл"}
          </button>
          <Button variant="secondary" size="sm" asChild className="h-8 bg-white/15 text-white hover:bg-white/25">
            <Link href="/tools/refs/consensus">Таблица норм</Link>
          </Button>
          <Button variant="secondary" size="sm" asChild className="h-8 bg-white/15 text-white hover:bg-white/25">
            <Link href="/ai/consultants/fmf/guided">Протокол по сроку →</Link>
          </Button>
        </div>
      </div>

      <ClinicalAssistStrip
        context={fmfAssistContext}
        onApplyProtocol={(text) => {
          void navigator.clipboard.writeText(text);
          toast.success("Черновик ИИ скопирован");
        }}
      />

      <nav className="flex flex-wrap gap-2" aria-label="Разделы FMF">
        {SECTIONS.map((item) => (
          <Link
            key={item.id}
            href={`/ai/consultants/fmf?section=${item.id}`}
            scroll={false}
            prefetch
            className={cn(
              "rounded-2xl border px-4 py-3 text-left transition-colors",
              section === item.id
                ? "border-[var(--clinical-primary)] bg-[var(--clinical-primary-muted)]"
                : "border-[var(--clinical-border)] bg-[var(--clinical-card)] hover:bg-[var(--clinical-muted)]",
            )}
          >
            <p className="text-sm font-bold">{item.label}</p>
            <p className="text-xs text-[var(--clinical-foreground-muted)]">{item.hint}</p>
          </Link>
        ))}
      </nav>

      <Card className="border-[var(--clinical-primary)]/30 bg-[var(--clinical-primary-muted)]/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">ДПМ — один раз для всех разделов</CardTitle>
          <CardDescription>
            Введите первый день последних месячных (например 20.03.2026). Срок подставится в II–III скрининг и допплер.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LmpDateField
            label="ДПМ"
            value={early.lmpDate}
            onChange={(iso) => setEarly((p) => ({ ...p, lmpDate: iso }))}
            showSummary={false}
          />
          <GestationalAgeSummary lmpIso={early.lmpDate} />
        </CardContent>
      </Card>

      {teachMode ? (
        <Card className="border-amber-200/60 bg-amber-50/30 dark:border-amber-900/30 dark:bg-amber-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="h-4 w-4 text-amber-700" />
              Окна скрининга · учебная карта
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MedvedevScreeningWindowsTeach />
          </CardContent>
        </Card>
      ) : null}

      {section === "first" ? (
        <Card className="border-indigo-200/80 bg-indigo-50/40 dark:border-indigo-900/40 dark:bg-indigo-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Чеклист FMF · I скрининг</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {FIRST_CHECKLIST.map((item) => (
                <li key={item} className="flex gap-2 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {section === "second" ? (
        <Card className="border-violet-200/80 bg-violet-50/40 dark:border-violet-900/40 dark:bg-violet-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Атлас срезов · II скрининг</CardTitle>
            <CardDescription>18–22 нед — срезы, нормы фетометрии</CardDescription>
          </CardHeader>
          <CardContent>
            <FetalSliceAtlasPanel teachMode={teachMode} />
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="border-[var(--clinical-border)]">
          <CardHeader>
            <CardTitle className="text-lg">{meta.formTitle}</CardTitle>
            <CardDescription>{meta.formDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {section === "second" || section === "third" ? (
              <>
                <FmfProtocolTemplatePicker
                  value={templateId}
                  onChange={setTemplateId}
                  loading={templateLoading}
                  syncing={syncing}
                  syncError={syncError}
                  syncedToProfile={syncedToProfile}
                />
                <FieldGroup label="Режим перцентилей">
                  <Chip label="Стр. перцентили" selected={calcMode === "strict"} onClick={() => setCalcMode("strict")} />
                  <Chip label="Быстрая оценка" selected={calcMode === "quick"} onClick={() => setCalcMode("quick")} />
                </FieldGroup>
              </>
            ) : null}

            {section === "early" ? (
              <EarlyForm early={early} setEarly={setEarly} gaText={earlyGa} onGoToFirst={goToFirstWithTransfer} />
            ) : null}
            {section === "first" ? (
              <FirstForm first={first} setFirst={setFirst} gaText={firstGa} screeningWindow={screeningWindow} />
            ) : null}
            {section === "second" || section === "third" ? (
              <SecondThirdForm
                lmpDate={early.lmpDate}
                onLmpChange={(iso) => setEarly((p) => ({ ...p, lmpDate: iso }))}
                secondThird={secondThird}
                setSecondThird={setSecondThird}
                showAnatomy={section === "second"}
              />
            ) : null}
            {section === "doppler" ? (
              <DopplerForm lmpDate={early.lmpDate} onLmpChange={(iso) => setEarly((p) => ({ ...p, lmpDate: iso }))} doppler={doppler} setDoppler={setDoppler} />
            ) : null}
            {section === "cervix" ? <CervixForm cervix={cervix} setCervix={setCervix} /> : null}
            {section === "scar" ? <ScarForm scar={scar} setScar={setScar} /> : null}
          </CardContent>
        </Card>

        <AssistantOutputPanel
          out={out}
          protocolText={protocolText}
          teachMode={teachMode}
          extra={
            <>
              {section === "early" && earlyOut.earlyBiometry?.length ? (
                <EarlyGrowthReferencePanel assessments={earlyOut.earlyBiometry} />
              ) : null}
              {section === "first" && firstOut.fmfScreening ? (
                <FirstTrimesterPercentilePanel
                  measurements={firstOut.fmfScreening.measurements}
                  categorical={firstOut.fmfScreening.categorical}
                />
              ) : null}
              {section === "first" && firstOut.medvedevMarkers?.length ? (
                <MedvedevReferencePanel
                  title="Перцентили · Прил. 11"
                  markers={firstOut.medvedevMarkers}
                  teachMode={teachMode}
                  week={gaWeekForTeach}
                />
              ) : null}
              {section === "first" && firstOut.medvedevDoppler?.length ? (
                <MedvedevReferencePanel
                  title="Допплер · Прил. 40 / 36"
                  doppler={firstOut.medvedevDoppler}
                  teachMode={teachMode}
                  week={gaWeekForTeach}
                />
              ) : null}
              {section === "doppler" && dopplerOut.medvedevDoppler?.length ? (
                <MedvedevReferencePanel
                  title="Допплер · перцентили"
                  doppler={dopplerOut.medvedevDoppler}
                  teachMode={teachMode}
                />
              ) : null}
              {(section === "second" || section === "third") && obstetricScreening ? (
                <SecondThirdPercentilePanel
                  measurements={obstetricScreening.measurements}
                  efw={obstetricScreening.efw}
                  skeletonIndices={obstetricScreening.skeletonIndices}
                  findings={obstetricScreening.findings}
                />
              ) : null}
              {(section === "second" || section === "third") && out.medvedevBiometry?.length ? (
                <MedvedevReferencePanel
                  title={section === "second" ? "Перцентили · Прил. 1 + 5–20" : "Перцентили · Прил. 1 + допплер"}
                  biometry={out.medvedevBiometry}
                  teachMode={teachMode}
                  week={gaWeekForTeach}
                />
              ) : null}
              {(section === "second" || section === "third") && out.medvedevPlacentaAfi?.length ? (
                <MedvedevReferencePanel
                  title="Плацента и воды · Прил. 34 / 35"
                  placentaAfi={out.medvedevPlacentaAfi}
                  teachMode={teachMode}
                  week={gaWeekForTeach}
                />
              ) : null}
              {(section === "second" || section === "third") && out.medvedevDoppler?.length ? (
                <MedvedevReferencePanel
                  title="Допплер · Прил. 36 / 37 / 38 / 39 / 41"
                  doppler={out.medvedevDoppler}
                  teachMode={teachMode}
                  week={gaWeekForTeach}
                />
              ) : null}
              {section === "first" && screeningWindow === false ? (
                <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                  КТР указывает на срок вне окна 11+0–13+6. Для I скрининга по FMF нужен повторный визит в
                  скрининговое окно или пересмотр датировки.
                </p>
              ) : null}
            </>
          }
        />
      </div>

      <CalculatorLiteraturePanel slug="fmf" />

      <p className="text-center text-[10px] text-[var(--clinical-foreground-muted)]">
        Не является диагнозом. Интерпретация и решение — лечащий врач.
      </p>
    </div>
  );
}

/** @deprecated alias */
export const FmfEarlyAssistantClient = FmfAssistantClient;

function EarlyForm({
  early,
  setEarly,
  gaText,
  onGoToFirst,
}: {
  early: EarlyInput;
  setEarly: Dispatch<SetStateAction<EarlyInput>>;
  gaText: string;
  onGoToFirst: () => void;
}) {
  const gaDays = useMemo(() => {
    if (early.crlMm) return gaDaysByCrl(early.crlMm);
    if (early.lmpDate) {
      const lmp = parseIsoDate(early.lmpDate);
      return lmp ? gaDaysFromLmp(lmp, new Date()) : null;
    }
    return null;
  }, [early.crlMm, early.lmpDate]);

  const liveEarlyBiometry = useMemo(
    () =>
      gaDays != null
        ? assessEarlyPregnancyGrowth({
            gaDays,
            msdMm: early.msdMm,
            ysdMm: early.ysdMm,
            crlMm: early.crlMm,
          })
        : [],
    [gaDays, early.msdMm, early.ysdMm, early.crlMm],
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">Срок: {gaText}</Badge>
        {early.crlMm ? (
          <Button type="button" size="sm" variant="secondary" className="gap-1" onClick={onGoToFirst}>
            I скрининг
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="β-ХГЧ, МЕ/мл">
          <Input
            inputMode="decimal"
            value={early.bHcg != null ? String(early.bHcg) : ""}
            onChange={(e) => setEarly((p) => ({ ...p, bHcg: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FieldBlock label="Размеры матки (опц.)">
        <Input
          placeholder="Например: соответствует сроку"
          value={early.uterusSize ?? ""}
          onChange={(e) => setEarly((p) => ({ ...p, uterusSize: e.target.value || undefined }))}
        />
      </FieldBlock>

      <FieldGroup label="Плодное яйцо">
        <Chip label="Да" selected={early.gestationalSacPresent === true} onClick={() => setEarly((p) => ({ ...p, gestationalSacPresent: true }))} />
        <Chip label="Нет" selected={early.gestationalSacPresent === false} onClick={() => setEarly((p) => ({ ...p, gestationalSacPresent: false }))} />
      </FieldGroup>

      <FieldBlock label="СДП, мм">
        <Input
          inputMode="decimal"
          placeholder="Средний диаметр плодного яйца"
          value={early.msdMm != null ? String(early.msdMm) : ""}
          onChange={(e) => setEarly((p) => ({ ...p, msdMm: parseNum(e.target.value) }))}
        />
      </FieldBlock>

      <FieldGroup label="Желточный мешок">
        <Chip label="Да" selected={early.yolkSacSeen === true} onClick={() => setEarly((p) => ({ ...p, yolkSacSeen: true }))} />
        <Chip label="Нет" selected={early.yolkSacSeen === false} onClick={() => setEarly((p) => ({ ...p, yolkSacSeen: false }))} />
      </FieldGroup>

        <FieldBlock label="Диаметр желточного мешка, мм">
        <Input
          inputMode="decimal"
          placeholder="2–6 мм · &lt;2 подозрительно · ≥6 риск НБ"
          value={early.ysdMm != null ? String(early.ysdMm) : ""}
          onChange={(e) => setEarly((p) => ({ ...p, ysdMm: parseNum(e.target.value) }))}
        />
      </FieldBlock>

      {liveEarlyBiometry.length ? <EarlyGrowthReferencePanel assessments={liveEarlyBiometry} compact /> : null}

      <FieldGroup label="Эмбрион">
        <Chip label="Да" selected={early.embryoPresent === true} onClick={() => setEarly((p) => ({ ...p, embryoPresent: true }))} />
        <Chip label="Нет" selected={early.embryoPresent === false} onClick={() => setEarly((p) => ({ ...p, embryoPresent: false }))} />
      </FieldGroup>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="КТР, мм">
          <Input
            inputMode="decimal"
            value={early.crlMm != null ? String(early.crlMm) : ""}
            onChange={(e) => setEarly((p) => ({ ...p, crlMm: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="ЧСС, уд/мин">
          <Input
            inputMode="numeric"
            value={early.fhr != null ? String(early.fhr) : ""}
            onChange={(e) => setEarly((p) => ({ ...p, fhr: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FieldGroup label="Желтое тело">
        <Chip label="Да" selected={early.corpusLuteumPresent === true} onClick={() => setEarly((p) => ({ ...p, corpusLuteumPresent: true }))} />
        <Chip
          label="Нет"
          selected={early.corpusLuteumPresent === false}
          onClick={() =>
            setEarly((p) => ({
              ...p,
              corpusLuteumPresent: false,
              corpusLuteumSide: undefined,
              corpusLuteumSizeMm: undefined,
            }))
          }
        />
      </FieldGroup>

      {early.corpusLuteumPresent ? (
        <>
          <FieldGroup label="Локализация ЖТ">
            <Chip label="Правый" selected={early.corpusLuteumSide === "right"} onClick={() => setEarly((p) => ({ ...p, corpusLuteumSide: "right" }))} />
            <Chip label="Левый" selected={early.corpusLuteumSide === "left"} onClick={() => setEarly((p) => ({ ...p, corpusLuteumSide: "left" }))} />
          </FieldGroup>
          <FieldBlock label="Диаметр ЖТ, мм">
            <Input
              inputMode="decimal"
              value={early.corpusLuteumSizeMm != null ? String(early.corpusLuteumSizeMm) : ""}
              onChange={(e) => setEarly((p) => ({ ...p, corpusLuteumSizeMm: parseNum(e.target.value) }))}
            />
          </FieldBlock>
        </>
      ) : null}

      <FieldGroup label="Контуры ПЯ">
        <Chip label="Ровные" selected={early.sacContourNormal === true} onClick={() => setEarly((p) => ({ ...p, sacContourNormal: true }))} />
        <Chip label="Неровные" selected={early.sacContourNormal === false} onClick={() => setEarly((p) => ({ ...p, sacContourNormal: false }))} />
      </FieldGroup>

      <FieldGroup label="Локализация">
        <Chip label="Маточная" selected={early.pregnancyLocation === "uterine"} onClick={() => setEarly((p) => ({ ...p, pregnancyLocation: "uterine" }))} />
        <Chip label="Внематочная?" selected={early.pregnancyLocation === "ectopic"} onClick={() => setEarly((p) => ({ ...p, pregnancyLocation: "ectopic" }))} />
      </FieldGroup>

      <FieldGroup label="Ретрохориальная гематома">
        <Chip label="Да" selected={early.retrochorionicHematoma === true} onClick={() => setEarly((p) => ({ ...p, retrochorionicHematoma: true }))} />
        <Chip label="Нет" selected={early.retrochorionicHematoma === false} onClick={() => setEarly((p) => ({ ...p, retrochorionicHematoma: false }))} />
      </FieldGroup>
    </>
  );
}

function FirstForm({
  first,
  setFirst,
  gaText,
  screeningWindow,
}: {
  first: FirstTrimesterInput;
  setFirst: Dispatch<SetStateAction<FirstTrimesterInput>>;
  gaText: string;
  screeningWindow: boolean | null;
}) {
  const liveMarkers = useMemo(() => assessFirstTrimesterMedvedev(first), [first]);
  const liveDoppler = useMemo(
    () =>
      assessMedvedevDoppler({
        gaDaysTotal: first.crlMm ? gaDaysByCrl(first.crlMm) : null,
        dvPi: first.dvPi,
        uterinePiRight: first.uterinePiRight,
        uterinePiLeft: first.uterinePiLeft,
      }),
    [first],
  );
  const liveFmfScreening = useMemo(() => {
    const gaDaysTotal = first.crlMm ? gaDaysByCrl(first.crlMm) : null;
    const gaWeeks = gaDaysTotal != null ? Math.floor(gaDaysTotal / 7) : undefined;
    return assessFirstTrimesterScreening({
      gaDays: gaDaysTotal ?? undefined,
      gaWeeks,
      crlMm: first.crlMm,
      ntMm: first.ntMm,
      fhrBpm: first.fhr,
      dvPi: first.dvPi,
      dvAWave: first.dvAWave,
      uterinePiLeft: first.uterinePiLeft,
      uterinePiRight: first.uterinePiRight,
      sbpMmHg: first.sbpMmHg,
      dbpMmHg: first.dbpMmHg,
      nasalBone: first.nasalBoneCategory ?? first.nasalBone,
      tricuspidRegurg: first.tricuspidRegurg,
      tricuspidVelocityCmS: first.tricuspidVelocityCmS,
      tricuspidDurationFraction: first.tricuspidDurationFraction,
    });
  }, [first]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">Срок по КТР: {gaText}</Badge>
        {screeningWindow === true ? <Badge className="bg-emerald-600">Окно I скрининга</Badge> : null}
        {screeningWindow === false ? (
          <Badge variant="outline" className="border-amber-400 text-amber-800">
            Вне 11+0–13+6
          </Badge>
        ) : null}
      </div>

      {liveFmfScreening.measurements.length > 0 || liveFmfScreening.categorical.length > 0 ? (
        <FirstTrimesterPercentilePanel
          measurements={liveFmfScreening.measurements}
          categorical={liveFmfScreening.categorical}
          compact
        />
      ) : null}

      {first.crlMm ? (
        <>
          <MedvedevReferencePanel title="Перцентили · Прил. 11" markers={liveMarkers} compact />
          {liveDoppler.length ? (
            <MedvedevReferencePanel title="Допплер · Прил. 40 / 36" doppler={liveDoppler} compact />
          ) : null}
        </>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <FieldBlock label="КТР, мм">
          <Input
            inputMode="decimal"
            value={first.crlMm != null ? String(first.crlMm) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, crlMm: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="ТВП, мм">
          <Input
            inputMode="decimal"
            value={first.ntMm != null ? String(first.ntMm) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, ntMm: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="ЧСС, уд/мин">
          <Input
            inputMode="numeric"
            value={first.fhr != null ? String(first.fhr) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, fhr: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FieldGroup label="Носовые кости">
        <Chip
          label="Визуализируется"
          selected={first.nasalBone === "seen" || first.nasalBoneCategory === "present"}
          onClick={() => setFirst((p) => ({ ...p, nasalBone: "seen", nasalBoneCategory: "present" }))}
        />
        <Chip
          label="Не визуализируется"
          selected={first.nasalBone === "not_seen" || first.nasalBoneCategory === "absent"}
          onClick={() => setFirst((p) => ({ ...p, nasalBone: "not_seen", nasalBoneCategory: "absent" }))}
        />
        <Chip
          label="Гипоплазия"
          selected={first.nasalBoneCategory === "hypoplastic"}
          onClick={() => setFirst((p) => ({ ...p, nasalBone: "seen", nasalBoneCategory: "hypoplastic" }))}
        />
        <Chip label="Оценка затруднена" selected={first.nasalBone === "uncertain"} onClick={() => setFirst((p) => ({ ...p, nasalBone: "uncertain", nasalBoneCategory: "uncertain" }))} />
      </FieldGroup>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="Длина носовых костей (ДНК), мм · I трим. (опц.)">
          <Input
            inputMode="decimal"
            placeholder="для перцентиля FMF"
            value={first.nasalBoneLengthMm != null ? String(first.nasalBoneLengthMm) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, nasalBoneLengthMm: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="IV желудочек (ПЗР), мм (опц.)">
          <Input
            inputMode="decimal"
            placeholder="ПЗР для перцентиля"
            value={first.ivVentricleMm != null ? String(first.ivVentricleMm) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, ivVentricleMm: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FieldGroup label="Венозный проток (DV)">
        <Chip label="Норма" selected={first.dvFlow === "normal"} onClick={() => setFirst((p) => ({ ...p, dvFlow: "normal" }))} />
        <Chip label="Патология" selected={first.dvFlow === "abnormal"} onClick={() => setFirst((p) => ({ ...p, dvFlow: "abnormal" }))} />
        <Chip label="Не оценён" selected={first.dvFlow === "unknown"} onClick={() => setFirst((p) => ({ ...p, dvFlow: "unknown" }))} />
      </FieldGroup>

      <FieldGroup label="Волна «a» венозного протока">
        <Chip label="Положительная" selected={first.dvAWave === "positive"} onClick={() => setFirst((p) => ({ ...p, dvAWave: "positive" }))} />
        <Chip label="Отсутствует" selected={first.dvAWave === "absent"} onClick={() => setFirst((p) => ({ ...p, dvAWave: "absent" }))} />
        <Chip label="Ретроградная" selected={first.dvAWave === "reversed"} onClick={() => setFirst((p) => ({ ...p, dvAWave: "reversed" }))} />
      </FieldGroup>

      <div className="grid gap-3 sm:grid-cols-3">
        <FieldBlock label="ПИ венозного протока (опц.)">
          <Input
            inputMode="decimal"
            placeholder="DV PI"
            value={first.dvPi != null ? String(first.dvPi) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, dvPi: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="PI маточной справа (опц.)">
          <Input
            inputMode="decimal"
            value={first.uterinePiRight != null ? String(first.uterinePiRight) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, uterinePiRight: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="PI маточной слева (опц.)">
          <Input
            inputMode="decimal"
            value={first.uterinePiLeft != null ? String(first.uterinePiLeft) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, uterinePiLeft: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FieldGroup label="Трикуспидальная регургитация">
        <Chip label="Нет" selected={first.tricuspidRegurg === "none"} onClick={() => setFirst((p) => ({ ...p, tricuspidRegurg: "none" }))} />
        <Chip label="Есть" selected={first.tricuspidRegurg === "present"} onClick={() => setFirst((p) => ({ ...p, tricuspidRegurg: "present" }))} />
        <Chip label="Не оценена" selected={first.tricuspidRegurg === "unknown"} onClick={() => setFirst((p) => ({ ...p, tricuspidRegurg: "unknown" }))} />
      </FieldGroup>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="Скорость трикуспидальной регургитации, см/с (опц.)">
          <Input
            inputMode="decimal"
            placeholder="V max"
            value={first.tricuspidVelocityCmS != null ? String(first.tricuspidVelocityCmS) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, tricuspidVelocityCmS: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="Доля систолы с регургитацией, 0–1 (опц.)">
          <Input
            inputMode="decimal"
            placeholder="0.35"
            value={first.tricuspidDurationFraction != null ? String(first.tricuspidDurationFraction) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, tricuspidDurationFraction: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="САД матери, мм рт.ст.">
          <Input
            inputMode="numeric"
            value={first.sbpMmHg != null ? String(first.sbpMmHg) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, sbpMmHg: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="ДАД матери, мм рт.ст.">
          <Input
            inputMode="numeric"
            value={first.dbpMmHg != null ? String(first.dbpMmHg) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, dbpMmHg: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="PAPP-A, МЕ/л">
          <Input
            inputMode="decimal"
            value={first.pappA != null ? String(first.pappA) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, pappA: parseNum(e.target.value) }))}
          />
        </FieldBlock>
        <FieldBlock label="β-ХГЧ, МЕ/мл">
          <Input
            inputMode="decimal"
            value={first.betaHcg != null ? String(first.betaHcg) : ""}
            onChange={(e) => setFirst((p) => ({ ...p, betaHcg: parseNum(e.target.value) }))}
          />
        </FieldBlock>
      </div>

      <FmfPreeclampsiaReportPanel
        first={first}
        screening={liveFmfScreening}
        gaWeeks={
          first.crlMm
            ? Math.floor((gaDaysByCrl(first.crlMm) ?? 0) / 7) || undefined
            : undefined
        }
      />
    </>
  );
}

function SecondThirdForm({
  lmpDate,
  onLmpChange,
  secondThird,
  setSecondThird,
  showAnatomy,
}: {
  lmpDate?: string;
  onLmpChange: (iso: string | undefined) => void;
  secondThird: SecondThirdInput;
  setSecondThird: Dispatch<SetStateAction<SecondThirdInput>>;
  showAnatomy?: boolean;
}) {
  const setNum = (key: keyof SecondThirdInput) => (value?: number) =>
    setSecondThird((p) => ({ ...p, [key]: value }));

  const liveBiometry = useMemo(() => {
    const efw = hadlockEfwGrams({
      bpd: secondThird.bpd,
      hc: secondThird.hc,
      ac: secondThird.ac,
      fl: secondThird.fl,
    });
    return assessSecondThirdMedvedev({ ...secondThird, efwGrams: efw ?? undefined });
  }, [secondThird]);

  const liveObstetric = useMemo(() => {
    if (secondThird.gaWeeksByLmp == null) return null;
    return assessSecondThirdScreening({
      gaWeeks: secondThird.gaWeeksByLmp,
      gaDays: secondThird.gaDaysByLmp ?? 0,
      bpdMm: secondThird.bpd,
      ofdMm: secondThird.ofd,
      hcMm: secondThird.hc,
      acMm: secondThird.ac,
      flMm: secondThird.fl,
      hlMm: secondThird.hlMm,
      footLengthMm: secondThird.footLengthMm,
      lateralVentriclesMm: secondThird.lateralVentriclesMm,
      cisternaMagnaMm: secondThird.cisternaMagnaMm,
      cerebellumMm: secondThird.cerebellumMm,
    });
  }, [secondThird]);

  useEffect(() => {
    if (secondThird.fetalLengthFromFlAuto === false) return;
    const est = estimateCrownHeelLengthCmFromFl(secondThird.fl);
    if (est == null) return;
    setSecondThird((p) =>
      p.fetalLengthCm === est ? p : { ...p, fetalLengthCm: est, fetalLengthFromFlAuto: p.fetalLengthFromFlAuto ?? true },
    );
  }, [secondThird.fl, secondThird.fetalLengthFromFlAuto, setSecondThird]);

  useEffect(() => {
    const r = secondThird.uterinePiRight;
    const l = secondThird.uterinePiLeft;
    if (r == null || l == null) return;
    const mean = Math.round(((r + l) / 2) * 1000) / 1000;
    if (secondThird.uterinePiMean === mean) return;
    setSecondThird((p) => ({ ...p, uterinePiMean: mean }));
  }, [secondThird.uterinePiRight, secondThird.uterinePiLeft, secondThird.uterinePiMean, setSecondThird]);

  const gaLabel =
    secondThird.gaWeeksByLmp !== undefined
      ? `${secondThird.gaWeeksByLmp} нед ${secondThird.gaDaysByLmp ?? 0} д`
      : null;

  return (
    <>
      {gaLabel ? <Badge variant="outline">Срок: {gaLabel}</Badge> : null}

      {liveObstetric && (liveObstetric.measurements.length > 0 || liveObstetric.efw) ? (
        <SecondThirdPercentilePanel
          measurements={liveObstetric.measurements}
          efw={liveObstetric.efw}
          skeletonIndices={liveObstetric.skeletonIndices}
          findings={liveObstetric.findings}
          compact
        />
      ) : null}

      <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
        Шапка протокола (шаблон Якубова)
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldBlock label="Ф.И.О. пациентки">
          <Input
            value={secondThird.patientName ?? ""}
            onChange={(e) => setSecondThird((p) => ({ ...p, patientName: e.target.value || undefined }))}
            placeholder="Иванова А.А."
          />
        </FieldBlock>
        <NumField label="Возраст, лет" value={secondThird.patientAge} onChange={setNum("patientAge")} />
        <FieldBlock label="Дата исследования">
          <Input
            type="date"
            value={secondThird.examDate ?? ""}
            onChange={(e) => setSecondThird((p) => ({ ...p, examDate: e.target.value || undefined }))}
          />
        </FieldBlock>
      </div>

      {secondThird.gaWeeksByLmp !== undefined && liveBiometry.length ? (
        <MedvedevReferencePanel
          title={showAnatomy ? "Перцентили · Прил. 1 + 5–12" : "Перцентили · Прил. 1"}
          biometry={liveBiometry}
          compact
        />
      ) : null}
      <FieldGroup label="Положение плода">
        <Chip
          label="Головное"
          selected={secondThird.fetusPresentation === "cephalic"}
          onClick={() => setSecondThird((p) => ({ ...p, fetusPresentation: "cephalic" }))}
        />
        <Chip
          label="Тазовое"
          selected={secondThird.fetusPresentation === "breech"}
          onClick={() => setSecondThird((p) => ({ ...p, fetusPresentation: "breech" }))}
        />
        <Chip
          label="Поперечное"
          selected={secondThird.fetusPresentation === "transverse"}
          onClick={() => setSecondThird((p) => ({ ...p, fetusPresentation: "transverse" }))}
        />
      </FieldGroup>
      <FieldGroup label="Изменчивость предлежания при манёвре">
        <Chip
          label="Стабильное"
          selected={secondThird.presentationMobility === "stable"}
          onClick={() => setSecondThird((p) => ({ ...p, presentationMobility: "stable", fetalPositionStable: true }))}
        />
        <Chip
          label="Изменчивое"
          selected={secondThird.presentationMobility === "unstable"}
          onClick={() => setSecondThird((p) => ({ ...p, presentationMobility: "unstable", fetalPositionStable: false }))}
        />
        <Chip
          label="Не оценено"
          selected={secondThird.presentationMobility === "not_assessed" || secondThird.presentationMobility == null}
          onClick={() => setSecondThird((p) => ({ ...p, presentationMobility: "not_assessed" }))}
        />
      </FieldGroup>

      {!lmpDate ? (
        <LmpDateField
          label="ДПМ — срок для перцентилей"
          value={lmpDate}
          onChange={onLmpChange}
          showSummary={false}
        />
      ) : (
        <GestationalAgeSummary lmpIso={lmpDate} compact />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumField label="BPD, мм" value={secondThird.bpd} onChange={setNum("bpd")} />
        <NumField label="OFD, мм" value={secondThird.ofd} onChange={setNum("ofd")} />
        <NumField label="HC, мм" value={secondThird.hc} onChange={setNum("hc")} />
        <NumField label="AC, мм" value={secondThird.ac} onChange={setNum("ac")} />
        <NumField label="FL, мм" value={secondThird.fl} onChange={setNum("fl")} />
        <NumField label="HL, мм" value={secondThird.hlMm} onChange={setNum("hlMm")} />
        <NumField label="UL, мм" value={secondThird.ulMm} onChange={setNum("ulMm")} />
        <NumField label="TL, мм" value={secondThird.tlMm} onChange={setNum("tlMm")} />
        <NumField label="Стопа, мм" value={secondThird.footLengthMm} onChange={setNum("footLengthMm")} />
        <NumField
          label={`Длина плода (CHL), см${secondThird.fetalLengthFromFlAuto !== false ? " · авто по FL" : ""}`}
          value={secondThird.fetalLengthCm}
          onChange={(v) => setSecondThird((p) => ({ ...p, fetalLengthCm: v, fetalLengthFromFlAuto: false }))}
        />
        <NumField label="ПМП, центиль" value={secondThird.efwPercentile} onChange={setNum("efwPercentile")} />
        <NumField label="ЧСС" value={secondThird.fhr} onChange={setNum("fhr")} />
        <NumField label="Лат. желудочки, мм" value={secondThird.lateralVentriclesMm} onChange={setNum("lateralVentriclesMm")} />
        <NumField label="Мозжечок, мм" value={secondThird.cerebellumMm} onChange={setNum("cerebellumMm")} />
        <NumField label="Большая цистерна, мм" value={secondThird.cisternaMagnaMm} onChange={setNum("cisternaMagnaMm")} />
        <NumField label="ИАЖ, см" value={secondThird.afiCm} onChange={setNum("afiCm")} />
        <NumField label="Макс. карман, см" value={secondThird.maxVerticalPocketCm} onChange={setNum("maxVerticalPocketCm")} />
        <NumField label="Толщина плаценты, мм · Прил. 34" value={secondThird.placentaThicknessMm} onChange={setNum("placentaThicknessMm")} />
        <NumField label="Плацента до ЗВ, см" value={secondThird.placentaDistanceToOsCm} onChange={setNum("placentaDistanceToOsCm")} />
        <NumField label="CL шейки, мм" value={secondThird.cervixLengthMm} onChange={setNum("cervixLengthMm")} />
      </div>

      <FieldGroup label="Локализация плаценты">
        <Chip label="Передняя" selected={secondThird.placentaLocation === "anterior"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "anterior" }))} />
        <Chip label="Задняя" selected={secondThird.placentaLocation === "posterior"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "posterior" }))} />
        <Chip label="Правая бок." selected={secondThird.placentaLocation === "right_lateral"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "right_lateral" }))} />
        <Chip label="Левая бок." selected={secondThird.placentaLocation === "left_lateral"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "left_lateral" }))} />
        <Chip label="Передне-бок." selected={secondThird.placentaLocation === "anterolateral"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "anterolateral" }))} />
        <Chip label="Задне-бок." selected={secondThird.placentaLocation === "posterolateral"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "posterolateral" }))} />
        <Chip label="Полумесяц" selected={secondThird.placentaLocation === "anterior_posterior"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "anterior_posterior" }))} />
        <Chip label="Дно" selected={secondThird.placentaLocation === "fundal"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "fundal" }))} />
        <Chip label="Низкое прикрепление" selected={secondThird.placentaLocation === "low_lying"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "low_lying" }))} />
        <Chip label="Предлежание" selected={secondThird.placentaLocation === "previa"} onClick={() => setSecondThird((p) => ({ ...p, placentaLocation: "previa" }))} />
      </FieldGroup>
      {secondThird.placentaLocation === "previa" || secondThird.placentaLocation === "low_lying" ? (
        <FieldGroup label="Степень предлежания / низкого прикрепления">
          <Chip label="Нет" selected={secondThird.placentaPreviaGrade === "none" || !secondThird.placentaPreviaGrade} onClick={() => setSecondThird((p) => ({ ...p, placentaPreviaGrade: "none" }))} />
          <Chip label="Краевое" selected={secondThird.placentaPreviaGrade === "marginal"} onClick={() => setSecondThird((p) => ({ ...p, placentaPreviaGrade: "marginal" }))} />
          <Chip label="Частичное" selected={secondThird.placentaPreviaGrade === "partial"} onClick={() => setSecondThird((p) => ({ ...p, placentaPreviaGrade: "partial" }))} />
          <Chip label="Полное" selected={secondThird.placentaPreviaGrade === "total"} onClick={() => setSecondThird((p) => ({ ...p, placentaPreviaGrade: "total" }))} />
        </FieldGroup>
      ) : null}

      {showAnatomy ? (
        <>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
            Мозг и лицо · II трим. (опц.)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <NumField label="ДМТ, мм" value={secondThird.corpusCallosumLengthMm} onChange={setNum("corpusCallosumLengthMm")} />
            <NumField label="ППП, мм" value={secondThird.cspWidthMm} onChange={setNum("cspWidthMm")} />
            <NumField label="Зр. тракты, мм" value={secondThird.opticTractThicknessMm} onChange={setNum("opticTractThicknessMm")} />
            <NumField label="ККР мозжечка, мм" value={secondThird.cerebellumCrMm} onChange={setNum("cerebellumCrMm")} />
            <NumField label="ПЗР мозжечка, мм" value={secondThird.cerebellumApMm} onChange={setNum("cerebellumApMm")} />
            <NumField label="Сильвиева б., мм" value={secondThird.sylvianDepthMm} onChange={setNum("sylvianDepthMm")} />
            <NumField label="Угол ствол–мозж., °" value={secondThird.cerebellarAngleDeg} onChange={setNum("cerebellarAngleDeg")} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
            Орбиты · тимус · сердце (опц., Прил. 13–20)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <NumField label="Экстраорбит., мм" value={secondThird.orbitExtraMm} onChange={setNum("orbitExtraMm")} />
            <NumField label="Интраорбит., мм" value={secondThird.orbitIntraMm} onChange={setNum("orbitIntraMm")} />
            <NumField label="Диам. глазницы, мм" value={secondThird.orbitDiameterMm} onChange={setNum("orbitDiameterMm")} />
            <NumField label="Периметр тимуса, мм" value={secondThird.thymusPerimeterMm} onChange={setNum("thymusPerimeterMm")} />
            <NumField label="ТТО тимуса (попер.), см" value={secondThird.thymusTransverseCm} onChange={setNum("thymusTransverseCm")} />
            <NumField label="Лев. предсердие, мм" value={secondThird.leftAtriumMm} onChange={setNum("leftAtriumMm")} />
            <NumField label="Прав. предсердие, мм" value={secondThird.rightAtriumMm} onChange={setNum("rightAtriumMm")} />
            <NumField label="Лев. желудочек, мм" value={secondThird.leftVentricleMm} onChange={setNum("leftVentricleMm")} />
            <NumField label="Прав. желудочек, мм" value={secondThird.rightVentricleMm} onChange={setNum("rightVentricleMm")} />
            <NumField label="Диам. аорты, мм" value={secondThird.aortaMm} onChange={setNum("aortaMm")} />
          </div>
        </>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumField label="PI мат. пр." value={secondThird.uterinePiRight} onChange={setNum("uterinePiRight")} />
        <NumField label="PI мат. сл." value={secondThird.uterinePiLeft} onChange={setNum("uterinePiLeft")} />
        <NumField label="PI мат. (ср.)" value={secondThird.uterinePiMean} onChange={setNum("uterinePiMean")} />
        <NumField label="PI АП" value={secondThird.uaPi} onChange={setNum("uaPi")} />
        <NumField label="RI АП (индекс резистентности) · опц." value={secondThird.uaRi} onChange={setNum("uaRi")} />
        <NumField label="PI СМА (среднее)" value={secondThird.mcaPi} onChange={setNum("mcaPi")} />
        <NumField label="PSV СМА · Прил. 38" value={secondThird.mcaPsv} onChange={setNum("mcaPsv")} />
        <NumField label="PI DV" value={secondThird.dvPi} onChange={setNum("dvPi")} />
      </div>

      <FieldGroup label="Внешние половые признаки по УЗИ (фенотип)">
        <Chip
          label="Женский тип"
          selected={secondThird.phenotypicGenitalia === "female_appearance" || secondThird.fetalSex === "female"}
          onClick={() =>
            setSecondThird((p) => ({
              ...p,
              phenotypicGenitalia: "female_appearance",
              fetalSex: "female",
            }))
          }
        />
        <Chip
          label="Мужской тип"
          selected={secondThird.phenotypicGenitalia === "male_appearance" || secondThird.fetalSex === "male"}
          onClick={() =>
            setSecondThird((p) => ({
              ...p,
              phenotypicGenitalia: "male_appearance",
              fetalSex: "male",
            }))
          }
        />
        <Chip
          label="Неоднозначно"
          selected={secondThird.phenotypicGenitalia === "ambiguous"}
          onClick={() => setSecondThird((p) => ({ ...p, phenotypicGenitalia: "ambiguous", fetalSex: "uncertain" }))}
        />
        <Chip
          label="Не оценено"
          selected={
            secondThird.phenotypicGenitalia === "not_assessed" ||
            (!secondThird.phenotypicGenitalia && secondThird.fetalSex === "uncertain")
          }
          onClick={() =>
            setSecondThird((p) => ({
              ...p,
              phenotypicGenitalia: "not_assessed",
              fetalSex: "uncertain",
            }))
          }
        />
      </FieldGroup>
      <p className="text-xs text-[var(--clinical-foreground-muted)]">{SEX_DOCUMENTATION_DISCLAIMER}</p>
      <FieldGroup label="Кариотип / генетика (если известно)">
        <Chip label="Не выполнено" selected={!secondThird.karyotypeDocumentation || secondThird.karyotypeDocumentation === "not_done"} onClick={() => setSecondThird((p) => ({ ...p, karyotypeDocumentation: "not_done" }))} />
        <Chip label="46,XX" selected={secondThird.karyotypeDocumentation === "46XX"} onClick={() => setSecondThird((p) => ({ ...p, karyotypeDocumentation: "46XX" }))} />
        <Chip label="46,XY" selected={secondThird.karyotypeDocumentation === "46XY"} onClick={() => setSecondThird((p) => ({ ...p, karyotypeDocumentation: "46XY" }))} />
        <Chip label="Иное" selected={secondThird.karyotypeDocumentation === "other"} onClick={() => setSecondThird((p) => ({ ...p, karyotypeDocumentation: "other" }))} />
        <Chip
          label="Расхождение"
          selected={Boolean(
            secondThird.karyotypeDocumentation === "discordant" || secondThird.phenotypicKaryotypeDiscordance,
          )}
          onClick={() => setSecondThird((p) => ({ ...p, karyotypeDocumentation: "discordant", phenotypicKaryotypeDiscordance: true }))}
        />
      </FieldGroup>

      <FieldGroup label="Носовые кости">
        <Chip label="Да" selected={secondThird.nasalBoneSeen === true} onClick={() => setSecondThird((p) => ({ ...p, nasalBoneSeen: true }))} />
        <Chip label="Нет" selected={secondThird.nasalBoneSeen === false} onClick={() => setSecondThird((p) => ({ ...p, nasalBoneSeen: false }))} />
      </FieldGroup>

      <FieldGroup label="Желудок">
        <Chip label="Да" selected={secondThird.stomachSeen === true} onClick={() => setSecondThird((p) => ({ ...p, stomachSeen: true }))} />
        <Chip label="Нет" selected={secondThird.stomachSeen === false} onClick={() => setSecondThird((p) => ({ ...p, stomachSeen: false }))} />
      </FieldGroup>

      <FieldGroup label="Мочевой пузырь">
        <Chip label="Да" selected={secondThird.bladderSeen === true} onClick={() => setSecondThird((p) => ({ ...p, bladderSeen: true }))} />
        <Chip label="Нет" selected={secondThird.bladderSeen === false} onClick={() => setSecondThird((p) => ({ ...p, bladderSeen: false }))} />
      </FieldGroup>
    </>
  );
}

function DopplerForm({
  lmpDate,
  onLmpChange,
  doppler,
  setDoppler,
}: {
  lmpDate?: string;
  onLmpChange: (iso: string | undefined) => void;
  doppler: DopplerInput;
  setDoppler: Dispatch<SetStateAction<DopplerInput>>;
}) {
  const setNum = (key: keyof DopplerInput) => (value?: number) => setDoppler((p) => ({ ...p, [key]: value }));

  const gaLabel =
    doppler.gaWeeks !== undefined ? `${doppler.gaWeeks} нед ${doppler.gaDays ?? 0} д` : null;

  const liveDoppler = useMemo(
    () =>
      assessMedvedevDoppler({
        gaDaysTotal:
          doppler.gaWeeks !== undefined ? doppler.gaWeeks * 7 + (doppler.gaDays ?? 0) : null,
        dvPi: doppler.dvPi,
        uterinePiRight: doppler.piRight,
        uterinePiLeft: doppler.piLeft,
        mcaPi: doppler.piMca,
        mcaPsv: doppler.mcaPsv,
        uaRi: doppler.uaRi,
      }),
    [doppler],
  );

  return (
    <div className="space-y-4">
      {gaLabel ? <Badge variant="outline">Срок: {gaLabel}</Badge> : null}
      {!lmpDate ? (
        <LmpDateField label="ДПМ — срок для допплера" value={lmpDate} onChange={onLmpChange} showSummary={false} />
      ) : (
        <GestationalAgeSummary lmpIso={lmpDate} compact />
      )}

      {doppler.gaWeeks !== undefined && liveDoppler.length ? (
        <MedvedevReferencePanel title="Допплер · Прил. 36 / 37 / 38 / 39 / 41" doppler={liveDoppler} compact />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <NumField label="PI маточной справа" value={doppler.piRight} onChange={setNum("piRight")} />
        <NumField label="PI маточной слева" value={doppler.piLeft} onChange={setNum("piLeft")} />
        <NumField label="RI АП (индекс резистентности) · опц." value={doppler.uaRi} onChange={setNum("uaRi")} />
        <NumField label="PI СМА · Прил. 39" value={doppler.piMca} onChange={setNum("piMca")} />
        <NumField label="PSV СМА · Прил. 38" value={doppler.mcaPsv} onChange={setNum("mcaPsv")} />
        <NumField label="PI венозного протока" value={doppler.dvPi} onChange={setNum("dvPi")} />
        <NumField label="PI АП (legacy)" value={doppler.piUmb} onChange={setNum("piUmb")} />
      </div>
      <p className="text-[10px] text-[var(--clinical-foreground-muted)]">
        Для пуповины в справочнике SonoGyn — таблица <strong>RI</strong>, не PI. PI UA — для локальных протоколов.
      </p>
    </div>
  );
}

function CervixForm({
  cervix,
  setCervix,
}: {
  cervix: CervixInput;
  setCervix: Dispatch<SetStateAction<CervixInput>>;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">Трансвагинально · CL</Badge>
        {typeof cervix.lengthMm === "number" && cervix.lengthMm < 25 ? (
          <Badge variant="outline" className="border-amber-400 text-amber-800">
            CL &lt;25 мм
          </Badge>
        ) : null}
        <Button variant="outline" size="sm" asChild>
          <Link href="/tools/calc/ob/cervical-length">Калькулятор CL →</Link>
        </Button>
      </div>
      <NumField label="Длина шейки (CL), мм" value={cervix.lengthMm} onChange={(v) => setCervix((p) => ({ ...p, lengthMm: v }))} />
      <FieldGroup label="Funneling внутреннего зева">
        <Chip label="Нет" selected={cervix.funneling === false} onClick={() => setCervix((p) => ({ ...p, funneling: false }))} />
        <Chip label="Есть" selected={cervix.funneling === true} onClick={() => setCervix((p) => ({ ...p, funneling: true }))} />
      </FieldGroup>
    </>
  );
}

function ScarForm({
  scar,
  setScar,
}: {
  scar: ScarInput;
  setScar: Dispatch<SetStateAction<ScarInput>>;
}) {
  return (
    <>
      <NumField
        label="Толщина миометрия в зоне рубца, мм"
        value={scar.thicknessMm}
        onChange={(v) => setScar((p) => ({ ...p, thicknessMm: v }))}
      />
      <FieldGroup label="Структура рубца">
        <Chip
          label="Однородная"
          selected={scar.structure === "homogeneous"}
          onClick={() => setScar((p) => ({ ...p, structure: "homogeneous" }))}
        />
        <Chip
          label="Неоднородная"
          selected={scar.structure === "heterogeneous"}
          onClick={() => setScar((p) => ({ ...p, structure: "heterogeneous" }))}
        />
      </FieldGroup>
      {typeof scar.thicknessMm === "number" && scar.thicknessMm < 2.5 ? (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          Толщина &lt;2.5 мм — признак несостоятельности рубца по УЗ-критериям. Нужна клиническая корреляция.
        </p>
      ) : null}
    </>
  );
}

function NumField({
  label,
  value,
  onChange,
  measurementMm,
}: {
  label: string;
  value?: number;
  onChange: (value?: number) => void;
  measurementMm?: boolean;
}) {
  const linearMeasure =
    measurementMm ?? (label.includes("мм") || label.includes(" см") || label.includes(", см"));
  return (
    <FieldBlock label={label}>
      <Input
        inputMode="decimal"
        step={linearMeasure ? "0.1" : undefined}
        value={
          value != null ? (linearMeasure ? formatMeasurementDecimal(value) : String(value)) : ""
        }
        onChange={(e) =>
          onChange(linearMeasure ? parseMeasurementMm(e.target.value) : parseNum(e.target.value))
        }
      />
    </FieldBlock>
  );
}

function AssistantOutputPanel({
  out,
  protocolText,
  extra,
  teachMode = true,
}: {
  out: AssistantOutput;
  protocolText: string;
  extra?: ReactNode;
  teachMode?: boolean;
}) {
  return (
    <div className="space-y-4">
      <Card className="border-[var(--clinical-border)]">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--clinical-primary)]" />
            <CardTitle className="text-lg">Ассистивный разбор</CardTitle>
          </div>
          <CardDescription>Следующий шаг: {out.nextPrompt}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {extra}

          {out.missingQuestions.length ? (
            <div className="rounded-xl bg-[var(--clinical-muted)] p-3 text-sm">
              <p className="font-bold">Уточнить:</p>
              <ul className="mt-2 space-y-1 text-[var(--clinical-foreground-muted)]">
                {out.missingQuestions.map((q) => (
                  <li key={q}>• {q}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {out.alerts.length ? (
            <div className="space-y-2">
              {out.alerts.map((alert) => {
                const teach = teachMode ? teachHintForAlert(alert) : null;
                return (
                  <div
                    key={alert}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-100"
                  >
                    <p className="flex gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      {alert}
                    </p>
                    {teach ? (
                      <p className="mt-2 flex gap-1.5 border-t border-red-200/60 pt-2 text-xs italic text-red-800/90 dark:border-red-900/40 dark:text-red-200/90">
                        <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {teach}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <Badge className="bg-emerald-600">Критичных отклонений по введённым данным нет</Badge>
          )}

          {out.hypotheses.length ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">Гипотезы</p>
              <ul className="mt-2 space-y-1 text-sm">
                {out.hypotheses.map((h) => (
                  <li key={h}>• {h}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
              Что должно быть на экране
            </p>
            <ul className="mt-2 space-y-1 text-sm text-[var(--clinical-foreground-muted)]">
              {out.visualHints.map((hint) => (
                <li key={hint}>• {hint}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">Заключение</p>
            <p className="mt-2 text-sm leading-relaxed">{out.conclusion}</p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">Рекомендации</p>
            <ul className="mt-2 space-y-1 text-sm">
              {out.recommendations.map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[var(--clinical-border)]">
        <CardHeader>
          <CardTitle className="text-base">Протокол для вставки</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="max-h-64 overflow-auto rounded-xl bg-[var(--clinical-muted)] p-3 text-xs leading-relaxed whitespace-pre-wrap">
            {protocolText}
          </pre>
          <Button
            type="button"
            size="sm"
            className="gap-2"
            onClick={() => {
              void navigator.clipboard.writeText(protocolText).then(
                () => toast.success("Протокол скопирован"),
                () => toast.error("Не удалось скопировать"),
              );
            }}
          >
            <ClipboardList className="h-4 w-4" />
            Копировать протокол
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        selected
          ? "border-[var(--clinical-primary)] bg-[var(--clinical-primary-muted)] text-[var(--clinical-primary-deep)]"
          : "border-[var(--clinical-border)] text-[var(--clinical-foreground-muted)] hover:bg-[var(--clinical-muted)]",
      )}
    >
      {label}
    </button>
  );
}

function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function MedvedevReferencePanel({
  title,
  markers,
  biometry,
  doppler,
  placentaAfi,
  compact,
  teachMode = true,
  week,
}: {
  title: string;
  markers?: MedvedevMarkerAssessment[];
  biometry?: MedvedevBiometryAssessment[];
  doppler?: MedvedevDopplerAssessment[];
  placentaAfi?: MedvedevPlacentaAfiAssessment[];
  compact?: boolean;
  teachMode?: boolean;
  week?: number;
}) {
  const rows = [
    ...(markers ?? []).map((m) => ({
      key: m.marker,
      label: m.label,
      summary: m.summary,
      percentile: m.percentile,
      flag: m.flag,
    })),
    ...(biometry ?? []).map((m) => ({
      key: String(m.marker),
      label: m.label,
      summary: m.summary,
      percentile: m.percentile,
      flag: m.flag,
    })),
    ...(placentaAfi ?? []).map((m) => ({
      key: m.marker,
      label: m.label,
      summary: m.summary,
      percentile: m.percentile,
      flag: m.flag,
    })),
    ...(doppler ?? []).map((m) => ({
      key: m.marker,
      label: m.label,
      summary: m.summary,
      percentile: m.percentile,
      flag: m.flag,
    })),
  ];

  if (rows.length === 0) return null;

  const sourceNote = doppler?.length
    ? `${MEDVEDEV_DV_SOURCE} · ${MEDVEDEV_DV_LATE_SOURCE} · ${MEDVEDEV_UTA_SOURCE} · ${MEDVEDEV_UA_RI_SOURCE} · ${MEDVEDEV_MCA_SOURCE} · ${MEDVEDEV_MCA_PSV_SOURCE}`
    : placentaAfi?.length
      ? `${MEDVEDEV_AFI_SOURCE} · ${MEDVEDEV_PLACENTA_SOURCE}`
      : biometry?.length
      ? `${MEDVEDEV_BIOMETRY_SOURCE}${biometry.some((b) => b.marker === "corpusCallosum" || b.marker === "csp") ? ` · ${MEDVEDEV_ANATOMY_SOURCE}` : ""}`
      : MEDVEDEV_FIRST_TRIMESTER_SOURCE;

  return (
    <div
      className={cn(
        "rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 dark:border-indigo-900/40 dark:bg-indigo-950/20",
        compact ? "space-y-2" : "space-y-3",
      )}
    >
      <p className="text-xs font-bold text-indigo-950 dark:text-indigo-100">{title}</p>
      <ul className={cn("space-y-2", compact ? "text-xs" : "text-sm")}>
        {rows.map((m) => (
          <li
            key={m.key}
            className={cn(
              "rounded-lg px-2 py-1.5",
              m.flag === "high" && "bg-red-100/80 text-red-950 dark:bg-red-950/30 dark:text-red-100",
              m.flag === "low" && "bg-amber-100/80 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100",
              m.flag === "normal" && "bg-emerald-100/60 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100",
              (m.flag === "unknown" || m.flag === "out_of_range") &&
                "bg-[var(--clinical-muted)] text-[var(--clinical-foreground-muted)]",
            )}
          >
            <span className="font-semibold">{m.label}</span>
            {m.percentile !== undefined ? (
              <span className="ml-2 font-bold">~{m.percentile}-й перц.</span>
            ) : null}
            <p className="mt-0.5 leading-snug opacity-90">{m.summary}</p>
            {teachMode ? (
              <div className="mt-2">
                <MedvedevMarkerTeachInline marker={m.key} week={week} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {!compact ? <p className="text-[10px] text-[var(--clinical-foreground-muted)]">{sourceNote}</p> : null}
    </div>
  );
}

function FieldBlock({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<{ id?: string; "aria-labelledby"?: string }>, {
        id,
      })
    : children;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]"
      >
        {label}
      </label>
      {control}
    </div>
  );
}
