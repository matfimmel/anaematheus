import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  BadgeDollarSign,
  BarChart3,
  Bath,
  BedDouble,
  BriefcaseBusiness,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  CloudDownload,
  CloudUpload,
  Coffee,
  ExternalLink,
  Home,
  Laptop,
  ListChecks,
  MapPin,
  Menu,
  Minus,
  Moon,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Sofa,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Utensils,
  WalletCards,
  WashingMachine,
  Wifi,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { initialState } from "./data";
import { isSupabaseConfigured } from "./lib/supabase";
import { loadRemoteState, readLocalState, saveRemoteState, writeLocalState } from "./services/appData";
import type {
  AppState,
  BudgetEntry,
  GroceryItem,
  Person,
  Priority,
  PurchaseItem,
  PurchaseLocation,
  TabKey,
  TaskItem,
} from "./types";

const STORAGE_KEY = "controleAnaLuizaMatheus.v1";
const THEME_KEY = "controleAnaLuizaMatheus.theme";

const tabs: Array<{ key: TabKey; label: string; icon: typeof Home }> = [
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
  { key: "mercado", label: "Lista Mercado", icon: ShoppingBasket },
  { key: "casinha", label: "Casinha do Amor", icon: Home },
  { key: "orcamento", label: "Orçamento Casal", icon: WalletCards },
  { key: "tarefas", label: "Tarefas", icon: ListChecks },
];

const categories = ["Cozinha", "Banheiro", "Lavanderia", "Quarto", "Sala", "Limpeza", "Extras"];
const groceryCategories = ["Mercearia", "Café da manhã", "Laticínios", "Frios e proteínas", "Padaria", "Limpeza", "Higiene", "Outros"];
const persons: Person[] = ["Matheus", "Ana Luiza", "Ambos"];
const budgetOwners: Person[] = ["Ana Luiza", "Matheus", "Ambos"];
const priorities: Priority[] = ["Alta", "Média", "Baixa"];
const locations: PurchaseLocation[] = ["Internet", "Centro da cidade", "Loja grande", "Indefinido"];
const locationIcons: Record<PurchaseLocation, typeof Home> = {
  Internet: Wifi,
  "Centro da cidade": MapPin,
  "Loja grande": Store,
  Indefinido: ShoppingBag,
};

const chartColors = ["#79d8f6", "#ff8a7a", "#a7e8c8", "#ffe59d", "#9aa8ff", "#d7c8ff"];

function currency(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

function numberValue(value: string) {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

type Theme = "light" | "dark";

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

function categoryIcon(category: string) {
  const map: Record<string, typeof Home> = {
    Cozinha: Utensils,
    Banheiro: Bath,
    Lavanderia: WashingMachine,
    Quarto: BedDouble,
    Sala: Sofa,
    Limpeza: Sparkles,
    Extras: ShoppingBag,
    Mercearia: ShoppingBasket,
    "Café da manhã": Coffee,
    Laticínios: ShoppingBag,
    "Frios e proteínas": Utensils,
    Padaria: ShoppingBag,
    Higiene: Bath,
    Moradia: Home,
    Casa: Home,
    Mudança: BriefcaseBusiness,
    Salário: CircleDollarSign,
    Financeiro: ReceiptText,
    Organização: ClipboardCheck,
  };
  return map[category] ?? ShoppingBag;
}

function App() {
  const [state, setState] = useState<AppState>(() => readLocalState(STORAGE_KEY));
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [syncLabel, setSyncLabel] = useState(isSupabaseConfigured ? "Conectando banco" : "Modo local");
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const importRef = useRef<HTMLInputElement | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? "Ativar modo claro" : "Ativar modo noturno";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    loadRemoteState()
      .then((remoteState) => {
        if (cancelled) return;
        if (!remoteState) {
          setSyncLabel("Modo local");
          return;
        }
        setState(remoteState);
        writeLocalState(STORAGE_KEY, remoteState);
        setSyncLabel("Banco sincronizado");
      })
      .catch((error) => {
        console.error("Supabase load failed", error);
        if (!cancelled) setSyncLabel("Falha no banco");
      });

    return () => {
      cancelled = true;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const scheduleRemoteSave = (nextState: AppState) => {
    if (!isSupabaseConfigured) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    setSyncLabel("Salvando");
    syncTimerRef.current = window.setTimeout(() => {
      saveRemoteState(nextState)
        .then(() => setSyncLabel("Banco sincronizado"))
        .catch((error) => {
          console.error("Supabase save failed", error);
          setSyncLabel("Falha ao salvar");
        });
    }, 500);
  };

  const saveState = (next: AppState | ((current: AppState) => AppState)) => {
    setState((current) => {
      const resolved = typeof next === "function" ? next(current) : next;
      writeLocalState(STORAGE_KEY, resolved);
      scheduleRemoteSave(resolved);
      return resolved;
    });
  };

  const metrics = useMemo(() => buildMetrics(state), [state]);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `controle-ana-luiza-matheus-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = async (file: File) => {
    const text = await file.text();
    const parsed = JSON.parse(text) as AppState;
    saveState({
      ...initialState,
      ...parsed,
      settings: { ...initialState.settings, ...parsed.settings },
    });
  };

  const resetSeed = () => {
    saveState(initialState);
  };

  const renderTab = () => {
    if (activeTab === "dashboard") return <Dashboard state={state} metrics={metrics} setActiveTab={setActiveTab} />;
    if (activeTab === "mercado") {
      return (
        <MarketList
          items={state.groceryItems}
          save={(items) => saveState((current) => ({ ...current, groceryItems: items }))}
        />
      );
    }
    if (activeTab === "casinha") {
      return (
        <LoveHouse
          items={state.purchaseItems}
          save={(items) => saveState((current) => ({ ...current, purchaseItems: items }))}
        />
      );
    }
    if (activeTab === "orcamento") {
      return (
        <Budget
          entries={state.budgetEntries}
          save={(entries) => saveState((current) => ({ ...current, budgetEntries: entries }))}
        />
      );
    }
    return (
      <Tasks
        tasks={state.tasks}
        save={(tasks) => saveState((current) => ({ ...current, tasks }))}
      />
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark">AM</div>
          <div>
            <p className="eyebrow">Controle do lar</p>
            <h1>Controle Ana Luiza & Matheus</h1>
          </div>
        </div>
        <nav className="desktop-nav" aria-label="Abas principais">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                className={activeTab === tab.key ? "nav-pill active" : "nav-pill"}
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                type="button"
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
            title={themeLabel}
            type="button"
            aria-label={themeLabel}
          >
            <ThemeIcon size={18} />
          </button>
          <span className="sync-pill">{syncLabel}</span>
          <button className="icon-button" onClick={exportBackup} title="Exportar backup JSON" type="button">
            <CloudDownload size={18} />
          </button>
          <button className="icon-button" onClick={() => importRef.current?.click()} title="Importar backup JSON" type="button">
            <CloudUpload size={18} />
          </button>
          <button className="icon-button" onClick={resetSeed} title="Restaurar dados iniciais" type="button">
            <RefreshCw size={18} />
          </button>
          <input
            ref={importRef}
            className="hidden-input"
            type="file"
            accept="application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importBackup(file).catch(() => alert("Não consegui importar esse backup."));
              event.target.value = "";
            }}
          />
        </div>
      </header>

      <aside className="side-rail">
        <button className="rail-menu" title="Menu" type="button">
          <Menu size={20} />
        </button>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              className={activeTab === tab.key ? "rail-button active" : "rail-button"}
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              title={tab.label}
              type="button"
            >
              <Icon size={21} />
            </button>
          );
        })}
      </aside>

      <main className="content">{renderTab()}</main>

      <nav className="mobile-nav" aria-label="Abas principais mobile">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              className={activeTab === tab.key ? "mobile-tab active" : "mobile-tab"}
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              type="button"
            >
              <Icon size={21} />
              <span>{tab.label.replace("Lista ", "").replace("Orçamento ", "")}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function buildMetrics(state: AppState) {
  const purchaseTotal = state.purchaseItems.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const purchaseDone = state.purchaseItems.filter((item) => item.purchased);
  const purchaseDoneTotal = purchaseDone.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const groceryTotal = state.groceryItems.reduce((sum, item) => sum + (item.checked ? 0 : item.estimatedPrice), 0);
  const openTasks = state.tasks.filter((task) => !task.done);
  const urgentTasks = openTasks.filter((task) => task.priority === "Alta");
  const income = state.budgetEntries.filter((entry) => entry.type === "Receita").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = state.budgetEntries.filter((entry) => entry.type === "Despesa").reduce((sum, entry) => sum + entry.amount, 0);
  const phaseData = ["Antes/semana da mudança", "Até o primeiro mês"].map((phase) => ({
    name: phase.replace("Antes/semana da mudança", "Antes").replace("Até o primeiro mês", "1º mês"),
    total: state.purchaseItems.filter((item) => item.phase === phase).reduce((sum, item) => sum + item.quantity * item.averagePrice, 0),
  }));
  const categoryData = categories.map((category) => ({
    name: category,
    total: state.purchaseItems.filter((item) => item.category === category).reduce((sum, item) => sum + item.quantity * item.averagePrice, 0),
  })).filter((item) => item.total > 0);

  return {
    purchaseTotal,
    purchaseDoneTotal,
    purchaseRemaining: purchaseTotal - purchaseDoneTotal,
    purchaseProgress: purchaseTotal ? Math.round((purchaseDoneTotal / purchaseTotal) * 100) : 0,
    groceryTotal,
    openTasks,
    urgentTasks,
    income,
    expenses,
    balance: income - expenses,
    phaseData,
    categoryData,
  };
}

function Dashboard({
  state,
  metrics,
  setActiveTab,
}: {
  state: AppState;
  metrics: ReturnType<typeof buildMetrics>;
  setActiveTab: (tab: TabKey) => void;
}) {
  const nextPurchases = state.purchaseItems.filter((item) => !item.purchased).slice(0, 4);
  const nextGroceries = state.groceryItems.filter((item) => !item.checked).slice(0, 4);

  return (
    <section className="page-stack">
      <Hero metrics={metrics} />
      <div className="stats-grid">
        <StatCard icon={Home} label="Falta comprar" value={currency(metrics.purchaseRemaining)} tone="blue" />
        <StatCard icon={ShoppingBasket} label="Mercado pendente" value={currency(metrics.groceryTotal)} tone="mint" />
        <StatCard icon={ListChecks} label="Tarefas abertas" value={String(metrics.openTasks.length)} tone="coral" />
        <StatCard icon={WalletCards} label="Saldo planejado" value={currency(metrics.balance)} tone="yellow" />
      </div>

      <div className="dashboard-grid">
        <Panel title="Compras por fase" icon={BarChart3}>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={metrics.phaseData}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `R$ ${Number(value) / 1000}k`} />
                <Tooltip formatter={(value) => currency(Number(value))} />
                <Bar dataKey="total" radius={[8, 8, 0, 0]} fill="#79d8f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Custo por cômodo" icon={Home}>
          <div className="chart-box pie-chart">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={metrics.categoryData} dataKey="total" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {metrics.categoryData.map((_, index) => (
                    <Cell key={index} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => currency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="legend-list">
              {metrics.categoryData.slice(0, 5).map((item, index) => (
                <span key={item.name}>
                  <i style={{ background: chartColors[index % chartColors.length] }} />
                  {item.name}
                </span>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="dashboard-grid three">
        <ActionList
          title="Próximas compras"
          icon={ShoppingBag}
          button="Abrir Casinha"
          onClick={() => setActiveTab("casinha")}
          items={nextPurchases.map((item) => `${item.name} · ${currency(item.averagePrice * item.quantity)}`)}
        />
        <ActionList
          title="Reposição da casa"
          icon={ShoppingBasket}
          button="Abrir Mercado"
          onClick={() => setActiveTab("mercado")}
          items={nextGroceries.map((item) => `${item.name} · ${item.quantity} ${item.unit}`)}
        />
        <ActionList
          title="Alertas"
          icon={AlertTriangle}
          button="Abrir Tarefas"
          onClick={() => setActiveTab("tarefas")}
          items={
            metrics.urgentTasks.length
              ? metrics.urgentTasks.slice(0, 4).map((task) => `${task.assignee}: ${task.title}`)
              : ["Sem tarefa urgente marcada", "Definir vencimentos das contas quando a planilha chegar"]
          }
        />
      </div>
    </section>
  );
}

function Hero({ metrics }: { metrics: ReturnType<typeof buildMetrics> }) {
  return (
    <section className="hero-panel">
      <div className="hero-copy">
        <p className="eyebrow">PWA do casal</p>
        <h2>Controle Ana Luiza & Matheus</h2>
        <p>
          Compras, mercado, tarefas e orçamento no mesmo lugar, pensado para a mudança e para a rotina da casa.
        </p>
        <div className="hero-progress">
          <div>
            <strong>{metrics.purchaseProgress}%</strong>
            <span>compras planejadas concluídas</span>
          </div>
          <div className="progress-track">
            <span style={{ width: `${metrics.purchaseProgress}%` }} />
          </div>
        </div>
      </div>
      <div className="hero-home" aria-hidden="true">
        <div className="home-roof" />
        <div className="home-body">
          <Home size={58} />
          <Sparkles size={26} />
        </div>
      </div>
    </section>
  );
}

function MarketList({
  items,
  save,
}: {
  items: GroceryItem[];
  save: (items: GroceryItem[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "Mercearia",
    quantity: "1",
    unit: "un.",
    estimatedPrice: "",
    recurrence: "Mensal",
  });

  const filtered = items.filter((item) =>
    `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  const pendingItems = items.filter((item) => !item.checked);
  const checkedItems = items.filter((item) => item.checked);
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.estimatedPrice, 0);

  const addItem = () => {
    if (!form.name.trim()) return;
    save([
      {
        id: uid("mercado"),
        name: form.name.trim(),
        category: form.category,
        quantity: Math.max(1, numberValue(form.quantity)),
        unit: form.unit,
        estimatedPrice: numberValue(form.estimatedPrice),
        recurrence: form.recurrence,
        checked: false,
      },
      ...items,
    ]);
    setForm({ name: "", category: "Mercearia", quantity: "1", unit: "un.", estimatedPrice: "", recurrence: "Mensal" });
  };

  return (
    <section className="page-stack">
      <PageTitle icon={ShoppingBasket} title="Lista Mercado" subtitle="Reposição da casa, compras recorrentes e itens que acabaram." />
      <div className="stats-grid compact">
        <StatCard icon={ShoppingBasket} label="Itens pendentes" value={String(pendingItems.length)} tone="blue" />
        <StatCard icon={CheckCircle2} label="Já marcados" value={String(checkedItems.length)} tone="mint" />
        <StatCard icon={ReceiptText} label="Estimativa atual" value={currency(pendingTotal)} tone="yellow" />
      </div>
      <div className="toolbar">
        <label className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar item ou categoria" />
        </label>
      </div>
      <FormGrid>
        <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Novo item" />
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {groceryCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} inputMode="decimal" placeholder="Qtd" />
        <input value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="Unidade" />
        <input value={form.estimatedPrice} onChange={(event) => setForm({ ...form, estimatedPrice: event.target.value })} inputMode="decimal" placeholder="Preço estimado" />
        <select value={form.recurrence} onChange={(event) => setForm({ ...form, recurrence: event.target.value })}>
          <option>Semanal</option>
          <option>Quinzenal</option>
          <option>Mensal</option>
          <option>Quando acabar</option>
        </select>
        <button className="primary-button" onClick={addItem} type="button"><Plus size={18} />Adicionar</button>
      </FormGrid>
      <div className="tile-grid">
        {filtered.map((item) => {
          const Icon = categoryIcon(item.category);
          return (
            <article className={item.checked ? "item-tile done" : "item-tile"} key={item.id}>
              <button
                className="check-button"
                onClick={() => save(items.map((entry) => entry.id === item.id ? { ...entry, checked: !entry.checked } : entry))}
                title="Marcar comprado"
                type="button"
              >
                {item.checked ? <CheckCircle2 size={20} /> : <Check size={20} />}
              </button>
              <Icon className="tile-icon" size={34} />
              <div>
                <h3>{item.name}</h3>
                <p>{item.category} · {item.quantity} {item.unit} · {item.recurrence}</p>
              </div>
              <strong>{currency(item.estimatedPrice)}</strong>
              <button className="ghost-icon" onClick={() => save(items.filter((entry) => entry.id !== item.id))} title="Excluir" type="button">
                <Trash2 size={17} />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LoveHouse({
  items,
  save,
}: {
  items: PurchaseItem[];
  save: (items: PurchaseItem[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState("Todas");
  const [category, setCategory] = useState("Todas");
  const [form, setForm] = useState({
    name: "",
    category: "Cozinha",
    phase: "Antes/semana da mudança" as PurchaseItem["phase"],
    quantity: "1",
    averagePrice: "",
    location: "Indefinido" as PurchaseLocation,
    notes: "",
  });

  const suggestion = useMemo(() => {
    const similar = items.filter((item) => item.category === form.category);
    if (!similar.length) return 0;
    return Math.round(similar.reduce((sum, item) => sum + item.averagePrice, 0) / similar.length);
  }, [form.category, items]);

  const filtered = items.filter((item) => {
    const matchesText = `${item.name} ${item.category} ${item.notes}`.toLowerCase().includes(query.toLowerCase());
    const matchesPhase = phase === "Todas" || item.phase === phase;
    const matchesCategory = category === "Todas" || item.category === category;
    return matchesText && matchesPhase && matchesCategory;
  });
  const filteredPendingItems = filtered.filter((item) => !item.purchased);
  const filteredPurchasedItems = filtered.filter((item) => item.purchased);
  const filteredPendingTotal = filteredPendingItems.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const filteredPurchasedTotal = filteredPurchasedItems.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const purchaseTotal = items.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const purchasedItems = items.filter((item) => item.purchased);
  const purchasedTotal = purchasedItems.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const pendingItems = items.filter((item) => !item.purchased);
  const pendingTotal = purchaseTotal - purchasedTotal;

  const addItem = () => {
    if (!form.name.trim()) return;
    save([
      {
        id: uid("casinha"),
        name: form.name.trim(),
        category: form.category,
        phase: form.phase,
        quantity: Math.max(1, numberValue(form.quantity)),
        averagePrice: numberValue(form.averagePrice) || suggestion,
        location: form.location,
        notes: form.notes,
        purchased: false,
      },
      ...items,
    ]);
    setForm({ name: "", category: form.category, phase: form.phase, quantity: "1", averagePrice: "", location: "Indefinido", notes: "" });
  };

  const patch = (id: string, patchItem: Partial<PurchaseItem>) => {
    save(items.map((item) => item.id === id ? { ...item, ...patchItem } : item));
  };

  const renderPurchaseCard = (item: PurchaseItem) => {
    const Icon = categoryIcon(item.category);
    const LocationIcon = locationIcons[item.location];

    return (
      <article className={item.purchased ? "purchase-card done" : "purchase-card"} key={item.id}>
        <div className="purchase-icon"><Icon size={24} /></div>
        <div className="purchase-main">
          <div className="purchase-heading">
            <input value={item.name} onChange={(event) => patch(item.id, { name: event.target.value })} />
            <span className={item.purchased ? "purchase-state bought" : "purchase-state pending"}>
              {item.purchased ? "Comprado" : "Pendente"}
            </span>
          </div>
          <div className="purchase-meta">
            <label className="purchase-field">
              <span>Cômodo</span>
              <select value={item.category} onChange={(event) => patch(item.id, { category: event.target.value })}>
                {categories.map((entry) => <option key={entry}>{entry}</option>)}
              </select>
            </label>
            <label className="purchase-field wide">
              <span>Fase</span>
              <select value={item.phase} onChange={(event) => patch(item.id, { phase: event.target.value as PurchaseItem["phase"] })}>
                <option>Antes/semana da mudança</option>
                <option>Até o primeiro mês</option>
              </select>
            </label>
            <label className="purchase-field small">
              <span>Qtd</span>
              <input value={item.quantity} onChange={(event) => patch(item.id, { quantity: numberValue(event.target.value) })} inputMode="decimal" />
            </label>
            <label className="purchase-field small">
              <span>Preço</span>
              <input value={item.averagePrice} onChange={(event) => patch(item.id, { averagePrice: numberValue(event.target.value) })} inputMode="decimal" />
            </label>
          </div>
          <label className="purchase-notes">
            <span>Observação</span>
            <textarea value={item.notes} onChange={(event) => patch(item.id, { notes: event.target.value })} />
          </label>
          <div className="purchase-options-title">
            <LocationIcon size={16} />
            <span>Onde comprar</span>
          </div>
          <div className="location-row">
            {locations.map((entry) => {
              const EntryIcon = locationIcons[entry];
              return (
                <button
                  className={item.location === entry ? "location-chip active" : "location-chip"}
                  key={entry}
                  onClick={() => patch(item.id, { location: entry })}
                  type="button"
                  title={entry}
                >
                  <EntryIcon size={15} />
                  {entry}
                </button>
              );
            })}
          </div>
        </div>
        <div className="purchase-actions">
          <div className="purchase-price">
            <span>Total</span>
            <strong>{currency(item.quantity * item.averagePrice)}</strong>
          </div>
          <button className={item.purchased ? "status-button bought" : "status-button pending"} onClick={() => patch(item.id, { purchased: !item.purchased })} type="button">
            {item.purchased ? <Minus size={16} /> : <CheckCircle2 size={16} />}
            {item.purchased ? "Voltar para pendente" : "Marcar comprado"}
          </button>
          {item.sourceUrl ? (
            <a className="source-button" href={item.sourceUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={16} />
              Ver preço
            </a>
          ) : null}
          <button className="delete-button" onClick={() => save(items.filter((entry) => entry.id !== item.id))} title="Excluir" type="button">
            <Trash2 size={17} />
            Excluir
          </button>
        </div>
      </article>
    );
  };

  return (
    <section className="page-stack">
      <PageTitle icon={Home} title="Casinha do Amor" subtitle="Lista da mudança com preço médio, fase, cômodo e local de compra." />
      <div className="stats-grid">
        <StatCard icon={ShoppingBag} label="Itens pendentes" value={String(pendingItems.length)} tone="blue" />
        <StatCard icon={CheckCircle2} label="Comprados" value={String(purchasedItems.length)} tone="mint" />
        <StatCard icon={ReceiptText} label="Falta investir" value={currency(pendingTotal)} tone="coral" />
        <StatCard icon={BadgeDollarSign} label="Total planejado" value={currency(purchaseTotal)} tone="yellow" />
      </div>
      <div className="toolbar multi">
        <label className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar produto" />
        </label>
        <select value={phase} onChange={(event) => setPhase(event.target.value)}>
          <option>Todas</option>
          <option>Antes/semana da mudança</option>
          <option>Até o primeiro mês</option>
        </select>
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option>Todas</option>
          {categories.map((entry) => <option key={entry}>{entry}</option>)}
        </select>
      </div>
      <FormGrid>
        <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Novo produto" />
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {categories.map((entry) => <option key={entry}>{entry}</option>)}
        </select>
        <select value={form.phase} onChange={(event) => setForm({ ...form, phase: event.target.value as PurchaseItem["phase"] })}>
          <option>Antes/semana da mudança</option>
          <option>Até o primeiro mês</option>
        </select>
        <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} inputMode="decimal" placeholder="Qtd" />
        <div className="suggested-input">
          <input value={form.averagePrice} onChange={(event) => setForm({ ...form, averagePrice: event.target.value })} inputMode="decimal" placeholder={`Preço médio · sug. ${currency(suggestion)}`} />
          <button onClick={() => setForm({ ...form, averagePrice: String(suggestion) })} type="button">usar</button>
        </div>
        <select value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value as PurchaseLocation })}>
          {locations.map((entry) => <option key={entry}>{entry}</option>)}
        </select>
        <input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Observação" />
        <button className="primary-button" onClick={addItem} type="button"><Plus size={18} />Adicionar</button>
      </FormGrid>
      <div className="purchase-sections">
        <section className="purchase-section pending">
          <header className="purchase-section-header">
            <div>
              <span>Falta comprar</span>
              <h3>{filteredPendingItems.length} itens pendentes</h3>
            </div>
            <strong>{currency(filteredPendingTotal)}</strong>
          </header>
          <div className="purchase-list">
            {filteredPendingItems.length ? (
              filteredPendingItems.map(renderPurchaseCard)
            ) : (
              <div className="empty-state">Nenhum item pendente com os filtros atuais.</div>
            )}
          </div>
        </section>

        <section className="purchase-section purchased">
          <header className="purchase-section-header">
            <div>
              <span>Já comprado</span>
              <h3>{filteredPurchasedItems.length} itens resolvidos</h3>
            </div>
            <strong>{currency(filteredPurchasedTotal)}</strong>
          </header>
          <div className="purchase-list">
            {filteredPurchasedItems.length ? (
              filteredPurchasedItems.map(renderPurchaseCard)
            ) : (
              <div className="empty-state">Quando marcar algo como comprado, ele aparece aqui.</div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

function Budget({
  entries,
  save,
}: {
  entries: BudgetEntry[];
  save: (entries: BudgetEntry[]) => void;
}) {
  const [form, setForm] = useState({
    label: "",
    owner: "Ambos" as Person,
    type: "Despesa" as BudgetEntry["type"],
    category: "Casa",
    amount: "",
    dueDay: "",
    fixed: true,
  });
  const [ownerFilter, setOwnerFilter] = useState<Person>("Ambos");
  const income = entries.filter((entry) => entry.type === "Receita").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = entries.filter((entry) => entry.type === "Despesa").reduce((sum, entry) => sum + entry.amount, 0);
  const ownerData = persons.map((person) => ({
    name: person,
    receitas: entries.filter((entry) => entry.owner === person && entry.type === "Receita").reduce((sum, entry) => sum + entry.amount, 0),
    despesas: entries.filter((entry) => entry.owner === person && entry.type === "Despesa").reduce((sum, entry) => sum + entry.amount, 0),
  }));
  const visibleEntries = entries.filter((entry) => entry.owner === ownerFilter);
  const visibleIncome = visibleEntries.filter((entry) => entry.type === "Receita").reduce((sum, entry) => sum + entry.amount, 0);
  const visibleExpenses = visibleEntries.filter((entry) => entry.type === "Despesa").reduce((sum, entry) => sum + entry.amount, 0);

  const patch = (id: string, patchEntry: Partial<BudgetEntry>) => {
    save(entries.map((entry) => entry.id === id ? { ...entry, ...patchEntry } : entry));
  };

  const selectOwnerFilter = (owner: Person) => {
    setOwnerFilter(owner);
    setForm((current) => ({ ...current, owner }));
  };

  const addEntry = () => {
    if (!form.label.trim()) return;
    save([
      {
        id: uid("orcamento"),
        label: form.label.trim(),
        owner: form.owner,
        type: form.type,
        category: form.category,
        amount: numberValue(form.amount),
        dueDay: form.dueDay ? numberValue(form.dueDay) : undefined,
        fixed: form.fixed,
      },
      ...entries,
    ]);
    setForm({ label: "", owner: "Ambos", type: "Despesa", category: "Casa", amount: "", dueDay: "", fixed: true });
  };

  return (
    <section className="page-stack">
      <PageTitle icon={WalletCards} title="Orçamento Casal" subtitle="Receitas, despesas individuais e gastos conjuntos da casa." />
      <div className="stats-grid compact">
        <StatCard icon={CircleDollarSign} label="Receitas" value={currency(income)} tone="mint" />
        <StatCard icon={ReceiptText} label="Despesas" value={currency(expenses)} tone="coral" />
        <StatCard icon={BadgeDollarSign} label="Saldo" value={currency(income - expenses)} tone="blue" />
      </div>
      <Panel title="Distribuição por pessoa" icon={BarChart3}>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={ownerData}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `R$ ${Number(value) / 1000}k`} />
              <Tooltip formatter={(value) => currency(Number(value))} />
              <Bar dataKey="receitas" fill="#a7e8c8" radius={[8, 8, 0, 0]} />
              <Bar dataKey="despesas" fill="#ff8a7a" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="budget-tabs" aria-label="Filtrar orçamento por responsável">
        {budgetOwners.map((owner) => {
          const ownerEntries = entries.filter((entry) => entry.owner === owner);
          const ownerTotal = ownerEntries.reduce((sum, entry) => sum + (entry.type === "Receita" ? entry.amount : -entry.amount), 0);
          return (
            <button
              className={ownerFilter === owner ? "budget-tab active" : "budget-tab"}
              key={owner}
              onClick={() => selectOwnerFilter(owner)}
              type="button"
            >
              <span>{owner}</span>
              <strong>{currency(ownerTotal)}</strong>
              <small>{ownerEntries.length} lançamentos</small>
            </button>
          );
        })}
      </div>
      <div className="stats-grid compact owner-budget-summary">
        <StatCard icon={CircleDollarSign} label={`Receitas ${ownerFilter}`} value={currency(visibleIncome)} tone="mint" />
        <StatCard icon={ReceiptText} label={`Despesas ${ownerFilter}`} value={currency(visibleExpenses)} tone="coral" />
        <StatCard icon={BadgeDollarSign} label={`Saldo ${ownerFilter}`} value={currency(visibleIncome - visibleExpenses)} tone="blue" />
      </div>
      <FormGrid>
        <input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} placeholder="Novo lançamento" />
        <select value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value as Person })}>
          {persons.map((person) => <option key={person}>{person}</option>)}
        </select>
        <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as BudgetEntry["type"] })}>
          <option>Receita</option>
          <option>Despesa</option>
        </select>
        <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Categoria" />
        <input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} inputMode="decimal" placeholder="Valor" />
        <input value={form.dueDay} onChange={(event) => setForm({ ...form, dueDay: event.target.value })} inputMode="numeric" placeholder="Dia venc." />
        <button className="primary-button" onClick={addEntry} type="button"><Plus size={18} />Adicionar</button>
      </FormGrid>
      <div className="ledger">
        {visibleEntries.length ? visibleEntries.map((entry) => {
          const Icon = categoryIcon(entry.category);
          return (
            <article className="ledger-row" key={entry.id}>
              <div className="ledger-icon"><Icon size={22} /></div>
              <input value={entry.label} onChange={(event) => patch(entry.id, { label: event.target.value })} />
              <select value={entry.owner} onChange={(event) => patch(entry.id, { owner: event.target.value as Person })}>
                {persons.map((person) => <option key={person}>{person}</option>)}
              </select>
              <select value={entry.type} onChange={(event) => patch(entry.id, { type: event.target.value as BudgetEntry["type"] })}>
                <option>Receita</option>
                <option>Despesa</option>
              </select>
              <input value={entry.category} onChange={(event) => patch(entry.id, { category: event.target.value })} />
              <input value={entry.amount} onChange={(event) => patch(entry.id, { amount: numberValue(event.target.value) })} inputMode="decimal" />
              <span className={entry.type === "Receita" ? "money positive" : "money negative"}>{entry.type === "Receita" ? "+" : "-"} {currency(entry.amount)}</span>
              <button className="ghost-icon" onClick={() => save(entries.filter((item) => item.id !== entry.id))} title="Excluir" type="button"><Trash2 size={17} /></button>
            </article>
          );
        }) : (
          <div className="empty-state">Nenhum lançamento em {ownerFilter} ainda.</div>
        )}
      </div>
    </section>
  );
}

function Tasks({
  tasks,
  save,
}: {
  tasks: TaskItem[];
  save: (tasks: TaskItem[]) => void;
}) {
  const [filter, setFilter] = useState<Person | "Todos">("Todos");
  const [form, setForm] = useState({
    title: "",
    assignee: "Ambos" as Person,
    category: "Mudança",
    priority: "Média" as Priority,
    dueDate: "",
  });

  const filtered = tasks.filter((task) => filter === "Todos" || task.assignee === filter);
  const openTasks = tasks.filter((task) => !task.done);
  const doneTasks = tasks.filter((task) => task.done);
  const highPriority = openTasks.filter((task) => task.priority === "Alta");
  const patch = (id: string, patchTask: Partial<TaskItem>) => {
    save(tasks.map((task) => task.id === id ? { ...task, ...patchTask } : task));
  };
  const addTask = () => {
    if (!form.title.trim()) return;
    save([{ id: uid("tarefa"), ...form, done: false }, ...tasks]);
    setForm({ title: "", assignee: "Ambos", category: "Mudança", priority: "Média", dueDate: "" });
  };

  return (
    <section className="page-stack">
      <PageTitle icon={ListChecks} title="Tarefas" subtitle="O que precisa acontecer antes e depois da mudança." />
      <div className="stats-grid compact">
        <StatCard icon={ListChecks} label="Abertas" value={String(openTasks.length)} tone="blue" />
        <StatCard icon={AlertTriangle} label="Prioridade alta" value={String(highPriority.length)} tone="coral" />
        <StatCard icon={CheckCircle2} label="Concluídas" value={String(doneTasks.length)} tone="mint" />
      </div>
      <div className="segmented">
        {["Todos", ...persons].map((person) => (
          <button className={filter === person ? "active" : ""} key={person} onClick={() => setFilter(person as Person | "Todos")} type="button">
            {person}
          </button>
        ))}
      </div>
      <FormGrid>
        <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Nova tarefa" />
        <select value={form.assignee} onChange={(event) => setForm({ ...form, assignee: event.target.value as Person })}>
          {persons.map((person) => <option key={person}>{person}</option>)}
        </select>
        <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Categoria" />
        <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}>
          {priorities.map((priority) => <option key={priority}>{priority}</option>)}
        </select>
        <input value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} type="date" />
        <button className="primary-button" onClick={addTask} type="button"><Plus size={18} />Adicionar</button>
      </FormGrid>
      <div className="task-board">
        {filtered.map((task) => {
          const Icon = categoryIcon(task.category);
          return (
            <article className={task.done ? "task-card done" : "task-card"} key={task.id}>
              <button className="task-check" onClick={() => patch(task.id, { done: !task.done })} type="button">
                {task.done ? <CheckCircle2 size={22} /> : <Check size={22} />}
              </button>
              <Icon size={24} />
              <div>
                <input value={task.title} onChange={(event) => patch(task.id, { title: event.target.value })} />
                <div className="task-meta">
                  <select value={task.assignee} onChange={(event) => patch(task.id, { assignee: event.target.value as Person })}>
                    {persons.map((person) => <option key={person}>{person}</option>)}
                  </select>
                  <select value={task.priority} onChange={(event) => patch(task.id, { priority: event.target.value as Priority })}>
                    {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                  </select>
                  <input value={task.dueDate} onChange={(event) => patch(task.id, { dueDate: event.target.value })} type="date" />
                </div>
              </div>
              <span className={`priority ${task.priority === "Média" ? "media" : task.priority.toLowerCase()}`}>{task.priority}</span>
              <button className="ghost-icon" onClick={() => save(tasks.filter((item) => item.id !== task.id))} title="Excluir" type="button"><Trash2 size={17} /></button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: typeof Home; label: string; value: string; tone: string }) {
  return (
    <article className={`stat-card ${tone}`}>
      <Icon size={23} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function PageTitle({ icon: Icon, title, subtitle }: { icon: typeof Home; title: string; subtitle: string }) {
  return (
    <div className="page-title">
      <div className="page-icon"><Icon size={24} /></div>
      <div>
        <p className="eyebrow">Controle da casa</p>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: typeof Home; children: ReactNode }) {
  return (
    <section className="panel">
      <header>
        <Icon size={19} />
        <h3>{title}</h3>
      </header>
      {children}
    </section>
  );
}

function ActionList({
  title,
  icon: Icon,
  items,
  button,
  onClick,
}: {
  title: string;
  icon: typeof Home;
  items: string[];
  button: string;
  onClick: () => void;
}) {
  return (
    <Panel title={title} icon={Icon}>
      <ul className="action-list">
        {items.map((item) => (
          <li key={item}>
            <ChevronRight size={16} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <button className="secondary-button" onClick={onClick} type="button">{button}</button>
    </Panel>
  );
}

function FormGrid({ children }: { children: ReactNode }) {
  return <div className="form-grid">{children}</div>;
}

export default App;
