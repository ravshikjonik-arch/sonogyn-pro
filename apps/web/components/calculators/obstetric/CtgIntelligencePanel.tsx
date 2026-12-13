"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { ClinicalCdssDisclaimer } from "@/components/clinical/ClinicalCdssDisclaimer";
import { Button } from "@/components/ui/button";
import { analyze } from "@/lib/ctg/analyze.js";

type ExamType = "INTRAPARTUM" | "ANTENATAL";
type Tri = "" | "true" | "false";

type FormState = {
  examType: ExamType;
  protocol: string;
  signalAdequate: boolean;
  gestationalAgeWeeks: string;
  baselineBpm: string;
  baselineDurationMin: string;
  baselineUndeterminable: boolean;
  baselineRiseAtLeast20: boolean;
  labourStage: "" | "first" | "active_second";
  variabilityBpm: string;
  variabilityDurationMin: string;
  sinusoidal: boolean;
  sinusoidalDurationMin: string;
  reducedVariabilityInsideDeceleration: boolean;
  decelerationType: "" | "none" | "early" | "variable" | "late" | "prolonged";
  decelerationsRepetitive: Tri;
  decelerationPatternDurationMin: string;
  prolongedDecelerationMin: string;
  variableConcerning: Tri;
  acuteBradycardia: boolean;
  contractionsPer10Min: string;
  reducedRestingTime: Tri;
  hypertonus: boolean;
  accelerationsPresent: Tri;
};

type Report = ReturnType<typeof analyze>;

const EMPTY: FormState = {
  examType: "INTRAPARTUM",
  protocol: "NICE_NG229",
  signalAdequate: true,
  gestationalAgeWeeks: "",
  baselineBpm: "",
  baselineDurationMin: "",
  baselineUndeterminable: false,
  baselineRiseAtLeast20: false,
  labourStage: "",
  variabilityBpm: "",
  variabilityDurationMin: "",
  sinusoidal: false,
  sinusoidalDurationMin: "",
  reducedVariabilityInsideDeceleration: false,
  decelerationType: "",
  decelerationsRepetitive: "",
  decelerationPatternDurationMin: "",
  prolongedDecelerationMin: "",
  variableConcerning: "",
  acuteBradycardia: false,
  contractionsPer10Min: "",
  reducedRestingTime: "",
  hypertonus: false,
  accelerationsPresent: "",
};

const EXAMPLES: { label: string; values: Partial<FormState> }[] = [
  {
    label: "Норма NICE",
    values: {
      examType: "INTRAPARTUM",
      protocol: "NICE_NG229",
      signalAdequate: true,
      baselineBpm: "140",
      variabilityBpm: "10",
      decelerationType: "none",
      contractionsPer10Min: "3",
      accelerationsPresent: "true",
      labourStage: "first",
    },
  },
  {
    label: "Поздние, NICE",
    values: {
      examType: "INTRAPARTUM",
      protocol: "NICE_NG229",
      signalAdequate: true,
      baselineBpm: "140",
      variabilityBpm: "10",
      decelerationType: "late",
      decelerationsRepetitive: "false",
      contractionsPer10Min: "3",
      labourStage: "first",
    },
  },
  {
    label: "Тахикардия, FIGO",
    values: {
      examType: "INTRAPARTUM",
      protocol: "FIGO_CTG_2015",
      signalAdequate: true,
      baselineBpm: "170",
      baselineDurationMin: "20",
      variabilityBpm: "10",
      decelerationType: "none",
      contractionsPer10Min: "3",
    },
  },
  {
    label: "Категория III, ACOG",
    values: {
      examType: "INTRAPARTUM",
      protocol: "ACOG_CPG_10",
      signalAdequate: true,
      baselineBpm: "140",
      variabilityBpm: "0",
      decelerationType: "late",
      decelerationsRepetitive: "true",
      contractionsPer10Min: "3",
    },
  },
  {
    label: "До родов",
    values: {
      examType: "ANTENATAL",
      protocol: "DAWES_REDMAN",
      signalAdequate: true,
      baselineBpm: "140",
      variabilityBpm: "10",
      decelerationType: "none",
    },
  },
];

function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function triOrNull(value: Tri): boolean | null {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

function toInput(form: FormState) {
  return {
    examType: form.examType,
    protocol: form.protocol,
    signalAdequate: form.signalAdequate,
    gestationalAgeWeeks: numberOrNull(form.gestationalAgeWeeks),
    baselineBpm: numberOrNull(form.baselineBpm),
    baselineDurationMin: numberOrNull(form.baselineDurationMin),
    baselineUndeterminable: form.baselineUndeterminable,
    baselineRiseAtLeast20: form.baselineRiseAtLeast20,
    labourStage: form.labourStage || null,
    variabilityBpm: numberOrNull(form.variabilityBpm),
    variabilityDurationMin: numberOrNull(form.variabilityDurationMin),
    sinusoidal: form.sinusoidal,
    sinusoidalDurationMin: numberOrNull(form.sinusoidalDurationMin),
    reducedVariabilityInsideDeceleration: form.reducedVariabilityInsideDeceleration,
    decelerationType: form.decelerationType || null,
    decelerationsRepetitive: triOrNull(form.decelerationsRepetitive),
    decelerationPatternDurationMin: numberOrNull(form.decelerationPatternDurationMin),
    prolongedDecelerationMin: numberOrNull(form.prolongedDecelerationMin),
    variableConcerning: triOrNull(form.variableConcerning),
    acuteBradycardia: form.acuteBradycardia,
    contractionsPer10Min: numberOrNull(form.contractionsPer10Min),
    reducedRestingTime: triOrNull(form.reducedRestingTime),
    hypertonus: form.hypertonus,
    accelerationsPresent: triOrNull(form.accelerationsPresent),
  };
}

function statusText(status: string): string {
  if (status === "READY") return "Класс посчитан по выбранному стандарту";
  if (status === "INSUFFICIENT_DATA") return "Данных недостаточно, класс не поставлен";
  if (status === "NEEDS_REVIEW") return "Нужна проверка, класс не поставлен";
  if (status === "REJECTED") return "Этот стандарт к такой записи не применяется";
  if (status === "UNAVAILABLE") return "Алгоритм для этой записи недоступен";
  return "Разбор не завершён";
}

function classTone(classification: string | null): string {
  if (classification === "normal" || classification === "I") return "text-[var(--clinical-primary)]";
  if (classification === "suspicious" || classification === "II") return "text-[var(--clinical-foreground)]";
  if (classification === "pathological" || classification === "III") return "text-[var(--danger)]";
  return "text-[var(--clinical-foreground)]";
}

const fieldClass =
  "mt-1 w-full rounded-md border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2 text-sm text-[var(--clinical-foreground)]";
const labelClass = "block text-xs text-[var(--clinical-foreground-muted)]";

export function CtgIntelligencePanel() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [report, setReport] = useState<Report | null>(null);

  function patch(partial: Partial<FormState>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  function run(next: FormState) {
    setForm(next);
    setReport(analyze(toInput(next)));
  }

  return (
    <div className="mx-auto min-h-[100dvh] max-w-lg space-y-5 px-4 py-6 pb-28">
      <header className="space-y-2">
        <Link href="/tools/obstetrics" className="text-sm font-medium text-[var(--clinical-foreground-muted)]">
          ← Акушерство
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--clinical-foreground)]">Разбор КТГ</h1>
        <p className="text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          Параметры вводите сами. Снимок программа не читает и числа не достраивает. Запись на сервере не сохраняется.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <Button
            key={example.label}
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => run({ ...EMPTY, ...example.values })}
          >
            {example.label}
          </Button>
        ))}
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setReport(analyze(toInput(form)));
        }}
      >
        <Section title="Запись">
          <label className={labelClass}>
            Тип
            <select
              className={fieldClass}
              value={form.examType}
              onChange={(event) => patch({ examType: event.target.value as ExamType })}
            >
              <option value="INTRAPARTUM">В родах</option>
              <option value="ANTENATAL">До родов</option>
            </select>
          </label>
          <label className={labelClass}>
            Один стандарт
            <select className={fieldClass} value={form.protocol} onChange={(event) => patch({ protocol: event.target.value })}>
              <option value="NICE_NG229">NICE NG229, только роды</option>
              <option value="FIGO_CTG_2015">FIGO CTG 2015, только роды</option>
              <option value="ACOG_CPG_10">ACOG № 10, октябрь 2025, только роды</option>
              <option value="DAWES_REDMAN">Dawes–Redman, только до родов, здесь недоступен</option>
            </select>
          </label>
          <label className={labelClass}>
            Срок, недели, если известен
            <input
              className={fieldClass}
              inputMode="numeric"
              value={form.gestationalAgeWeeks}
              onChange={(event) => patch({ gestationalAgeWeeks: event.target.value })}
            />
          </label>
          <Check
            checked={form.signalAdequate}
            onChange={(checked) => patch({ signalAdequate: checked })}
            label="Запись пригодна для чтения"
          />
        </Section>

        <Section title="Базальная частота">
          <NumberField label="Удары в минуту" value={form.baselineBpm} onChange={(value) => patch({ baselineBpm: value })} />
          <NumberField
            label="Сколько минут держится эта база"
            value={form.baselineDurationMin}
            onChange={(value) => patch({ baselineDurationMin: value })}
          />
          <Check
            checked={form.baselineUndeterminable}
            onChange={(checked) => patch({ baselineUndeterminable: checked })}
            label="Базу определить нельзя"
          />
          <Check
            checked={form.baselineRiseAtLeast20}
            onChange={(checked) => patch({ baselineRiseAtLeast20: checked })}
            label="База выросла на 20 уд/мин или больше от начала родов или от осмотра час назад"
          />
          <label className={labelClass}>
            Период родов
            <select
              className={fieldClass}
              value={form.labourStage}
              onChange={(event) => patch({ labourStage: event.target.value as FormState["labourStage"] })}
            >
              <option value="">Не указан</option>
              <option value="first">Не активный второй период</option>
              <option value="active_second">Активный второй период</option>
            </select>
          </label>
        </Section>

        <Section title="Вариабельность">
          <NumberField label="Размах, удары в минуту" value={form.variabilityBpm} onChange={(value) => patch({ variabilityBpm: value })} />
          <NumberField
            label="Сколько минут держится такой размах"
            value={form.variabilityDurationMin}
            onChange={(value) => patch({ variabilityDurationMin: value })}
          />
          <Check checked={form.sinusoidal} onChange={(checked) => patch({ sinusoidal: checked })} label="Синусоидальный ритм" />
          <NumberField
            label="Длительность синусоидального ритма, минуты"
            value={form.sinusoidalDurationMin}
            onChange={(value) => patch({ sinusoidalDurationMin: value })}
          />
          <Check
            checked={form.reducedVariabilityInsideDeceleration}
            onChange={(checked) => patch({ reducedVariabilityInsideDeceleration: checked })}
            label="Внутри децелераций вариабельность снижена"
          />
        </Section>

        <Section title="Децелерации">
          <label className={labelClass}>
            Тип
            <select
              className={fieldClass}
              value={form.decelerationType}
              onChange={(event) => patch({ decelerationType: event.target.value as FormState["decelerationType"] })}
            >
              <option value="">Не выбрано</option>
              <option value="none">Нет</option>
              <option value="early">Ранние</option>
              <option value="variable">Вариабельные</option>
              <option value="late">Поздние</option>
              <option value="prolonged">Пролонгированные</option>
            </select>
          </label>
          <TriField
            label="Повторные, больше чем с половиной схваток"
            value={form.decelerationsRepetitive}
            onChange={(value) => patch({ decelerationsRepetitive: value })}
          />
          <NumberField
            label="Сколько минут виден этот рисунок"
            value={form.decelerationPatternDurationMin}
            onChange={(value) => patch({ decelerationPatternDurationMin: value })}
          />
          <NumberField
            label="Длина одной пролонгированной децелерации, минуты"
            value={form.prolongedDecelerationMin}
            onChange={(value) => patch({ prolongedDecelerationMin: value })}
          />
          <TriField
            label="У вариабельных есть настораживающие черты NICE: дольше 60 секунд, медленный возврат, потеря плеча или низкая вариабельность внутри"
            value={form.variableConcerning}
            onChange={(value) => patch({ variableConcerning: value })}
          />
          <Check
            checked={form.acuteBradycardia}
            onChange={(checked) => patch({ acuteBradycardia: checked })}
            label="Острая брадикардия"
          />
        </Section>

        <Section title="Схватки и акцелерации">
          <NumberField
            label="Схваток за 10 минут"
            value={form.contractionsPer10Min}
            onChange={(value) => patch({ contractionsPer10Min: value })}
          />
          <TriField
            label="Покой между схватками укорочен"
            value={form.reducedRestingTime}
            onChange={(value) => patch({ reducedRestingTime: value })}
          />
          <Check checked={form.hypertonus} onChange={(checked) => patch({ hypertonus: checked })} label="Гипертонус" />
          <TriField
            label="Акцелерации"
            value={form.accelerationsPresent}
            yes="Есть"
            no="Нет"
            onChange={(value) => patch({ accelerationsPresent: value })}
          />
        </Section>

        <div className="flex gap-2">
          <Button type="submit">Разобрать</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setForm(EMPTY);
              setReport(null);
            }}
          >
            Очистить
          </Button>
        </div>
      </form>

      <section className="space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4" aria-live="polite">
        {report ? <ReportView report={report} /> : <p className="text-sm text-[var(--clinical-foreground-muted)]">Пустое поле не превращается в норму.</p>}
      </section>

      <ClinicalCdssDisclaimer />
    </div>
  );
}

function ReportView({ report }: { report: Report }) {
  return (
    <>
      <p className="text-xs text-[var(--clinical-foreground-muted)]">{statusText(report.status)}</p>
      {report.classificationLabel ? (
        <h2 className={`text-2xl font-semibold ${classTone(report.classification)}`}>{report.classificationLabel}</h2>
      ) : null}
      {report.protocolVersion ? <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{report.protocolVersion}</p> : null}
      <ReportList title="Как это посчитано" items={report.explanations} />
      <ReportList title="На что смотреть" items={report.warnings} />
      <ReportList title="Границы разбора" items={report.limitations} />
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{report.disclaimer}</p>
    </>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-[var(--clinical-foreground)]">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm leading-relaxed text-[var(--clinical-foreground)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
      <legend className="px-1 text-sm font-semibold text-[var(--clinical-foreground)]">{title}</legend>
      {children}
    </fieldset>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className={labelClass}>
      {label}
      <input className={fieldClass} inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="flex items-start gap-2 text-sm text-[var(--clinical-foreground)]">
      <input className="mt-1" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function TriField({
  label,
  value,
  onChange,
  yes = "Да",
  no = "Нет",
}: {
  label: string;
  value: Tri;
  onChange: (value: Tri) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <select className={fieldClass} value={value} onChange={(event) => onChange(event.target.value as Tri)}>
        <option value="">Не указано</option>
        <option value="false">{no}</option>
        <option value="true">{yes}</option>
      </select>
    </label>
  );
}
