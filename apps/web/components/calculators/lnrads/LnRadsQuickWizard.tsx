"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveCalculatorEntry } from "@/app/actions/calculator-actions";
import { useLnRadsFlow } from "@/components/calculators/lnrads/LnRadsFlowContext";
import { CalcChip, CalcStepCard, CalcSubLabel } from "@/components/calculators/shared/calc-ui";
import { DecimalMmInput } from "@/components/calculators/shared/DecimalMmInput";
import { DocumentExportToolbar } from "@/components/reporting/DocumentExportToolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DOPPLER_OPTIONS,
  LN_RADS_VERSION,
  enrichEngineResult,
  formatLnAxesRu,
  formatLnRatio,
  generateStructuredReport,
  lnRadsOptions,
  type LnRadsInput,
  type LnReportLevel,
} from "@/lib/ln-rads-us";
import { plainTextToDocumentSpec } from "@/lib/reporting/document-spec-builders";

const STEPS = [
  { id: 1, title: "Область и размер" },
  { id: 2, title: "Морфология" },
  { id: 3, title: "Допплер и дополнительные признаки" },
  { id: 4, title: "Результат и протокол" },
] as const;

function ChipField({
  options,
  value,
  onChange,
}: {
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <CalcChip key={opt.value} label={opt.label} selected={value === opt.value} onClick={() => onChange(opt.value)} />
      ))}
    </div>
  );
}

export function LnRadsQuickWizard() {
  const { input, setInput, step, setStep } = useLnRadsFlow();
  const [pending, startTransition] = useTransition();
  const [reportLevel, setReportLevel] = useState<LnReportLevel>("standard");

  const setField = useCallback(
    <K extends keyof LnRadsInput>(key: K, value: LnRadsInput[K]) => {
      setInput((prev) => ({ ...prev, [key]: value }));
    },
    [setInput],
  );

  const engine = useMemo(() => enrichEngineResult(input), [input]);
  const report = useMemo(() => generateStructuredReport(input, { level: reportLevel }), [input, reportLevel]);

  const exportSpec = useMemo(
    () =>
      plainTextToDocumentSpec({
        filenameBase: `ln-rads-${engine.category}`,
        title: report.title,
        meta: [
          { label: "Версия правил", value: LN_RADS_VERSION },
          { label: "Категория", value: `LN-RADS ${engine.category}` },
          { label: "Риск", value: engine.malignancyRisk },
        ],
        text: report.plainText,
      }),
    [engine.category, engine.malignancyRisk, report.plainText, report.title],
  );

  const save = () => {
    startTransition(() => {
      void saveCalculatorEntry({
        slug: "ln-rads",
        calculatorCode: "LN_RADS",
        payload: { input, report, engine: { category: engine.category, score: engine.score } },
        summary: `LN-RADS ${engine.category}`,
      }).then((res) => {
        if (res.ok) toast.success("Сохранено");
        else toast.error(res.message);
      });
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4 lg:p-8">
      <div className="flex flex-wrap gap-2">
        {STEPS.map((s) => (
          <Button
            key={s.id}
            type="button"
            size="sm"
            variant={step === s.id ? "default" : "outline"}
            className="rounded-full text-xs"
            onClick={() => setStep(s.id)}
          >
            {s.id}. {s.title}
          </Button>
        ))}
      </div>

      {step === 1 ? (
        <CalcStepCard title="Область и размеры" required>
          <CalcSubLabel>Область</CalcSubLabel>
          <ChipField
            options={lnRadsOptions.region}
            value={input.region}
            onChange={(v) => setField("region", v as LnRadsInput["region"])}
          />
          <CalcSubLabel>Длинная ось / короткая ось (мм)</CalcSubLabel>
          <div className="flex flex-wrap gap-2">
            <DecimalMmInput
              value={input.longAxisMm}
              onChange={(v) => setField("longAxisMm", v ?? 0)}
              className="w-28"
              ariaLabel="Длинная ось, мм"
            />
            <DecimalMmInput
              value={input.shortAxisMm}
              onChange={(v) => setField("shortAxisMm", v ?? 0)}
              className="w-28"
              ariaLabel="Короткая ось, мм"
            />
          </div>
          <p className="text-xs font-semibold text-[var(--clinical-foreground-muted)]" aria-live="polite">
            Размеры: {formatLnAxesRu(input.longAxisMm, input.shortAxisMm)}
          </p>
          {engine.sizeAnalysis.lsRatio !== null ? (
            <p className="text-sm">
              L/S = <strong>{formatLnRatio(engine.sizeAnalysis.lsRatio)}</strong> — {engine.sizeAnalysis.interpretation}
            </p>
          ) : null}
          <CalcSubLabel>Толщина коры (мм, необязательно)</CalcSubLabel>
          <DecimalMmInput
            value={input.cortexThicknessMm}
            onChange={(v) => setField("cortexThicknessMm", v)}
            className="w-28"
            ariaLabel="Толщина коры, мм"
          />
        </CalcStepCard>
      ) : null}

      {step === 2 ? (
        <>
          <CalcStepCard title="Форма и капсула">
            <CalcSubLabel>Форма</CalcSubLabel>
            <ChipField options={lnRadsOptions.shape} value={input.shape} onChange={(v) => setField("shape", v as LnRadsInput["shape"])} />
            <CalcSubLabel>Капсула</CalcSubLabel>
            <ChipField options={lnRadsOptions.capsule} value={input.capsule} onChange={(v) => setField("capsule", v as LnRadsInput["capsule"])} />
          </CalcStepCard>
          <CalcStepCard title="Ворота, кора, эхогенность, архитектоника">
            <CalcSubLabel>Ворота</CalcSubLabel>
            <ChipField options={lnRadsOptions.hilum} value={input.hilum} onChange={(v) => setField("hilum", v as LnRadsInput["hilum"])} />
            <CalcSubLabel>Кора</CalcSubLabel>
            <ChipField options={lnRadsOptions.cortex} value={input.cortex} onChange={(v) => setField("cortex", v as LnRadsInput["cortex"])} />
            <CalcSubLabel>Эхогенность</CalcSubLabel>
            <ChipField
              options={lnRadsOptions.echogenicity}
              value={input.echogenicity}
              onChange={(v) => setField("echogenicity", v as LnRadsInput["echogenicity"])}
            />
            <CalcSubLabel>Архитектоника</CalcSubLabel>
            <ChipField
              options={lnRadsOptions.architecture}
              value={input.architecture}
              onChange={(v) => setField("architecture", v as LnRadsInput["architecture"])}
            />
          </CalcStepCard>
        </>
      ) : null}

      {step === 3 ? (
        <CalcStepCard title="Допплер и дополнительные признаки">
          <CalcSubLabel>Васкуляризация (цветовой допплер)</CalcSubLabel>
          <ChipField
            options={DOPPLER_OPTIONS}
            value={input.vascularity}
            onChange={(v) => setField("vascularity", v as LnRadsInput["vascularity"])}
          />
          <p className="text-xs text-[var(--clinical-foreground-muted)]">{engine.dopplerAnalysis.teachingExplanation}</p>
          <CalcSubLabel>Кальцинаты</CalcSubLabel>
          <ChipField
            options={lnRadsOptions.calcifications}
            value={input.calcifications}
            onChange={(v) => setField("calcifications", v as LnRadsInput["calcifications"])}
          />
          <CalcSubLabel>Некроз, кистозный компонент, экстракапсулярное распространение, слияние</CalcSubLabel>
          <ChipField
            options={lnRadsOptions.necrosis}
            value={input.necrosis}
            onChange={(v) => setField("necrosis", v as LnRadsInput["necrosis"])}
          />
          <ChipField
            options={lnRadsOptions.cysticDegeneration}
            value={input.cysticDegeneration}
            onChange={(v) => setField("cysticDegeneration", v as LnRadsInput["cysticDegeneration"])}
          />
          <ChipField
            options={lnRadsOptions.extracapsularExtension}
            value={input.extracapsularExtension}
            onChange={(v) => setField("extracapsularExtension", v as LnRadsInput["extracapsularExtension"])}
          />
          <ChipField
            options={lnRadsOptions.matting}
            value={input.matting}
            onChange={(v) => setField("matting", v as LnRadsInput["matting"])}
          />
          <CalcSubLabel>Эластография / CEUS</CalcSubLabel>
          <ChipField
            options={lnRadsOptions.elastography}
            value={input.elastography ?? "not_assessed"}
            onChange={(v) => setField("elastography", v as LnRadsInput["elastography"])}
          />
          <ChipField
            options={lnRadsOptions.ceus}
            value={input.ceus ?? "not_assessed"}
            onChange={(v) => setField("ceus", v as LnRadsInput["ceus"])}
          />
        </CalcStepCard>
      ) : null}

      {step === 4 ? (
        <div className="space-y-4">
          <CalcStepCard title="Результат LN-RADS">
            <div className="flex flex-wrap gap-2">
              <Badge className="text-base">LN-RADS {engine.category}</Badge>
              <Badge variant="outline">Балл: {engine.score}</Badge>
              <Badge variant="outline">Риск: {engine.malignancyRisk}</Badge>
              {engine.biopsyRecommended ? <Badge variant="destructive">Рекомендована биопсия</Badge> : null}
            </div>
            <p className="mt-2 text-sm font-bold">{engine.title}</p>
            <p className="text-sm">{engine.management}</p>
            {engine.redFlags.length ? (
              <div className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-900">
                <p className="font-bold">Тревожные признаки:</p>
                <ul className="list-inside list-disc">{engine.redFlags.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            ) : null}
            {engine.differential.mostLikely.length ? (
              <div className="mt-2">
                <p className="text-sm font-bold">Дифференциальный ряд:</p>
                <p className="text-sm">{engine.differential.mostLikely.map((p) => p.nameRu).join(", ")}</p>
              </div>
            ) : null}
            <p className="mt-2 text-xs text-[var(--clinical-foreground-muted)]">{engine.decisionPath.join(" · ")}</p>
          </CalcStepCard>

          <CalcStepCard title="Структурированное заключение">
            <div className="mb-2 flex flex-wrap gap-2">
              {([
                ["short", "Кратко"],
                ["standard", "Стандарт"],
                ["expert", "Подробно"],
              ] as const).map(([lvl, label]) => (
                <CalcChip key={lvl} label={label} selected={reportLevel === lvl} onClick={() => setReportLevel(lvl)} />
              ))}
            </div>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs">{report.plainText}</pre>
            <DocumentExportToolbar spec={exportSpec} className="mt-3" />
            <Button type="button" className="mt-2" disabled={pending} onClick={save}>
              Сохранить в историю
            </Button>
          </CalcStepCard>
        </div>
      ) : null}

      <div className="flex justify-between pb-8">
        <Button type="button" variant="outline" disabled={step <= 1} onClick={() => setStep(step - 1)}>
          ← Back
        </Button>
        <Button type="button" disabled={step >= 4} onClick={() => setStep(step + 1)}>
          Next →
        </Button>
      </div>
    </div>
  );
}