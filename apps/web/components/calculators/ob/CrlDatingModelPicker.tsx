"use client";

import { CRL_DATING_MODELS, type CrlDatingModel } from "@repo/medical-calculations";

import { cn } from "@/lib/utils/cn";

type Props = {
  model: CrlDatingModel;
  onChange: (model: CrlDatingModel) => void;
  className?: string;
};

export function CrlDatingModelPicker({ model, onChange, className }: Props) {
  return (
    <div role="radiogroup" aria-label="Модель срока по КТР" className={cn("flex flex-wrap gap-2", className)}>
      {CRL_DATING_MODELS.map((item) => {
        const selected = model === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(item.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-left text-xs font-semibold",
              selected
                ? "border-[var(--clinical-primary)] bg-[var(--clinical-primary)] text-white"
                : "border-current/20 bg-transparent",
            )}
          >
            {item.label}
            <span className="mt-0.5 block font-normal opacity-80">{item.detail}</span>
          </button>
        );
      })}
    </div>
  );
}
