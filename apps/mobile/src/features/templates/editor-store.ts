import type { ExerciseListItem, TemplateDraft, TemplateSource, WorkoutTemplate } from "@mirra/contracts";
import { create } from "zustand";

import { EDITOR } from "@/content/templates";
import { createTemplate, getTemplate, newTemplateKey, updateTemplate } from "@/lib/api/templates";
import { errorMessage, logger } from "@/lib/logger";

import {
  addRows,
  cleanName,
  moveRow,
  patchRow,
  removeRow,
  rowFromLibrary,
  rowsFromDraft,
  rowsFromTemplate,
  signature,
  swapRow,
  toCreateBody,
  toExercises,
  validate,
  type EditorRow,
  type RowPatch,
} from "./editor-model";
import { templateErrorKind, templateErrorText, type TemplateErrorKind } from "./template-errors";
import { useTemplatesStore } from "./templates-store";

type EditorError = { readonly kind: TemplateErrorKind; readonly text: string };

type State = {
  /** Null = a new workout (POST); an id = an edit (PUT with `version`). */
  readonly templateId: string | null;
  readonly version: number;
  readonly source: TemplateSource;
  readonly name: string;
  readonly rows: readonly EditorRow[];
  /** `signature` at load / last save: differs = unsaved changes. */
  readonly base: string;
  /** One Idempotency-Key per new workout: a retry or double tap never creates two. */
  readonly createKey: string;
  readonly load: "ready" | "loading" | "error";
  readonly saving: boolean;
  readonly error: EditorError | null;
  /** Limit line (20 exercises). */
  readonly notice: string | null;
  readonly openNew: () => void;
  /** AI draft → editor, unsaved (`Edit first`). */
  readonly openDraft: (draft: TemplateDraft) => void;
  readonly openTemplate: (id: string) => Promise<void>;
  readonly setName: (raw: string) => void;
  readonly add: (items: readonly ExerciseListItem[]) => void;
  readonly swap: (key: string, item: ExerciseListItem) => void;
  readonly remove: (key: string) => void;
  readonly move: (key: string, to: number) => void;
  readonly patch: (key: string, patch: RowPatch) => void;
  readonly dirty: () => boolean;
  /** Saved workout, or null (blocked, in flight, or failed: see `error`). */
  readonly save: () => Promise<WorkoutTemplate | null>;
  /** After a 409: take the server copy (local edits are replaced). */
  readonly reload: () => Promise<void>;
};

const limits = () => useTemplatesStore.getState().limits;

const blank = {
  templateId: null as string | null,
  version: 1,
  source: "manual" as TemplateSource,
  name: "",
  rows: [] as readonly EditorRow[],
  base: signature("", []),
  load: "ready" as State["load"],
  saving: false,
  error: null as EditorError | null,
  notice: null as string | null,
};

const fromTemplate = (t: WorkoutTemplate) => {
  const rows = rowsFromTemplate(t);
  return {
    templateId: t.id,
    version: t.version,
    source: t.source,
    name: t.name,
    rows,
    base: signature(t.name, rows),
    load: "ready" as const,
    error: null,
    notice: null,
  };
};

export const useEditorStore = create<State>((set, get) => ({
  ...blank,
  createKey: newTemplateKey(),

  openNew: () => set({ ...blank, createKey: newTemplateKey() }),

  openDraft: (draft) => {
    const name = cleanName(draft.name, limits().maxNameLength);
    // Base stays empty: a draft is unsaved work, so leaving asks first.
    set({ ...blank, createKey: newTemplateKey(), source: "ai", name, rows: rowsFromDraft(draft) });
  },

  openTemplate: async (id) => {
    const cached = useTemplatesStore.getState().items.find((t) => t.id === id);
    if (cached) {
      set({ ...blank, createKey: newTemplateKey(), ...fromTemplate(cached) });
      return;
    }
    set({ ...blank, createKey: newTemplateKey(), templateId: id, load: "loading" });
    try {
      const t = await getTemplate(id);
      if (get().templateId === id) set(fromTemplate(t));
    } catch (err) {
      logger.warn("templates.editor.load_failed", { message: errorMessage(err) });
      if (get().templateId === id) set({ load: "error" });
    }
  },

  setName: (raw) => set({ name: cleanName(raw, limits().maxNameLength), error: null }),

  add: (items) => {
    const max = limits().maxExercises;
    const { rows, dropped } = addRows(get().rows, items.map(rowFromLibrary), max);
    set({ rows, notice: dropped > 0 ? EDITOR.maxExercises(max) : null, error: null });
  },

  swap: (key, item) => set((s) => ({ rows: s.rows.map((r) => (r.key === key ? swapRow(r, item) : r)), error: null })),

  remove: (key) => set((s) => ({ rows: removeRow(s.rows, key), notice: null, error: null })),

  move: (key, to) => set((s) => ({ rows: moveRow(s.rows, key, to) })),

  patch: (key, patch) => set((s) => ({ rows: s.rows.map((r) => (r.key === key ? patchRow(r, patch) : r)) })),

  dirty: () => signature(get().name, get().rows) !== get().base,

  save: async () => {
    const s = get();
    if (s.saving || !validate(s.name, s.rows, limits().maxExercises).canSave) return null;
    set({ saving: true, error: null });
    try {
      const saved = s.templateId
        ? await updateTemplate(s.templateId, { name: s.name.trim(), exercises: toExercises(s.rows), version: s.version })
        : await createTemplate(toCreateBody(s.name, s.rows, s.source), s.createKey);
      useTemplatesStore.getState().put(saved);
      set({ ...fromTemplate(saved), saving: false });
      return saved;
    } catch (err) {
      const kind = templateErrorKind(err);
      logger.warn("templates.editor.save_failed", { kind, message: errorMessage(err) });
      set({
        saving: false,
        error: { kind, text: templateErrorText(kind, limits().maxTemplates) },
        // Deleted on another device: keep the work and let Save store it as a new workout.
        ...(kind === "gone"
          ? { templateId: null, createKey: newTemplateKey(), rows: get().rows.map(({ id: _id, ...r }) => r) }
          : {}),
      });
      if (kind === "gone") void useTemplatesStore.getState().hydrate({ force: true });
      return null;
    }
  },

  reload: async () => {
    const id = get().templateId;
    if (!id) return;
    set({ load: "loading", error: null });
    try {
      const t = await getTemplate(id);
      useTemplatesStore.getState().put(t);
      if (get().templateId === id) set(fromTemplate(t));
    } catch (err) {
      const kind = templateErrorKind(err);
      set({ load: "ready", error: { kind, text: templateErrorText(kind, limits().maxTemplates) } });
    }
  },
}));
