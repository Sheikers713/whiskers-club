"use server";

import { revalidatePath } from "next/cache";
import type { DocumentCategory, PublicationState, TestResult, TriState } from "@prisma/client";
import { db } from "../db";
import { audit } from "../audit";
import { getCurrentUser, type SessionUser } from "../auth/session";
import { hasRole } from "../auth/roles";
import { date, optStr, str } from "../admin/form";
import { translateCatTexts } from "../cat-texts";
import { asLocalized, mergeTexts, type LocalizedText } from "../i18n/localized";
import { deleteFile, storePrivateFile } from "../storage";
import { DOCUMENT_CATEGORIES, documentCategoryLabels } from "../document-categories";

/*
 * Quick edit of a cat from the public site: an admin signed in as editor sees
 * an «Редактировать» button on the cat's card and page, and changes the main
 * things (status, texts, health, documents) without leaving the site.
 * The full form stays at /admin/cats/[id].
 */

const states: PublicationState[] = ["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"];
const tri: TriState[] = ["YES", "NO", "UNKNOWN"];
const tests: TestResult[] = ["NEGATIVE", "POSITIVE", "PENDING", "NOT_TESTED"];

function pick<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

async function editor(): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  return user && hasRole(user.roles, ["EDITOR"]) ? user : null;
}

const NO_ACCESS = { error: "Нужно войти в админку с правами редактора." };

export type QuickDoc = {
  id: string;
  category: DocumentCategory;
  title: string;
  date: string;
  state: PublicationState;
  fileId: string;
  fileName: string;
  redactedFileId: string | null;
  redactedName: string | null;
};

export type QuickCat = {
  id: string;
  slug: string;
  name: string;
  sex: "FEMALE" | "MALE" | "UNKNOWN";
  statusId: string;
  state: PublicationState;
  summary: string;
  story: string;
  character: string;
  health: string;
  sterilized: TriState;
  vaccinated: TriState;
  chipped: TriState;
  fiv: TestResult;
  felv: TestResult;
};

export type QuickData = {
  cat: QuickCat;
  statuses: { id: string; key: string; label: unknown; color: string; isPublic: boolean }[];
  documents: QuickDoc[];
  canFinance: boolean;
};

const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

async function loadDocuments(catId: string): Promise<QuickDoc[]> {
  const docs = await db.medicalDocument.findMany({
    where: { catId },
    orderBy: [{ documentDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    include: { file: { select: { originalName: true } }, redactedFile: { select: { originalName: true } } },
  });
  return docs.map((d) => ({
    id: d.id,
    category: d.category,
    title: asLocalized(d.title).ru ?? "",
    date: ymd(d.documentDate),
    state: d.state,
    fileId: d.fileId,
    fileName: d.file.originalName,
    redactedFileId: d.redactedFileId,
    redactedName: d.redactedFile?.originalName ?? null,
  }));
}

export async function loadCatQuickEdit(catId: string): Promise<QuickData | { error: string }> {
  const user = await editor();
  if (!user) return NO_ACCESS;
  const [cat, statuses] = await Promise.all([
    db.cat.findUnique({ where: { id: catId } }),
    db.catStatus.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, key: true, label: true, color: true, isPublic: true } }),
  ]);
  if (!cat) return { error: "Кот не найден." };
  const ru = (v: unknown) => asLocalized(v).ru ?? "";
  return {
    cat: {
      id: cat.id,
      slug: cat.slug,
      name: ru(cat.name),
      sex: cat.sex,
      statusId: cat.statusId,
      state: cat.state,
      summary: ru(cat.summary),
      story: ru(cat.story),
      character: ru(cat.character),
      // Special needs used to be a separate field; the full form shows them merged into health too.
      health: ru(mergeTexts(cat.health, cat.hasSpecialNeeds ? cat.specialNeeds : undefined)),
      sterilized: cat.sterilized,
      vaccinated: cat.vaccinated,
      chipped: cat.chipped,
      fiv: cat.fiv,
      felv: cat.felv,
    },
    statuses,
    documents: await loadDocuments(catId),
    canFinance: hasRole(user.roles, ["FINANCE"]),
  };
}

/** Saves the main fields; English and Serbian follow the Russian text like in the full form. */
export async function quickSaveCat(fd: FormData): Promise<{ error: string } | { ok: true; note: string | null }> {
  const user = await editor();
  if (!user) return NO_ACCESS;
  const id = str(fd, "id");
  const before = await db.cat.findUnique({ where: { id } });
  if (!before) return { error: "Кот не найден." };
  const status = await db.catStatus.findUnique({ where: { id: str(fd, "statusId") } });
  if (!status) return { error: "Выберите статус." };

  // Only Russian is edited here; the other languages are kept and refreshed if they were machine drafts.
  const withRu = (field: "summary" | "story" | "character" | "health", max?: number): LocalizedText => {
    const old = asLocalized(field === "health" ? mergeTexts(before.health, before.hasSpecialNeeds ? before.specialNeeds : undefined) : before[field]);
    const ru = str(fd, field, max);
    const { ru: _drop, ...rest } = old;
    void _drop;
    return ru ? { ...rest, ru } : {};
  };
  const texts: Record<string, LocalizedText> = {
    summary: withRu("summary", 400),
    story: withRu("story"),
    character: withRu("character"),
    health: withRu("health"),
  };
  const { autoTranslated, note } = await translateCatTexts(texts, before);
  // Values of fields not on this form keep their auto marks.
  const otherAuto = before.autoTranslated.filter((k) => !Object.keys(texts).some((f) => k.startsWith(`${f}.`)));

  const state = pick(str(fd, "state"), states, before.state);
  const data = {
    ...texts,
    specialNeeds: {},
    hasSpecialNeeds: false,
    autoTranslated: [...otherAuto, ...autoTranslated],
    statusId: status.id,
    state,
    publishedAt: state === "PUBLISHED" ? (before.publishedAt ?? new Date()) : before.publishedAt,
    adoptedAt: status.group === "ADOPTED" ? (before.adoptedAt ?? new Date()) : null,
    sterilized: pick(str(fd, "sterilized"), tri, before.sterilized),
    vaccinated: pick(str(fd, "vaccinated"), tri, before.vaccinated),
    chipped: pick(str(fd, "chipped"), tri, before.chipped),
    fiv: pick(str(fd, "fiv"), tests, before.fiv),
    felv: pick(str(fd, "felv"), tests, before.felv),
  };
  await db.cat.update({ where: { id }, data });
  await audit({
    actorId: user.id,
    action: before.state !== state ? `cat.state.${state.toLowerCase()}` : "cat.quick_update",
    entityType: "Cat",
    entityId: id,
    before,
    after: data,
  });
  revalidatePath("/", "layout");
  return { ok: true, note };
}

async function storeUpload(file: FormDataEntryValue | null, userId: string): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  const meta = await storePrivateFile(Buffer.from(await file.arrayBuffer()), file.name);
  return (await db.storedFile.create({ data: { ...meta, createdById: userId } })).id;
}

async function dropFile(fileId: string | null) {
  if (!fileId) return;
  const still = await db.medicalDocument.count({ where: { OR: [{ fileId }, { redactedFileId: fileId }] } });
  if (still) return;
  const f = await db.storedFile.delete({ where: { id: fileId } }).catch(() => null);
  if (f) await deleteFile(f.storageKey);
}

/**
 * Adds or edits a medical document (test results, vet conclusions…). The
 * uploaded file stays private; the site shows only the public copy, which is
 * either a separate file with personal data painted over, or the same file
 * when the admin ticks that it has no personal data.
 */
export async function saveCatDocument(fd: FormData): Promise<{ error: string } | { ok: true; documents: QuickDoc[] }> {
  const user = await editor();
  if (!user) return NO_ACCESS;
  const catId = str(fd, "catId");
  const id = optStr(fd, "id");
  const before = id ? await db.medicalDocument.findUnique({ where: { id } }) : null;
  if (id && before?.catId !== catId) return { error: "Документ не найден." };

  let fileId: string | null = null;
  let redactedUpload: string | null = null;
  try {
    fileId = await storeUpload(fd.get("file"), user.id);
    redactedUpload = await storeUpload(fd.get("redacted"), user.id);
  } catch (e) {
    return { error: `Файл не загружен: ${e instanceof Error && e.message === "File is too large" ? "больше 25 МБ" : "нужен PDF или фото (JPEG, PNG, WebP, HEIC)"}.` };
  }
  if (!before && !fileId) return { error: "Выберите файл." };

  const original = fileId ?? before!.fileId;
  const noPersonalData = fd.get("noPersonalData") === "on";
  let redactedFileId: string | null = redactedUpload ?? before?.redactedFileId ?? null;
  if (noPersonalData) redactedFileId = original;
  else if (redactedFileId === original && !redactedUpload) redactedFileId = null;
  // The site shows a document only with its public copy.
  const wantPublic = fd.get("published") === "on";
  const state: PublicationState = wantPublic && redactedFileId ? "PUBLISHED" : before?.state === "ARCHIVED" ? "ARCHIVED" : "DRAFT";

  const category = pick(str(fd, "category"), DOCUMENT_CATEGORIES, "OTHER");
  // An untitled document is named by its kind, so the site never shows a bare code.
  const title = str(fd, "title", 200) || documentCategoryLabels[category];
  const data = {
    category,
    title: { ru: title },
    documentDate: date(fd, "documentDate"),
    originalLocale: "ru",
    fileId: original,
    redactedFileId,
    state,
  };
  const saved = before
    ? await db.medicalDocument.update({ where: { id: before.id }, data })
    : await db.medicalDocument.create({ data: { ...data, catId, createdById: user.id } });
  if (before) {
    if (before.fileId !== saved.fileId) await dropFile(before.fileId);
    if (before.redactedFileId && before.redactedFileId !== saved.redactedFileId) await dropFile(before.redactedFileId);
  }
  await audit({
    actorId: user.id,
    action: before ? "document.update" : "document.create",
    entityType: "MedicalDocument",
    entityId: saved.id,
    before: before ?? undefined,
    after: data,
  });
  revalidatePath("/", "layout");
  return { ok: true, documents: await loadDocuments(catId) };
}

export async function deleteCatDocument(fd: FormData): Promise<{ error: string } | { ok: true; documents: QuickDoc[] }> {
  const user = await editor();
  if (!user) return NO_ACCESS;
  const catId = str(fd, "catId");
  const before = await db.medicalDocument.findUnique({ where: { id: str(fd, "id") } });
  if (!before || before.catId !== catId) return { error: "Документ не найден." };
  await db.medicalDocument.delete({ where: { id: before.id } });
  await dropFile(before.fileId);
  await dropFile(before.redactedFileId);
  await audit({ actorId: user.id, action: "document.delete", entityType: "MedicalDocument", entityId: before.id, before });
  revalidatePath("/", "layout");
  return { ok: true, documents: await loadDocuments(catId) };
}
