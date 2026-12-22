"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { DocumentCategory, PublicationState } from "@prisma/client";
import {
  deleteCatDocument,
  loadCatQuickEdit,
  quickSaveCat,
  saveCatDocument,
  type QuickData,
  type QuickDoc,
} from "@/lib/actions/cat-quick";
import { DOCUMENT_CATEGORIES, documentCategoryLabels } from "@/lib/document-categories";
import { actionFailed, isNextControlFlow } from "@/lib/action-error";
import { shrinkFormFiles } from "@/lib/upload-shrink";
import { StatusPill } from "./StatusPill";

const inputCls = "mt-1 block w-full rounded-lg border border-line bg-paper px-3 py-2 text-base focus:border-ink focus:outline-none";
const btnCls = "inline-flex items-center justify-center rounded-[var(--radius-control)] bg-ink px-5 py-2.5 font-semibold text-milk hover:bg-brick disabled:opacity-50";
const btnSmallCls = "rounded-md bg-paper px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:bg-milk disabled:opacity-50";

const stateLabels: Record<PublicationState, string> = {
  PUBLISHED: "На сайте",
  DRAFT: "Черновик",
  HIDDEN: "Скрыт",
  ARCHIVED: "В архиве",
};

/**
 * «Редактировать» on a cat's card or page, shown only to signed-in editors.
 * `variant="card"` sits in the card's top right corner and shows on hover
 * (always on touch screens); `variant="page"` is a regular button.
 */
export function CatEditButton({ catId, variant }: { catId: string; variant: "card" | "page" }) {
  const [open, setOpen] = useState(false);
  const cls =
    variant === "card"
      ? "absolute right-3 top-3 z-20 rounded-md bg-ink/85 px-3 py-1 text-xs font-semibold text-milk shadow-sm backdrop-blur transition hover:bg-brick focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      : "rounded-[var(--radius-control)] bg-ink px-4 py-2 text-sm font-semibold text-milk hover:bg-brick";
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cls} title="Быстрая правка (видно только админам)">
        ✎ Редактировать
      </button>
      {open && createPortal(<Drawer catId={catId} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Drawer({ catId, onClose }: { catId: string; onClose: () => void }) {
  const [data, setData] = useState<QuickData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    loadCatQuickEdit(catId)
      .then((r) => {
        if (!alive) return;
        if ("error" in r) setLoadError(r.error);
        else setData(r);
      })
      .catch((e) => alive && setLoadError(actionFailed(e)));
    return () => {
      alive = false;
    };
  }, [catId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Быстрая правка кота"
        className="h-full w-full max-w-xl overflow-y-auto bg-milk text-ink shadow-2xl outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-milk/95 px-5 py-3 backdrop-blur">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Быстрая правка</p>
            <h2 className="truncate text-xl font-bold">{data?.cat.name ?? "…"}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="rounded-md px-3 py-1 text-2xl leading-none hover:bg-line">
            ×
          </button>
        </div>
        <div className="space-y-6 px-5 py-5">
          {loadError && <p className="rounded-lg bg-brick-soft px-4 py-3 font-medium text-brick-dark">{loadError}</p>}
          {!data && !loadError && <p className="text-ink-soft">Загружаю…</p>}
          {data && <Editor data={data} />}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] bg-paper p-4 ring-1 ring-line">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">{title}</h3>
        {aside}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Message({ kind, text }: { kind: "ok" | "error" | "note"; text: string }) {
  const cls = kind === "error" ? "bg-brick-soft text-brick-dark" : kind === "ok" ? "bg-sage-soft text-ink" : "bg-cream-deep text-ink";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-2.5 text-sm font-medium ${cls}`}>
      {text}
    </p>
  );
}

type HealthRow = { name: string; label: string; value: string; yes: string; no: string; unknown: string };

function Editor({ data }: { data: QuickData }) {
  const router = useRouter();
  const { cat } = data;
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ kind: "ok" | "error" | "note"; text: string } | null>(null);
  const [docs, setDocs] = useState<QuickDoc[]>(data.documents);

  const testRow = (name: "fiv" | "felv", label: string): HealthRow => ({
    name,
    label,
    value: cat[name],
    yes: "POSITIVE",
    no: "NEGATIVE",
    unknown: cat[name] === "PENDING" ? "PENDING" : "NOT_TESTED",
  });
  const health: HealthRow[] = [
    { name: "sterilized", label: "Стерилизация", value: cat.sterilized, yes: "YES", no: "NO", unknown: "UNKNOWN" },
    { name: "vaccinated", label: "Вакцинация", value: cat.vaccinated, yes: "YES", no: "NO", unknown: "UNKNOWN" },
    { name: "chipped", label: "Чип", value: cat.chipped, yes: "YES", no: "NO", unknown: "UNKNOWN" },
    testRow("fiv", "FIV"),
    testRow("felv", "FeLV"),
  ];

  return (
    <>
      <div className="flex flex-wrap gap-2 text-sm">
        <a href={`/admin/cats/${cat.id}`} target="_blank" className={btnSmallCls}>
          Полная анкета в админке ↗
        </a>
        <a href={`/admin/cats/${cat.id}#photos`} target="_blank" className={btnSmallCls}>
          Фото и видео ↗
        </a>
        <a href={`/admin/cats/${cat.id}#updates`} target="_blank" className={btnSmallCls}>
          Новости ↗
        </a>
        {data.canFinance && (
          <a href={`/admin/finance?cat=${cat.id}`} target="_blank" className={btnSmallCls}>
            Расходы и чеки ↗
          </a>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setMsg(null);
          start(async () => {
            try {
              const r = await quickSaveCat(fd);
              if ("error" in r) setMsg({ kind: "error", text: r.error });
              else {
                setMsg(r.note ? { kind: "note", text: r.note } : { kind: "ok", text: "Сохранено ✓" });
                router.refresh();
              }
            } catch (err) {
              if (isNextControlFlow(err)) throw err;
              setMsg({ kind: "error", text: actionFailed(err) });
            }
          });
        }}
      >
        <input type="hidden" name="id" value={cat.id} />
        <fieldset disabled={pending} className="min-w-0 space-y-6">
          <Section title="Статус">
            <div className="flex flex-wrap gap-2">
              {data.statuses.map((s) => (
                <label key={s.id} className="relative">
                  <input type="radio" name="statusId" value={s.id} defaultChecked={cat.statusId === s.id} className="peer sr-only" />
                  <StatusPill
                    status={s}
                    sex={cat.sex}
                    big
                    className="cursor-pointer opacity-60 hover:opacity-100 peer-checked:opacity-100 peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-orange"
                  />
                </label>
              ))}
            </div>
            <label className="block">
              <span className="text-sm font-medium">Публикация</span>
              <select name="state" defaultValue={cat.state} className={inputCls}>
                {(Object.keys(stateLabels) as PublicationState[]).map((s) => (
                  <option key={s} value={s}>
                    {stateLabels[s]}
                  </option>
                ))}
              </select>
            </label>
          </Section>

          <Section title="Описание">
            <p className="text-xs text-ink-soft">По-русски. Английский и сербский переводы обновятся сами, если их не правили вручную.</p>
            <TextArea name="summary" label="Коротко (для карточки в каталоге)" value={cat.summary} rows={2} />
            <TextArea name="story" label="История" value={cat.story} rows={5} />
            <TextArea name="character" label="Характер и привычки" value={cat.character} rows={3} />
            <TextArea name="health" label="Здоровье и особые потребности" value={cat.health} rows={3} />
          </Section>

          <Section title="Здоровье">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-ink-soft">
                  <th className="py-1 text-left font-medium" />
                  {["Да", "Нет", "Неизвестно"].map((l) => (
                    <th key={l} className="w-20 py-1 text-center font-medium">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {health.map((r) => (
                  <tr key={r.name}>
                    <th scope="row" className="py-2 text-left font-medium">
                      {r.label}
                      {r.value === "PENDING" && <span className="ml-1 text-xs font-normal text-ink-soft">(ждём результат)</span>}
                    </th>
                    {(["yes", "no", "unknown"] as const).map((k) => (
                      <td key={k} className="py-2 text-center">
                        <input type="radio" name={r.name} value={r[k]} defaultChecked={r.value === r[k]} aria-label={`${r.label}: ${k}`} className="h-4 w-4 cursor-pointer" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <div className="sticky bottom-0 -mx-5 space-y-2 border-t border-line bg-milk/95 px-5 py-3 backdrop-blur">
            {msg && <Message {...msg} />}
            <div className="flex items-center gap-3">
              <button className={btnCls}>{pending ? "Сохраняю…" : "Сохранить"}</button>
              {pending && <span className="text-sm text-ink-soft">С переводом это занимает до минуты.</span>}
            </div>
          </div>
        </fieldset>
      </form>

      <Documents catId={cat.id} docs={docs} setDocs={setDocs} />
    </>
  );
}

function TextArea({ name, label, value, rows }: { name: string; label: string; value: string; rows: number }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <textarea name={name} defaultValue={value} rows={rows} className={inputCls} />
    </label>
  );
}

/** Runs a document action from a form and reports its result. */
function useDocAction(setDocs: (d: QuickDoc[]) => void, onDone?: () => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: typeof saveCatDocument, form: HTMLFormElement, submitter?: HTMLElement | null) => {
    const raw = new FormData(form, submitter ?? undefined);
    setError(null);
    start(async () => {
      try {
        const r = await action(await shrinkFormFiles(raw));
        if ("error" in r) setError(r.error);
        else {
          setDocs(r.documents);
          onDone?.();
          router.refresh();
        }
      } catch (err) {
        if (isNextControlFlow(err)) throw err;
        setError(actionFailed(err));
      }
    });
  };
  return { pending, error, run };
}

function Documents({ catId, docs, setDocs }: { catId: string; docs: QuickDoc[]; setDocs: (d: QuickDoc[]) => void }) {
  const [adding, setAdding] = useState(false);
  return (
    <Section
      title="Анализы и документы"
      aside={
        !adding && (
          <button type="button" onClick={() => setAdding(true)} className={btnSmallCls}>
            + Добавить
          </button>
        )
      }
    >
      <p className="text-xs text-ink-soft">
        Загруженный файл виден только админам. На сайте показывается публичная копия: файл с закрашенными личными данными или сам файл, если в нём их нет.
      </p>
      {adding && <DocForm catId={catId} setDocs={setDocs} onDone={() => setAdding(false)} />}
      {docs.length === 0 && !adding && <p className="text-sm text-ink-soft">Пока нет документов.</p>}
      {docs.length > 0 && (
        <ul className="divide-y divide-line">
          {docs.map((d) => (
            <DocRow key={d.id} catId={catId} doc={d} setDocs={setDocs} />
          ))}
        </ul>
      )}
    </Section>
  );
}

function DocRow({ catId, doc, setDocs }: { catId: string; doc: QuickDoc; setDocs: (d: QuickDoc[]) => void }) {
  const [editing, setEditing] = useState(false);
  const shown = doc.state === "PUBLISHED" && !!doc.redactedFileId;
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{doc.title || documentCategoryLabels[doc.category]}</p>
          <p className="text-xs text-ink-soft">
            {documentCategoryLabels[doc.category]}
            {doc.date && ` · ${doc.date.split("-").reverse().join(".")}`} ·{" "}
            <span className={shown ? "font-semibold text-sage" : ""}>{shown ? "на сайте" : "только для админов"}</span>
          </p>
          <p className="mt-1 flex flex-wrap gap-3 text-xs">
            <a href={`/admin/files/${doc.fileId}`} target="_blank" className="underline">
              Оригинал
            </a>
            {doc.redactedFileId && doc.redactedFileId !== doc.fileId && (
              <a href={`/admin/files/${doc.redactedFileId}`} target="_blank" className="underline">
                Публичная копия
              </a>
            )}
          </p>
        </div>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className={btnSmallCls}>
            Изменить
          </button>
        )}
      </div>
      {editing && (
        <div className="mt-3">
          <DocForm catId={catId} doc={doc} setDocs={setDocs} onDone={() => setEditing(false)} />
        </div>
      )}
    </li>
  );
}

function DocForm({ catId, doc, setDocs, onDone }: { catId: string; doc?: QuickDoc; setDocs: (d: QuickDoc[]) => void; onDone: () => void }) {
  const { pending, error, run } = useDocAction(setDocs, onDone);
  const samePublic = !!doc && doc.redactedFileId === doc.fileId;
  const [noPersonal, setNoPersonal] = useState(samePublic);
  return (
    <form
      className="space-y-3 rounded-lg bg-milk p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter;
        if (submitter?.dataset.op === "delete") {
          if (!confirm("Удалить документ вместе с файлами?")) return;
          run(deleteCatDocument, e.currentTarget, submitter);
        } else run(saveCatDocument, e.currentTarget, submitter);
      }}
    >
      <input type="hidden" name="catId" value={catId} />
      {doc && <input type="hidden" name="id" value={doc.id} />}
      <fieldset disabled={pending} className="contents">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium">Что это</span>
            <select name="category" defaultValue={doc?.category ?? "TESTS"} className={inputCls}>
              {DOCUMENT_CATEGORIES.map((c: DocumentCategory) => (
                <option key={c} value={c}>
                  {documentCategoryLabels[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium">Дата</span>
            <input type="date" name="documentDate" defaultValue={doc?.date ?? ""} className={inputCls} />
          </label>
        </div>
        <label className="block">
          <span className="text-sm font-medium">Название</span>
          <input name="title" defaultValue={doc?.title ?? ""} placeholder="Например: общий анализ крови" className={inputCls} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{doc ? `Заменить файл (сейчас: ${doc.fileName})` : "Файл (PDF или фото, до 25 МБ)"}</span>
          <input type="file" name="file" accept="application/pdf,image/*" required={!doc} className="mt-1 block w-full text-sm" />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="noPersonalData" checked={noPersonal} onChange={(e) => setNoPersonal(e.target.checked)} className="mt-1" />
          <span>В файле нет личных данных (имён, телефонов, адресов), его можно показывать как есть</span>
        </label>
        {!noPersonal && (
          <label className="block">
            <span className="text-sm font-medium">
              Публичная копия с закрашенными данными
              {doc?.redactedName && doc.redactedFileId !== doc.fileId ? ` (сейчас: ${doc.redactedName})` : ""}
            </span>
            <input type="file" name="redacted" accept="application/pdf,image/*" className="mt-1 block w-full text-sm" />
          </label>
        )}
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="published" defaultChecked={doc ? doc.state === "PUBLISHED" : true} />
          Показывать на странице кота
        </label>
        <p className="text-xs text-ink-soft">Без публичной копии документ виден только админам, даже с этой галочкой.</p>
        {error && <Message kind="error" text={error} />}
        <div className="flex flex-wrap gap-2">
          <button className={btnCls}>{pending ? "Сохраняю…" : doc ? "Сохранить" : "Добавить"}</button>
          <button type="button" onClick={onDone} className="rounded-[var(--radius-control)] px-4 py-2.5 font-semibold hover:bg-line">
            Отмена
          </button>
          {doc && (
            <button data-op="delete" className="ml-auto rounded-[var(--radius-control)] px-4 py-2.5 font-semibold text-brick hover:bg-brick-soft">
              Удалить
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
