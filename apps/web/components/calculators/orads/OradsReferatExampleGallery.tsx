"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  getOradsReferatCaseGroups,
  getReferatCasesForWizardNode,
  ORADS_PHOTO_CARD_DISCLAIMER_RU,
  type OradsReferatCase,
} from "@repo/orads-us";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

type Props = {
  /** Подсветить кейсы, связанные с текущим шагом wizard */
  wizardNodeId?: string;
  /** Компактный вид — одна активная группа, меньше отступов */
  compact?: boolean;
};

export function OradsReferatExampleGallery({ wizardNodeId, compact }: Props) {
  const groups = useMemo(() => getOradsReferatCaseGroups("ru"), []);
  const linked = useMemo(
    () => (wizardNodeId ? getReferatCasesForWizardNode(wizardNodeId, "ru") : []),
    [wizardNodeId],
  );
  const linkedIds = useMemo(() => new Set(linked.map((c) => c.id)), [linked]);

  const defaultSection =
    linked[0]?.sectionId ?? groups[0]?.sectionId ?? "localization";
  const [activeSection, setActiveSection] = useState(defaultSection);

  const activeGroup = groups.find((g) => g.sectionId === activeSection) ?? groups[0];
  const casesToShow: OradsReferatCase[] =
    linked.length > 0 && compact ? linked : (activeGroup?.cases ?? []);

  if (!groups.length) return null;

  return (
    <div className={cn("space-y-3", compact ? "text-sm" : "")}>
      <div>
        <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
          Эталонные эхограммы из учебного реферата, разбиты по шагам алгоритма O-RADS US. Сравните с монитором — категорию
          задаёт врач, не картинка.
        </p>
        {linked.length > 0 ? (
          <p className="mt-1 text-xs font-semibold text-[var(--clinical-primary-deep)]">
            Релевантно текущему шагу: {linked.map((c) => `случай ${c.number}`).join(", ")}
          </p>
        ) : null}
      </div>

      {!compact || linked.length === 0 ? (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Группы учебных эхограмм">
          {groups.map((group) => {
            const selected = group.sectionId === activeSection;
            return (
              <Button
                key={group.sectionId}
                type="button"
                role="tab"
                aria-selected={selected}
                size="sm"
                variant={selected ? "default" : "outline"}
                className="h-auto min-h-9 max-w-full whitespace-normal py-1.5 text-left text-xs"
                onClick={() => setActiveSection(group.sectionId)}
              >
                {group.titleRu}
              </Button>
            );
          })}
        </div>
      ) : null}

      <div
        className={cn(
          "grid gap-3",
          compact ? "grid-cols-1 sm:grid-cols-2" : "sm:grid-cols-2",
        )}
      >
        {casesToShow.map((c) => (
          <article
            key={c.id}
            className={cn(
              "overflow-hidden rounded-xl border bg-[var(--clinical-card)] shadow-sm",
              linkedIds.has(c.id)
                ? "border-[var(--clinical-primary)] ring-1 ring-[var(--clinical-primary-muted)]"
                : "border-[var(--clinical-border)]",
            )}
          >
            <div className="relative aspect-[4/3] bg-black/5">
              <Image
                src={c.image}
                alt={c.title}
                fill
                className="object-contain"
                sizes="(max-width: 768px) 100vw, 320px"
              />
            </div>
            <div className="space-y-1 p-3">
              <p className="text-xs font-bold text-[var(--clinical-foreground)]">
                Случай {c.number} · {c.title}
              </p>
              <p className="text-[11px] leading-relaxed text-[var(--clinical-foreground-muted)]">{c.caption}</p>
            </div>
          </article>
        ))}
      </div>

      <p className="text-[10px] leading-relaxed text-[var(--clinical-foreground-muted)]">{ORADS_PHOTO_CARD_DISCLAIMER_RU}</p>
    </div>
  );
}