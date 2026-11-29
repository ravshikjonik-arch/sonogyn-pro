import { z } from "zod";

export const LexiconCitationSchema = z.object({
  organization: z.string().min(1),
  document: z.string().min(1),
  year: z.number().int(),
  status: z.string().min(1),
  url: z.string().url().optional(),
});

export const LexiconEntrySchema = z.object({
  id: z.string().min(1).max(96),
  system: z.string().min(1).max(32),
  group: z.string().max(120).optional(),
  termRu: z.string().min(2).max(200),
  definition: z.string().min(10).max(1200),
  nosology: z.array(z.string().min(1)).min(1),
  citation: LexiconCitationSchema,
  tool: z.string().max(64).optional(),
  flags: z.array(z.string()).optional(),
  undesirable: z.boolean().optional(),
});

export const UltrasoundLexiconSchema = z.object({
  version: z.string().min(1),
  disclaimer: z.string().optional(),
  systems: z.array(z.string()),
  entries: z.array(LexiconEntrySchema).min(1),
});

export type LexiconEntry = z.infer<typeof LexiconEntrySchema>;
export type UltrasoundLexicon = z.infer<typeof UltrasoundLexiconSchema>;