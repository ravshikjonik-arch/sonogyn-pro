import { type ClinicalBrain } from "@repo/medical-calculations";
import { visionChecklist } from "@repo/knowledge-bus";

/** Vision V1 чеклисты — общий резолвер для клиента и brain-server. */
export function wireClinicalBrainVision(brain: ClinicalBrain): void {
  brain.setVisionResolver((nosology) => {
    const cl = visionChecklist(nosology);
    return cl
      ? {
          nosology: cl.nosology,
          title: cl.title,
          instruction: cl.instruction,
          note: cl.note,
          citation: cl.citation,
          items: cl.items.map((i) => ({ id: i.id, label: i.label })),
        }
      : undefined;
  });
}