export type TabKey = "dashboard" | "mercado" | "casinha" | "orcamento" | "tarefas";

export type Person = "Matheus" | "Ana Luiza" | "Ambos";

export type PurchaseLocation = "Internet" | "Centro da cidade" | "Loja grande" | "Indefinido";

export type Priority = "Alta" | "Média" | "Baixa";

export type PurchaseItem = {
  id: string;
  phase: "Antes/semana da mudança" | "Até o primeiro mês";
  category: string;
  name: string;
  quantity: number;
  averagePrice: number;
  notes: string;
  sourceUrl?: string;
  location: PurchaseLocation;
  purchased: boolean;
};

export type GroceryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  recurrence: string;
  checked: boolean;
};

export type BudgetEntry = {
  id: string;
  label: string;
  owner: Person;
  type: "Receita" | "Despesa";
  category: string;
  amount: number;
  dueDay?: number;
  fixed: boolean;
};

export type TaskItem = {
  id: string;
  title: string;
  assignee: Person;
  category: string;
  priority: Priority;
  dueDate: string;
  done: boolean;
};

export type AppState = {
  purchaseItems: PurchaseItem[];
  groceryItems: GroceryItem[];
  budgetEntries: BudgetEntry[];
  tasks: TaskItem[];
  settings: {
    coupleName: string;
    seedVersion: string;
    startedAt: string;
  };
};
