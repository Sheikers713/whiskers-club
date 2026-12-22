import type { DocumentCategory } from "@prisma/client";

export const DOCUMENT_CATEGORIES: readonly DocumentCategory[] = [
  "TESTS",
  "CONCLUSION",
  "PRESCRIPTION",
  "CLINIC_INVOICE",
  "VET_PASSPORT",
  "CONTRACT",
  "PHOTO",
  "OTHER",
];

/** Admin labels of medical document kinds. */
export const documentCategoryLabels: Record<DocumentCategory, string> = {
  TESTS: "Анализы",
  CONCLUSION: "Заключение врача",
  PRESCRIPTION: "Назначение",
  CLINIC_INVOICE: "Счёт клиники",
  VET_PASSPORT: "Ветпаспорт",
  CONTRACT: "Договор",
  PHOTO: "Снимок / фото",
  OTHER: "Другое",
};
