import { initialState } from "../data";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { AppState, BudgetEntry, GroceryItem, PurchaseItem, TaskItem } from "../types";

type SettingsRow = {
  id: string;
  couple_name: string;
  seed_version: string;
  started_at: string;
};

type PurchaseRow = {
  id: string;
  phase: PurchaseItem["phase"];
  category: string;
  name: string;
  quantity: number | string;
  average_price: number | string;
  notes: string;
  source_url: string | null;
  location: PurchaseItem["location"];
  purchased: boolean;
};

type GroceryRow = {
  id: string;
  name: string;
  category: string;
  quantity: number | string;
  unit: string;
  estimated_price: number | string;
  recurrence: string;
  checked: boolean;
};

type BudgetRow = {
  id: string;
  label: string;
  owner: BudgetEntry["owner"];
  type: BudgetEntry["type"];
  category: string;
  amount: number | string;
  due_day: number | null;
  fixed: boolean;
};

type TaskRow = {
  id: string;
  title: string;
  assignee: TaskItem["assignee"];
  category: string;
  priority: TaskItem["priority"];
  due_date: string | null;
  done: boolean;
};

const tableNames = ["purchase_items", "grocery_items", "budget_entries", "tasks"] as const;

export function readLocalState(storageKey: string): AppState {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as AppState;
    return normalizeState(parsed);
  } catch {
    return initialState;
  }
}

export function writeLocalState(storageKey: string, state: AppState) {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

export async function loadRemoteState(): Promise<AppState | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const [settingsResult, purchaseResult, groceryResult, budgetResult, tasksResult] = await Promise.all([
    supabase.from("app_settings").select("id,couple_name,seed_version,started_at").eq("id", "main").maybeSingle(),
    supabase.from("purchase_items").select("*").order("updated_at", { ascending: false }),
    supabase.from("grocery_items").select("*").order("updated_at", { ascending: false }),
    supabase.from("budget_entries").select("*").order("updated_at", { ascending: false }),
    supabase.from("tasks").select("*").order("updated_at", { ascending: false }),
  ]);

  const error = settingsResult.error ?? purchaseResult.error ?? groceryResult.error ?? budgetResult.error ?? tasksResult.error;
  if (error) throw error;

  const isEmpty =
    !purchaseResult.data?.length &&
    !groceryResult.data?.length &&
    !budgetResult.data?.length &&
    !tasksResult.data?.length;

  if (isEmpty) {
    await saveRemoteState(initialState);
    return initialState;
  }

  const settings = settingsResult.data as SettingsRow | null;

  return normalizeState({
    purchaseItems: ((purchaseResult.data ?? []) as PurchaseRow[]).map(fromPurchaseRow),
    groceryItems: ((groceryResult.data ?? []) as GroceryRow[]).map(fromGroceryRow),
    budgetEntries: ((budgetResult.data ?? []) as BudgetRow[]).map(fromBudgetRow),
    tasks: ((tasksResult.data ?? []) as TaskRow[]).map(fromTaskRow),
    settings: {
      coupleName: settings?.couple_name ?? initialState.settings.coupleName,
      seedVersion: settings?.seed_version ?? initialState.settings.seedVersion,
      startedAt: settings?.started_at ?? initialState.settings.startedAt,
    },
  });
}

export async function saveRemoteState(state: AppState) {
  if (!isSupabaseConfigured || !supabase) return;

  await ensureNoTableError(
    await supabase.from("app_settings").upsert({
      id: "main",
      couple_name: state.settings.coupleName,
      seed_version: state.settings.seedVersion,
      started_at: state.settings.startedAt,
    }),
  );

  await Promise.all([
    replaceTable("purchase_items", state.purchaseItems.map(toPurchaseRow)),
    replaceTable("grocery_items", state.groceryItems.map(toGroceryRow)),
    replaceTable("budget_entries", state.budgetEntries.map(toBudgetRow)),
    replaceTable("tasks", state.tasks.map(toTaskRow)),
  ]);
}

async function replaceTable(table: (typeof tableNames)[number], rows: Array<Record<string, unknown> & { id: string }>) {
  if (!supabase) return;

  if (rows.length) {
    await ensureNoTableError(await supabase.from(table).upsert(rows));
  }

  const current = await supabase.from(table).select("id");
  await ensureNoTableError(current);

  const nextIds = new Set(rows.map((row) => row.id));
  const staleIds = (current.data ?? []).map((row) => row.id as string).filter((id) => !nextIds.has(id));

  if (staleIds.length) {
    await ensureNoTableError(await supabase.from(table).delete().in("id", staleIds));
  }
}

function ensureNoTableError(result: { error: unknown }) {
  if (result.error) throw result.error;
}

function normalizeState(state: AppState): AppState {
  return {
    ...initialState,
    ...state,
    settings: { ...initialState.settings, ...(state.settings ?? {}) },
  };
}

function fromPurchaseRow(row: PurchaseRow): PurchaseItem {
  return {
    id: row.id,
    phase: row.phase,
    category: row.category,
    name: row.name,
    quantity: Number(row.quantity),
    averagePrice: Number(row.average_price),
    notes: row.notes,
    sourceUrl: row.source_url ?? undefined,
    location: row.location,
    purchased: row.purchased,
  };
}

function toPurchaseRow(item: PurchaseItem): PurchaseRow {
  return {
    id: item.id,
    phase: item.phase,
    category: item.category,
    name: item.name,
    quantity: item.quantity,
    average_price: item.averagePrice,
    notes: item.notes,
    source_url: item.sourceUrl ?? null,
    location: item.location,
    purchased: item.purchased,
  };
}

function fromGroceryRow(row: GroceryRow): GroceryItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    quantity: Number(row.quantity),
    unit: row.unit,
    estimatedPrice: Number(row.estimated_price),
    recurrence: row.recurrence,
    checked: row.checked,
  };
}

function toGroceryRow(item: GroceryItem): GroceryRow {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
    estimated_price: item.estimatedPrice,
    recurrence: item.recurrence,
    checked: item.checked,
  };
}

function fromBudgetRow(row: BudgetRow): BudgetEntry {
  return {
    id: row.id,
    label: row.label,
    owner: row.owner,
    type: row.type,
    category: row.category,
    amount: Number(row.amount),
    dueDay: row.due_day ?? undefined,
    fixed: row.fixed,
  };
}

function toBudgetRow(entry: BudgetEntry): BudgetRow {
  return {
    id: entry.id,
    label: entry.label,
    owner: entry.owner,
    type: entry.type,
    category: entry.category,
    amount: entry.amount,
    due_day: entry.dueDay ?? null,
    fixed: entry.fixed,
  };
}

function fromTaskRow(row: TaskRow): TaskItem {
  return {
    id: row.id,
    title: row.title,
    assignee: row.assignee,
    category: row.category,
    priority: row.priority,
    dueDate: row.due_date ?? "",
    done: row.done,
  };
}

function toTaskRow(task: TaskItem): TaskRow {
  return {
    id: task.id,
    title: task.title,
    assignee: task.assignee,
    category: task.category,
    priority: task.priority,
    due_date: task.dueDate || null,
    done: task.done,
  };
}
