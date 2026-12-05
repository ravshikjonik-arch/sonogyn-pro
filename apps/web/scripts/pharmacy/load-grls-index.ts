/**
 * Load the local GRLS extract into drug_brands / drug_registrations.
 *
 *   node --import tsx scripts/pharmacy/load-grls-index.ts
 *   node --import tsx scripts/pharmacy/load-grls-index.ts --apply
 *
 * Dry-run prints counts and does not open Supabase.
 * --apply upserts by registration number. It does not update an existing source version row.
 * The service role key is read from the process environment and is never printed.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  diffGrlsRows,
  dryRunGrls,
  extractGrlsRows,
  formatDryRun,
  type GrlsEtlRow,
} from "../../lib/pharmacy/etl/grls-etl";
import type { GrlsIndex } from "../../lib/pharmacy/grls-search";

const indexPath = fileURLToPath(new URL("../../lib/pharmacy/grls-index.json", import.meta.url));
const index = JSON.parse(readFileSync(indexPath, "utf8")) as GrlsIndex;
const report = dryRunGrls(index);
console.log(formatDryRun(report));

const apply = process.argv.includes("--apply");
if (!apply) {
  console.log("Dry-run. База не изменялась. Запись: --apply и переменные NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim() || "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
if (!url || !key) {
  console.error(
    "Режим --apply остановлен: в окружении процесса нет SUPABASE_SERVICE_ROLE_KEY или NEXT_PUBLIC_SUPABASE_URL (либо SUPABASE_URL). Значение ключа не печатается. База не изменялась.",
  );
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

console.log(`apply host: ${safeHost(url)}`);
applyGrls(supabase, index)
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(publicError(error));
    process.exit(1);
  });

function safeHost(value: string): string {
  try {
    return new URL(value).host;
  } catch {
    return "invalid-url";
  }
}

function publicError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/eyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g, "[redacted]");
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function applyGrls(client: SupabaseClient, catalog: GrlsIndex): Promise<void> {
  const extracted = extractGrlsRows(catalog);
  const { data: source, error: sourceError } = await client
    .from("drug_sources")
    .select("id")
    .eq("code", "grls")
    .maybeSingle();
  if (sourceError) throw new Error(sourceError.message);
  if (!source?.id) {
    throw new Error(
      "В базе нет источника grls. Сначала нужна миграция 20261205120000_drug_intelligence.sql. Скрипт источники сам не создаёт.",
    );
  }

  const sourceId = source.id as string;
  const { data: existingVersion, error: versionReadError } = await client
    .from("drug_source_versions")
    .select("id")
    .eq("source_id", sourceId)
    .eq("revision", catalog.revision)
    .maybeSingle();
  if (versionReadError) throw new Error(versionReadError.message);

  let versionId = existingVersion?.id as string | undefined;
  if (!versionId) {
    const { data: insertedVersion, error: versionWriteError } = await client
      .from("drug_source_versions")
      .insert({
        source_id: sourceId,
        revision: catalog.revision,
        created_at_source: catalog.createdAt,
        item_count: extracted.rows.size,
        note: "registration identity only; instructions are not in the extract",
      })
      .select("id")
      .single();
    if (versionWriteError) throw new Error(versionWriteError.message);
    versionId = insertedVersion.id as string;
  }

  const previous = await loadExisting(client);
  const diff = diffGrlsRows(previous, extracted.rows);
  const { data: job, error: jobError } = await client
    .from("drug_import_jobs")
    .insert({
      source_id: sourceId,
      source_version_id: versionId,
      mode: "apply",
      status: "running",
      rows_seen: extracted.seen,
      rows_valid: extracted.valid,
    })
    .select("id")
    .single();
  if (jobError) throw new Error(jobError.message);
  const jobId = job.id as string;

  try {
    const changed = [...diff.inserted, ...diff.updated.map((row) => row.after)];
    await writeRows(client, sourceId, versionId, jobId, changed, diff);
    const { error: finishError } = await client
      .from("drug_import_jobs")
      .update({
        status: "succeeded",
        rows_inserted: diff.inserted.length,
        rows_updated: diff.updated.length,
        rows_unchanged: diff.unchanged,
        finished_at: new Date().toISOString(),
      })
      .eq("id", jobId);
    if (finishError) throw new Error(finishError.message);
    console.log(
      `apply done inserted=${diff.inserted.length} updated=${diff.updated.length} unchanged=${diff.unchanged}`,
    );
  } catch (error) {
    await client
      .from("drug_import_jobs")
      .update({
        status: "failed",
        error: publicError(error).slice(0, 500),
        finished_at: new Date().toISOString(),
      })
      .eq("id", jobId);
    throw error;
  }
}

async function loadExisting(client: SupabaseClient): Promise<Map<string, GrlsEtlRow>> {
  const rows = new Map<string, GrlsEtlRow>();
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await client
      .from("drug_registrations")
      .select("registration_number, trade_name, trade_name_normalized, registered_on, ends_on, registry_url")
      .order("registration_number")
      .range(from, from + page - 1);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;
    for (const row of data) {
      const registrationNumber = String(row.registration_number);
      rows.set(registrationNumber, {
        registrationNumber,
        tradeName: String(row.trade_name),
        tradeNameNormalized: String(row.trade_name_normalized),
        registeredOn: String(row.registered_on ?? ""),
        endsOn: String(row.ends_on ?? ""),
        registryUrl: String(row.registry_url ?? ""),
      });
    }
    if (data.length < page) break;
  }
  return rows;
}

async function writeRows(
  client: SupabaseClient,
  sourceId: string,
  versionId: string,
  jobId: string,
  rows: GrlsEtlRow[],
  diff: { inserted: GrlsEtlRow[]; updated: Array<{ before: GrlsEtlRow; after: GrlsEtlRow }> },
): Promise<void> {
  const insertedKeys = new Set(diff.inserted.map((row) => row.registrationNumber));
  const beforeByKey = new Map(diff.updated.map((row) => [row.after.registrationNumber, row.before]));
  let done = 0;
  for (const batch of chunks(rows, 200)) {
    const brandPayload = batch.map((row) => ({
      source_id: sourceId,
      registration_number: row.registrationNumber,
      trade_name: row.tradeName,
      trade_name_normalized: row.tradeNameNormalized,
      drug_id: null,
      manufacturer_id: null,
    }));
    const { data: brands, error: brandError } = await client
      .from("drug_brands")
      .upsert(brandPayload, { onConflict: "registration_number" })
      .select("id, registration_number");
    if (brandError) throw new Error(brandError.message);
    const brandId = new Map((brands ?? []).map((brand) => [String(brand.registration_number), String(brand.id)]));
    const registrationPayload = batch.map((row) => {
      const id = brandId.get(row.registrationNumber);
      if (!id) throw new Error(`Нет brand_id для ${row.registrationNumber}`);
      return {
        brand_id: id,
        source_id: sourceId,
        source_version_id: versionId,
        registration_number: row.registrationNumber,
        trade_name: row.tradeName,
        trade_name_normalized: row.tradeNameNormalized,
        registered_on: row.registeredOn,
        ends_on: row.endsOn,
        registry_url: row.registryUrl,
      };
    });
    const { error: registrationError } = await client
      .from("drug_registrations")
      .upsert(registrationPayload, { onConflict: "registration_number" });
    if (registrationError) throw new Error(registrationError.message);

    const history = batch.map((row) => ({
      source_version_id: versionId,
      import_job_id: jobId,
      registration_number: row.registrationNumber,
      change_type: insertedKeys.has(row.registrationNumber) ? "insert" : "update",
      before_row: beforeByKey.get(row.registrationNumber) ?? null,
      after_row: row,
    }));
    const { error: historyError } = await client.from("drug_change_history").insert(history);
    if (historyError) throw new Error(historyError.message);
    done += batch.length;
    console.log(`write ${done}/${rows.length}`);
  }
}
