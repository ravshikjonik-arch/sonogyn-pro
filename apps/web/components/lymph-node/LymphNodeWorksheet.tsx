"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  LYMPH_NODE_LOCATIONS,
  describeLymphNodeWorksheet,
  emptyLymphNodeWorksheet,
  formatCaliperMillimetres,
  formatOneDecimalComma,
  isLymphNodeDescriptionComplete,
  lymphNodeLimitations,
  lymphNodeLongShortRatio,
  objectContainContentBox,
  segmentMillimetres,
  segmentPixels,
  type ElastographyUnit,
  type LymphCaliperPoint,
  type LymphNodeContourValue,
  type LymphNodeEchogenicityValue,
  type LymphNodeHilumValue,
  type LymphNodeHomogeneityValue,
  type LymphNodeLocationId,
  type LymphNodeShapeValue,
  type LymphNodeVascularity,
  type LymphNodeWorksheet as LymphNodeWorksheetState,
  type MorphologyAssessment,
  type ObjectContainBox,
} from "@/lib/lymph-node/describe-lymph-node";

const controlClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]";

const chipClass = `${controlClass} rounded-full border px-3 py-1 text-sm font-semibold`;

const ASSESSMENTS: { id: MorphologyAssessment; label: string }[] = [
  { id: "not_assessed", label: "не оценено" },
  { id: "detected", label: "выявлено" },
  { id: "not_detected", label: "не выявлено" },
  { id: "unknown", label: "неясно" },
];

const SHAPE_VALUES: { id: LymphNodeShapeValue; label: string }[] = [
  { id: "oval", label: "овальная" },
  { id: "round", label: "округлая" },
  { id: "irregular", label: "неправильная" },
];

const CONTOUR_VALUES: { id: LymphNodeContourValue; label: string }[] = [
  { id: "smooth", label: "ровный" },
  { id: "uneven", label: "неровный" },
];

const ECHO_VALUES: { id: LymphNodeEchogenicityValue; label: string }[] = [
  { id: "hypoechoic", label: "гипоэхогенный" },
  { id: "isoechoic", label: "изоэхогенный" },
  { id: "hyperechoic", label: "гиперэхогенный" },
];

const HOMOGENEITY_VALUES: { id: LymphNodeHomogeneityValue; label: string }[] = [
  { id: "homogeneous", label: "однородная" },
  { id: "heterogeneous", label: "неоднородная" },
];

const HILUM_VALUES: { id: LymphNodeHilumValue; label: string }[] = [
  { id: "preserved", label: "сохранены" },
  { id: "displaced", label: "смещены" },
  { id: "not_identified", label: "не определяются" },
];

const VASCULAR_VALUES: { id: Exclude<LymphNodeVascularity, "not_assessed">; label: string }[] = [
  { id: "hilar", label: "воротный" },
  { id: "peripheral", label: "периферический" },
  { id: "mixed", label: "смешанный" },
  { id: "avascular", label: "аваскулярный" },
  { id: "unclear", label: "неясно" },
];

const VASCULAR_OPTIONS: { id: LymphNodeVascularity; label: string }[] = [
  { id: "not_assessed", label: "не оценено" },
  ...VASCULAR_VALUES,
];

const FRAME_TABS = [
  { id: "gray", label: "Серошкальный", hint: "Шаг 1 из 3. Серошкальный кадр: размеры и структура." },
  { id: "cdi", label: "ЦДК", hint: "Шаг 2 из 3. ЦДК." },
  { id: "edi", label: "ЭДК", hint: "Шаг 3 из 3. ЭДК." },
] as const;

type FrameKey = (typeof FRAME_TABS)[number]["id"];

type LocalFrame = {
  file: File | null;
  phiClear: boolean;
};

const CALIPER_TOOLS = [
  { id: "scale", label: "Шкала", mark: "Ш" },
  { id: "long", label: "Длинная ось", mark: "Д" },
  { id: "short", label: "Короткая ось", mark: "К" },
] as const;

type CaliperTool = (typeof CALIPER_TOOLS)[number]["id"];
type CaliperSegment = { a: LymphCaliperPoint; b: LymphCaliperPoint };

const EMPTY_SEGMENTS: Record<CaliperTool, CaliperSegment | null> = {
  scale: null,
  long: null,
  short: null,
};

function caliperDash(tool: CaliperTool): string | undefined {
  if (tool === "long") return "7 4";
  if (tool === "short") return "2 3";
  return undefined;
}

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function useBrowserObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => {
      URL.revokeObjectURL(next);
    };
  }, [file]);
  return url;
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!trimmed || trimmed === "." || trimmed === "-" || trimmed === "-.") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

function chipTone(active: boolean): string {
  return active
    ? "border-[var(--clinical-primary)] bg-[var(--clinical-muted)] text-[var(--clinical-primary-deep)]"
    : "border-[var(--clinical-border)] bg-[var(--clinical-card)] text-[var(--clinical-foreground)]";
}

function ChoiceChips<T extends string>({
  legend,
  value,
  options,
  onChange,
  disabled = false,
}: {
  legend: string;
  value: T | null;
  options: readonly { id: T; label: string }[];
  onChange: (id: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2 disabled:opacity-60">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex min-w-0 flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`${chipClass} ${chipTone(value === option.id)}`}
            aria-pressed={value === option.id}
            disabled={disabled}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function MillimetreField({
  id,
  label,
  value,
  onChange,
  placeholder = "мм",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label htmlFor={id} className="block min-w-0 text-sm font-semibold">
      {label}
      <Input
        id={id}
        className="mt-1 min-w-0 max-w-full"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function GrayCaliperStage({
  src,
  segments,
  pending,
  onPlace,
  onNaturalSize,
}: {
  src: string;
  segments: Record<CaliperTool, CaliperSegment | null>;
  pending: LymphCaliperPoint | null;
  onPlace: (point: LymphCaliperPoint) => void;
  onNaturalSize: (size: { width: number; height: number }) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const naturalRef = useRef<{ width: number; height: number } | null>(null);
  const [box, setBox] = useState<ObjectContainBox | null>(null);
  const [cursor, setCursor] = useState<LymphCaliperPoint>({ x: 0.5, y: 0.5 });
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      const natural = naturalRef.current;
      if (!natural) return;
      const rect = node.getBoundingClientRect();
      setBox(objectContainContentBox(rect.width, rect.height, natural.width, natural.height));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [src]);

  function publishNatural(width: number, height: number) {
    const size = { width, height };
    naturalRef.current = size;
    onNaturalSize(size);
    const node = stageRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    setBox(objectContainContentBox(rect.width, rect.height, width, height));
  }

  function pointFromClient(clientX: number, clientY: number): LymphCaliperPoint | null {
    const node = stageRef.current;
    const natural = naturalRef.current;
    if (!node || !natural) return null;
    const rect = node.getBoundingClientRect();
    const content = objectContainContentBox(rect.width, rect.height, natural.width, natural.height);
    if (!content) return null;
    const x = (clientX - rect.left - content.left) / content.width;
    const y = (clientY - rect.top - content.top) / content.height;
    if (x < 0 || y < 0 || x > 1 || y > 1) return null;
    return { x, y };
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const point = pointFromClient(event.clientX, event.clientY);
    if (!point) return;
    setCursor(point);
    onPlace(point);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.05 : 0.01;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((current) => ({
        x: clamp01(current.x + (event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0)),
        y: clamp01(current.y + (event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0)),
      }));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPlace(cursor);
    }
  }

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      aria-label="Калиперы серошкального кадра. Два нажатия замыкают отрезок. Стрелки двигают точку, Enter ставит её."
      className={`relative h-64 w-full max-w-full touch-none ${controlClass}`}
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {/* Object URL stays in this browser. next/image would try to optimize a file that must not leave the page. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Локальный просмотр серошкального кадра на этом экране"
        className="pointer-events-none h-full w-full object-contain"
        draggable={false}
        onLoad={(event) => publishNatural(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)}
      />
      {box ? (
        <svg
          className="pointer-events-none absolute"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
          width={box.width}
          height={box.height}
          aria-hidden="true"
        >
          {CALIPER_TOOLS.map((item) => {
            const segment = segments[item.id];
            if (!segment) return null;
            const x1 = segment.a.x * box.width;
            const y1 = segment.a.y * box.height;
            const x2 = segment.b.x * box.width;
            const y2 = segment.b.y * box.height;
            const labelX = (x1 + x2) / 2;
            const labelY = (y1 + y2) / 2;
            return (
              <g key={item.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--clinical-primary)"
                  strokeWidth={2}
                  strokeDasharray={caliperDash(item.id)}
                />
                <circle cx={x1} cy={y1} r={4} fill="var(--clinical-card)" stroke="var(--clinical-primary)" strokeWidth={2} />
                <circle cx={x2} cy={y2} r={4} fill="var(--clinical-card)" stroke="var(--clinical-primary)" strokeWidth={2} />
                <rect x={labelX - 8} y={labelY - 8} width={16} height={16} rx={4} fill="var(--clinical-card)" stroke="var(--clinical-primary)" />
                <text
                  x={labelX}
                  y={labelY}
                  fill="var(--clinical-foreground)"
                  fontSize={12}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {item.mark}
                </text>
              </g>
            );
          })}
          {pending ? <circle cx={pending.x * box.width} cy={pending.y * box.height} r={4} fill="var(--clinical-primary)" /> : null}
          {focused ? (
            <g>
              <line
                x1={cursor.x * box.width - 8}
                y1={cursor.y * box.height}
                x2={cursor.x * box.width + 8}
                y2={cursor.y * box.height}
                stroke="var(--clinical-foreground)"
                strokeWidth={1}
              />
              <line
                x1={cursor.x * box.width}
                y1={cursor.y * box.height - 8}
                x2={cursor.x * box.width}
                y2={cursor.y * box.height + 8}
                stroke="var(--clinical-foreground)"
                strokeWidth={1}
              />
            </g>
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}

export function LymphNodeWorksheet() {
  const grayPhiId = useId();
  const cdiPhiId = useId();
  const ediPhiId = useId();
  const grayFileRef = useRef<HTMLInputElement>(null);
  const cdiFileRef = useRef<HTMLInputElement>(null);
  const ediFileRef = useRef<HTMLInputElement>(null);
  const phiIds: Record<FrameKey, string> = { gray: grayPhiId, cdi: cdiPhiId, edi: ediPhiId };
  const [worksheet, setWorksheet] = useState<LymphNodeWorksheetState>(emptyLymphNodeWorksheet);
  const [longRaw, setLongRaw] = useState("");
  const [shortRaw, setShortRaw] = useState("");
  const [cortexRaw, setCortexRaw] = useState("");
  const [elastoRaw, setElastoRaw] = useState("");
  const [scaleRaw, setScaleRaw] = useState("10");
  const [activeFrame, setActiveFrame] = useState<FrameKey>("gray");
  const [frames, setFrames] = useState<Record<FrameKey, LocalFrame>>({
    gray: { file: null, phiClear: false },
    cdi: { file: null, phiClear: false },
    edi: { file: null, phiClear: false },
  });
  const [tool, setTool] = useState<CaliperTool>("scale");
  const [segments, setSegments] = useState<Record<CaliperTool, CaliperSegment | null>>(EMPTY_SEGMENTS);
  const [pending, setPending] = useState<LymphCaliperPoint | null>(null);
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [pickerKey, setPickerKey] = useState<Record<FrameKey, number>>({ gray: 0, cdi: 0, edi: 0 });
  const [copyNote, setCopyNote] = useState("");
  const grayUrl = useBrowserObjectUrl(frames.gray.file);
  const cdiUrl = useBrowserObjectUrl(frames.cdi.file);
  const ediUrl = useBrowserObjectUrl(frames.edi.file);

  useEffect(() => {
    setSegments(EMPTY_SEGMENTS);
    setPending(null);
    setNatural(null);
  }, [frames.gray.file]);

  const scaleMm = parseOptionalNumber(scaleRaw);
  const scalePx =
    segments.scale && natural ? segmentPixels(segments.scale.a, segments.scale.b, natural.width, natural.height) : null;
  const longPx =
    segments.long && natural ? segmentPixels(segments.long.a, segments.long.b, natural.width, natural.height) : null;
  const shortPx =
    segments.short && natural ? segmentPixels(segments.short.a, segments.short.b, natural.width, natural.height) : null;
  const longFromCaliper = segmentMillimetres(longPx, scalePx, scaleMm ?? Number.NaN);
  const shortFromCaliper = segmentMillimetres(shortPx, scalePx, scaleMm ?? Number.NaN);

  useEffect(() => {
    if (longFromCaliper == null) return;
    setLongRaw(formatCaliperMillimetres(longFromCaliper));
  }, [longFromCaliper]);

  useEffect(() => {
    if (shortFromCaliper == null) return;
    setShortRaw(formatCaliperMillimetres(shortFromCaliper));
  }, [shortFromCaliper]);

  const active = frames[activeFrame];
  const activeHint = FRAME_TABS.find((item) => item.id === activeFrame)?.hint ?? FRAME_TABS[0].hint;
  const model: LymphNodeWorksheetState = {
    ...worksheet,
    longAxisMm: parseOptionalNumber(longRaw),
    shortAxisMm: parseOptionalNumber(shortRaw),
    cortexThicknessMm: parseOptionalNumber(cortexRaw),
    vascularity: worksheet.cdcPerformed ? worksheet.vascularity : "not_assessed",
    ediVascularity: worksheet.ediPerformed ? worksheet.ediVascularity : "not_assessed",
    elastographyValue: worksheet.elastographyPerformed ? parseOptionalNumber(elastoRaw) : null,
    cdiFrameAttached: frames.cdi.file != null && frames.cdi.phiClear,
    ediFrameAttached: frames.edi.file != null && frames.edi.phiClear,
  };
  const description = describeLymphNodeWorksheet(model);
  const limitations = lymphNodeLimitations(model);
  const ratio = lymphNodeLongShortRatio(model.longAxisMm, model.shortAxisMm);
  const complete = isLymphNodeDescriptionComplete(model);

  function clearFrame(key: FrameKey) {
    setFrames((current) => ({ ...current, [key]: { file: null, phiClear: false } }));
    setPickerKey((current) => ({ ...current, [key]: current[key] + 1 }));
  }

  function openFramePicker() {
    const input =
      activeFrame === "gray" ? grayFileRef.current : activeFrame === "cdi" ? cdiFileRef.current : ediFileRef.current;
    input?.click();
  }

  function placePoint(point: LymphCaliperPoint) {
    if (!pending) {
      setPending(point);
      return;
    }
    setSegments((current) => ({ ...current, [tool]: { a: pending, b: point } }));
    setPending(null);
  }

  function rememberNatural(size: { width: number; height: number }) {
    setNatural((current) => (current && current.width === size.width && current.height === size.height ? current : size));
  }

  async function copyDescription() {
    try {
      await navigator.clipboard.writeText(description);
      setCopyNote("Описание скопировано.");
    } catch {
      setCopyNote("Выделите текст описания и скопируйте его на этом экране.");
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6 overflow-x-clip px-4 py-8 lg:px-8" data-e2e-lymph-node>
      <header className="min-w-0 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">Бланк</p>
        <h1 className="break-words text-3xl font-black tracking-tight">Лимфоузлы</h1>
        <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">Бланк врача. Детектор не подключён.</p>
      </header>

      <div className="grid min-w-0 max-w-full gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-4">
          <section className="relative min-w-0 space-y-3 overflow-x-clip rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Кадры для своего просмотра</h2>
            <p className="text-sm text-[var(--clinical-foreground-muted)]">
              Каждый файл остаётся в браузере. На сервер он не отправляется и никуда не сохраняется.
            </p>
            <p id="lymph-frame-step" className="break-words text-sm font-semibold" data-lymph-step={activeFrame}>
              {activeHint}
            </p>
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Кадры">
              {FRAME_TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${chipClass} max-w-full whitespace-normal ${chipTone(activeFrame === item.id)}`}
                  aria-pressed={activeFrame === item.id}
                  onClick={() => setActiveFrame(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <ul className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-sm">
              {FRAME_TABS.map((item) => {
                const frame = frames[item.id];
                const status = !frame.file ? "не выбран" : frame.phiClear ? "открыт на этом экране" : "ждёт подтверждения";
                return (
                  <li key={item.id} className="min-w-0 break-words">
                    {item.label}: {status}
                  </li>
                );
              })}
            </ul>
            <input
              key={`gray-${pickerKey.gray}`}
              ref={grayFileRef}
              className="sr-only"
              type="file"
              accept="image/*"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFrames((current) => ({ ...current, gray: { file: next, phiClear: false } }));
              }}
            />
            <input
              key={`cdi-${pickerKey.cdi}`}
              ref={cdiFileRef}
              className="sr-only"
              type="file"
              accept="image/*"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFrames((current) => ({ ...current, cdi: { file: next, phiClear: false } }));
              }}
            />
            <input
              key={`edi-${pickerKey.edi}`}
              ref={ediFileRef}
              className="sr-only"
              type="file"
              accept="image/*"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFrames((current) => ({ ...current, edi: { file: next, phiClear: false } }));
              }}
            />
            <Button type="button" variant="secondary" onClick={openFramePicker}>
              {active.file ? "Выбрать другой кадр" : "Выбрать кадр"}
            </Button>
            {active.file ? <p className="text-sm">Кадр выбран и остаётся на этом экране.</p> : null}
            <div className="flex min-w-0 items-start gap-3">
              <Checkbox
                id={phiIds[activeFrame]}
                className="mt-0.5"
                checked={active.phiClear}
                disabled={!active.file}
                onCheckedChange={(checked) =>
                  setFrames((current) => ({
                    ...current,
                    [activeFrame]: { ...current[activeFrame], phiClear: checked === true },
                  }))
                }
              />
              <label htmlFor={phiIds[activeFrame]} className="min-w-0 text-sm leading-snug">
                На кадре нет имени, даты рождения и номера исследования
              </label>
            </div>
            {active.file && !active.phiClear ? (
              <p className="text-sm text-[var(--clinical-foreground-muted)]">
                Отметьте подтверждение — тогда кадр откроется только здесь.
              </p>
            ) : null}
            {activeFrame === "gray" && active.phiClear && grayUrl ? (
              <div className="min-w-0 space-y-3">
                <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Калиперы">
                  {CALIPER_TOOLS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`${chipClass} max-w-full whitespace-normal ${chipTone(tool === item.id)}`}
                      aria-pressed={tool === item.id}
                      onClick={() => {
                        setTool(item.id);
                        setPending(null);
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="text-sm">Сейчас: {CALIPER_TOOLS.find((item) => item.id === tool)?.label}.</p>
                <MillimetreField id="lymph-scale" label="Длина шкалы, мм" value={scaleRaw} onChange={setScaleRaw} />
                <div className="max-w-full overflow-hidden rounded-2xl border border-[var(--clinical-border)]">
                  <GrayCaliperStage
                    src={grayUrl}
                    segments={segments}
                    pending={pending}
                    onPlace={placePoint}
                    onNaturalSize={rememberNatural}
                  />
                </div>
                <p className="break-words text-sm" role="status">
                  {pending
                    ? "Первая точка поставлена. Поставьте вторую — отрезок замкнётся."
                    : "Два нажатия замыкают один отрезок."}
                </p>
                <p className="break-words text-sm text-[var(--clinical-foreground-muted)]">
                  Шкала — сплошная линия (Ш), длинная ось — пунктир (Д), короткая ось — точки (К).
                </p>
                <p className="break-words text-sm">
                  {longFromCaliper != null
                    ? `Длинная ось по шкале: ${formatCaliperMillimetres(longFromCaliper)} мм. Число записано в поле.`
                    : "Миллиметры длинной оси появятся после шкалы и отрезка. Без шкалы число не выдумывается."}
                </p>
                <p className="break-words text-sm">
                  {shortFromCaliper != null
                    ? `Короткая ось по шкале: ${formatCaliperMillimetres(shortFromCaliper)} мм. Число записано в поле.`
                    : "Миллиметры короткой оси появятся после шкалы и отрезка."}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSegments(EMPTY_SEGMENTS);
                    setPending(null);
                  }}
                >
                  Сбросить отрезки
                </Button>
              </div>
            ) : null}
            {activeFrame !== "gray" && active.phiClear && (activeFrame === "cdi" ? cdiUrl : ediUrl) ? (
              // Object URL stays in this browser. next/image would try to optimize a file that must not leave the page.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeFrame === "cdi" ? cdiUrl ?? undefined : ediUrl ?? undefined}
                alt={activeFrame === "cdi" ? "Локальный просмотр кадра ЦДК на этом экране" : "Локальный просмотр кадра ЭДК на этом экране"}
                className="max-h-64 w-full max-w-full rounded-2xl border border-[var(--clinical-border)] object-contain"
              />
            ) : null}
            {active.file ? (
              <Button type="button" variant="secondary" onClick={() => clearFrame(activeFrame)}>
                Убрать кадр
              </Button>
            ) : null}
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <label htmlFor="lymph-location" className="block min-w-0 text-sm font-semibold">
              Локализация
              <select
                id="lymph-location"
                className={`${controlClass} mt-1 w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2 text-sm`}
                value={worksheet.location ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setWorksheet((current) => ({
                    ...current,
                    location: value ? (value as LymphNodeLocationId) : null,
                  }));
                }}
              >
                <option value="">Не выбрана</option>
                {LYMPH_NODE_LOCATIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            {worksheet.location ? null : (
              <p className="text-sm text-[var(--clinical-foreground-muted)]">Локализация не выбрана. Без неё описание неполное.</p>
            )}

            <div className="flex min-w-0 items-center justify-between gap-3">
              <label htmlFor="lymph-cdc" className="min-w-0 break-words text-sm font-semibold">
                ЦДК выполнялось
              </label>
              <Switch
                id="lymph-cdc"
                checked={worksheet.cdcPerformed}
                onCheckedChange={(checked) =>
                  setWorksheet((current) => ({
                    ...current,
                    cdcPerformed: checked,
                    vascularity: checked ? current.vascularity : "not_assessed",
                  }))
                }
              />
            </div>
            <div className="flex min-w-0 items-center justify-between gap-3">
              <label htmlFor="lymph-edi" className="min-w-0 break-words text-sm font-semibold">
                ЭДК выполнялось
              </label>
              <Switch
                id="lymph-edi"
                checked={worksheet.ediPerformed}
                onCheckedChange={(checked) =>
                  setWorksheet((current) => ({
                    ...current,
                    ediPerformed: checked,
                    ediVascularity: checked ? current.ediVascularity : "not_assessed",
                  }))
                }
              />
            </div>
            <div className="flex min-w-0 items-center justify-between gap-3">
              <label htmlFor="lymph-elasto" className="min-w-0 break-words text-sm font-semibold">
                Эластография выполнялась
              </label>
              <Switch
                id="lymph-elasto"
                checked={worksheet.elastographyPerformed}
                onCheckedChange={(checked) => {
                  setWorksheet((current) => ({ ...current, elastographyPerformed: checked }));
                  if (!checked) setElastoRaw("");
                }}
              />
            </div>
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Размеры, мм</h2>
            <div className="grid min-w-0 gap-3">
              <MillimetreField id="lymph-long" label="Длинная ось" value={longRaw} onChange={setLongRaw} />
              <MillimetreField id="lymph-short" label="Короткая ось" value={shortRaw} onChange={setShortRaw} />
              <MillimetreField id="lymph-cortex" label="Толщина коры" value={cortexRaw} onChange={setCortexRaw} />
            </div>
            <p className="break-words text-sm">
              {ratio != null ? `L/S: ${formatOneDecimalComma(ratio)}` : "L/S нет, пока не заданы обе оси."}
            </p>
          </section>

          <section className="min-w-0 space-y-4 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Морфология</h2>
            <ChoiceChips
              legend="Форма"
              value={worksheet.shape}
              options={ASSESSMENTS}
              onChange={(shape) =>
                setWorksheet((current) => ({
                  ...current,
                  shape,
                  shapeValue: shape === "detected" ? current.shapeValue : null,
                }))
              }
            />
            {worksheet.shape === "detected" ? (
              <ChoiceChips
                legend="Вариант формы"
                value={worksheet.shapeValue}
                options={SHAPE_VALUES}
                onChange={(shapeValue) => setWorksheet((current) => ({ ...current, shapeValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Контур"
              value={worksheet.contour}
              options={ASSESSMENTS}
              onChange={(contour) =>
                setWorksheet((current) => ({
                  ...current,
                  contour,
                  contourValue: contour === "detected" ? current.contourValue : null,
                }))
              }
            />
            {worksheet.contour === "detected" ? (
              <ChoiceChips
                legend="Вариант контура"
                value={worksheet.contourValue}
                options={CONTOUR_VALUES}
                onChange={(contourValue) => setWorksheet((current) => ({ ...current, contourValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Эхогенность"
              value={worksheet.echogenicity}
              options={ASSESSMENTS}
              onChange={(echogenicity) =>
                setWorksheet((current) => ({
                  ...current,
                  echogenicity,
                  echogenicityValue: echogenicity === "detected" ? current.echogenicityValue : null,
                }))
              }
            />
            {worksheet.echogenicity === "detected" ? (
              <ChoiceChips
                legend="Вариант эхогенности"
                value={worksheet.echogenicityValue}
                options={ECHO_VALUES}
                onChange={(echogenicityValue) => setWorksheet((current) => ({ ...current, echogenicityValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Однородность"
              value={worksheet.homogeneity}
              options={ASSESSMENTS}
              onChange={(homogeneity) =>
                setWorksheet((current) => ({
                  ...current,
                  homogeneity,
                  homogeneityValue: homogeneity === "detected" ? current.homogeneityValue : null,
                }))
              }
            />
            {worksheet.homogeneity === "detected" ? (
              <ChoiceChips
                legend="Вариант однородности"
                value={worksheet.homogeneityValue}
                options={HOMOGENEITY_VALUES}
                onChange={(homogeneityValue) => setWorksheet((current) => ({ ...current, homogeneityValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Жировые ворота"
              value={worksheet.hilum}
              options={ASSESSMENTS}
              onChange={(hilum) =>
                setWorksheet((current) => ({
                  ...current,
                  hilum,
                  hilumValue: hilum === "detected" ? current.hilumValue : null,
                }))
              }
            />
            {worksheet.hilum === "detected" ? (
              <ChoiceChips
                legend="Вариант ворот"
                value={worksheet.hilumValue}
                options={HILUM_VALUES}
                onChange={(hilumValue) => setWorksheet((current) => ({ ...current, hilumValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Кистозные изменения"
              value={worksheet.cysticChanges}
              options={ASSESSMENTS}
              onChange={(cysticChanges) => setWorksheet((current) => ({ ...current, cysticChanges }))}
            />
            <ChoiceChips
              legend="Кальцинаты"
              value={worksheet.calcifications}
              options={ASSESSMENTS}
              onChange={(calcifications) => setWorksheet((current) => ({ ...current, calcifications }))}
            />
            <ChoiceChips
              legend="Некроз"
              value={worksheet.necrosis}
              options={ASSESSMENTS}
              onChange={(necrosis) => setWorksheet((current) => ({ ...current, necrosis }))}
            />
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">ЦДК, ЭДК и эластография</h2>
            {worksheet.cdcPerformed ? (
              <ChoiceChips
                legend="Васкуляризация ЦДК"
                value={worksheet.vascularity}
                options={VASCULAR_OPTIONS}
                onChange={(vascularity) => setWorksheet((current) => ({ ...current, vascularity }))}
              />
            ) : (
              <p className="text-sm">ЦДК не выполнялось. Выбор васкуляризации выключен.</p>
            )}
            <ChoiceChips
              legend="Васкуляризация ЭДК"
              value={worksheet.ediPerformed ? worksheet.ediVascularity : "not_assessed"}
              options={VASCULAR_OPTIONS}
              disabled={!worksheet.ediPerformed}
              onChange={(ediVascularity) => setWorksheet((current) => ({ ...current, ediVascularity }))}
            />
            {worksheet.ediPerformed ? null : <p className="text-sm">ЭДК не выполнялось. Выбор васкуляризации выключен.</p>}
            {worksheet.elastographyPerformed ? (
              <div className="min-w-0 space-y-3">
                <MillimetreField
                  id="lymph-elasto-value"
                  label="Число эластографии"
                  value={elastoRaw}
                  placeholder="число"
                  onChange={setElastoRaw}
                />
                <ChoiceChips
                  legend="Единица"
                  value={worksheet.elastographyUnit}
                  options={[
                    { id: "kpa" as ElastographyUnit, label: "кПа" },
                    { id: "m_s" as ElastographyUnit, label: "м/с" },
                  ]}
                  onChange={(elastographyUnit) => setWorksheet((current) => ({ ...current, elastographyUnit }))}
                />
              </div>
            ) : (
              <p className="text-sm">Эластография не выполнялась</p>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="min-w-0 space-y-2 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4" aria-label="Ограничения">
            <h2 className="text-sm font-bold">Ограничения</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {limitations.map((item) => (
                <li key={item} className="break-words">
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Описание</h2>
            <p className="text-sm text-[var(--clinical-foreground-muted)]">
              {complete ? "Локализация указана." : "Описание неполное: локализация не выбрана."}
            </p>
            <pre className="max-w-full whitespace-pre-wrap break-words font-sans text-sm leading-relaxed [overflow-wrap:anywhere]">
              {description}
            </pre>
            <Button type="button" onClick={() => void copyDescription()}>
              Скопировать описание
            </Button>
            {copyNote ? (
              <p className="text-sm" role="status">
                {copyNote}
              </p>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
