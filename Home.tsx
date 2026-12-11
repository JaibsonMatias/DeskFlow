import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Inbox,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { FormEvent, lazy, Suspense, useState } from "react";
import { toast } from "sonner";

const TicketAnalytics = lazy(() => import("@/components/TicketAnalytics"));

const statusLabels = {
  new: "Novo",
  in_progress: "Em andamento",
  waiting: "Aguardando retorno",
  resolved: "Resolvido",
} as const;

const priorityLabels = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
} as const;

const priorityClass = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-amber-50 text-amber-700",
  critical: "bg-red-50 text-red-700",
} as const;


function toDateTimeLocal(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function isOverdue(date: Date | string, status: string) {
  return status !== "resolved" && new Date(date).getTime() < Date.now();
}

function Metric({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number | undefined;
  note: string;
  icon: typeof Inbox;
  tone: string;
}) {
  return (
    <Card className="border-slate-200/80 shadow-[0_8px_30px_rgba(18,59,74,0.04)]">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[#123B4A]">{value ?? "—"}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </div>
        <span className={`rounded-xl p-2.5 ${tone}`}>
          <Icon className="h-5 w-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function NewTicket({ onClose }: { onClose: () => void }) {
  const utils = trpc.useUtils();
  const assignees = trpc.ticket.assignees.useQuery();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Operação");
  const [priority, setPriority] = useState<keyof typeof priorityLabels>("medium");
  const [dueAt, setDueAt] = useState(() =>
    toDateTimeLocal(new Date(Date.now() + 24 * 60 * 60 * 1000)),
  );
  const [assigneeId, setAssigneeId] = useState("");
  const create = trpc.ticket.create.useMutation({
    onSuccess: () => {
      toast.success("Chamado criado na fila");
      utils.ticket.list.invalidate();
      utils.ticket.summary.invalidate();
      utils.ticket.analytics.invalidate();
      onClose();
    },
    onError: error => toast.error(error.message),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({
      title,
      description,
      category,
      priority,
      assigneeId: assigneeId ? Number(assigneeId) : null,
      dueAt: new Date(dueAt),
    });
  }

  return (
    <Card className="border-[#123B4A]/20 bg-white shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
        <div>
          <CardTitle className="text-lg text-[#123B4A]">Abrir chamado</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Registre o contexto para a próxima pessoa da fila.</p>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Fechar formulário">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 pt-1">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Título
            <Input required minLength={3} value={title} onChange={event => setTitle(event.target.value)} placeholder="Ex.: Pedido não aparece no estoque" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Descrição
            <Textarea required minLength={5} value={description} onChange={event => setDescription(event.target.value)} placeholder="O que aconteceu? Qual o impacto?" rows={4} />
          </label>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Categoria
              <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={category} onChange={event => setCategory(event.target.value)}>
                <option>Operação</option>
                <option>Financeiro</option>
                <option>Cliente</option>
                <option>Produto</option>
                <option>Acesso</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Prioridade
              <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={priority} onChange={event => setPriority(event.target.value as keyof typeof priorityLabels)}>
                {Object.entries(priorityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Responsável
              <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={assigneeId} onChange={event => setAssigneeId(event.target.value)} disabled={assignees.isLoading}>
                <option value="">Sem responsável</option>
                {assignees.data?.map(person => <option key={person.id} value={person.id}>{person.name || person.email || `Pessoa ${person.id}`}</option>)}
              </select>
              {assignees.isError && <span className="text-xs font-normal text-amber-700">Não foi possível carregar a equipe.</span>}
            </label>
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              SLA até
              <Input required type="datetime-local" min={toDateTimeLocal(new Date())} value={dueAt} onChange={event => setDueAt(event.target.value)} />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? "Salvando…" : "Criar chamado"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const [newTicket, setNewTicket] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [order, setOrder] = useState<"due" | "recent">("due");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activityPage, setActivityPage] = useState(1);
  const assignees = trpc.ticket.assignees.useQuery();
  const summary = trpc.ticket.summary.useQuery();
  const analytics = trpc.ticket.analytics.useQuery();
  const tickets = trpc.ticket.list.useQuery({
    search: search || undefined,
    status: (status || undefined) as "new" | "in_progress" | "waiting" | "resolved" | undefined,
    priority: (priority || undefined) as "low" | "medium" | "high" | "critical" | undefined,
    assigneeId: assigneeId ? Number(assigneeId) : undefined,
    order,
    page,
    pageSize: 25,
  });
  const detail = trpc.ticket.byId.useQuery({ id: selectedId!, page: activityPage, pageSize: 10 }, { enabled: selectedId !== null });
  const update = trpc.ticket.update.useMutation({
    onSuccess: () => {
      toast.success("Chamado atualizado");
      tickets.refetch();
      summary.refetch();
      analytics.refetch();
      if (selectedId) detail.refetch();
    },
    onError: error => toast.error(error.message),
  });
  const selected = detail.data?.ticket;
  const activityTotalPages = detail.data?.activityTotalPages ?? 0;

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#f7f8f6] text-slate-800">
        <header className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-5 lg:px-10">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#123B4A] text-white"><span className="h-3 w-3 rounded-sm border-2 border-[#E6A23C]" /></span>
                <span className="text-lg font-semibold tracking-tight text-[#123B4A]">DeskFlow</span>
              </div>
              <p className="mt-3 text-sm text-slate-500">Centro de operações <span className="mx-1 text-slate-300">/</span> Fila de atendimento</p>
            </div>
            <Button onClick={() => setNewTicket(value => !value)}><Plus className="h-4 w-4" /> Novo chamado</Button>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 lg:px-10">
          <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-sm font-medium text-[#E6A23C]">Visão de hoje</p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#123B4A]">A fila que precisa de atenção.</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Acompanhe prazos, organize responsáveis e mantenha cada atendimento com contexto suficiente para o próximo passo.</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Dados atualizados agora</div>
          </div>
          {newTicket && <div className="mb-6"><NewTicket onClose={() => setNewTicket(false)} /></div>}
          {summary.isError && <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert"><span>Não foi possível atualizar os indicadores.</span><button className="font-medium underline" onClick={() => summary.refetch()}>Tentar novamente</button></div>}
          {analytics.isError && <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert"><span>Os gráficos de atendimento não puderam ser carregados.</span><button className="font-medium underline" onClick={() => analytics.refetch()}>Tentar novamente</button></div>}
          <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Chamados abertos" value={summary.data?.open} note="novos ou aguardando retorno" icon={Inbox} tone="bg-blue-50 text-blue-700" />
            <Metric label="Em andamento" value={summary.data?.inProgress} note="com alguém trabalhando" icon={ArrowUpRight} tone="bg-[#e8f1f2] text-[#123B4A]" />
            <Metric label="Vencem em 24h" value={summary.data?.dueSoon} note="priorize antes do fim do dia" icon={Clock3} tone="bg-amber-50 text-amber-700" />
            <Metric label="Fora do SLA" value={summary.data?.overdue} note="precisam de decisão agora" icon={AlertCircle} tone="bg-red-50 text-red-700" />
          </div>
          <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Chamados no período" value={analytics.data?.total} note="total registrado na operação" icon={Inbox} tone="bg-slate-100 text-slate-700" />
            <Metric label="Resolvidos" value={analytics.data?.resolved} note="com status concluído" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
            <Metric label="Taxa de resolução" value={analytics.data ? analytics.data.resolutionRate : undefined} note="percentual do total registrado" icon={ArrowUpRight} tone="bg-[#e8f1f2] text-[#123B4A]" />
            <Metric label="Sem responsável" value={analytics.data?.unassigned} note="precisam de encaminhamento" icon={UserRound} tone="bg-amber-50 text-amber-700" />
          </div>
          <Suspense fallback={<div className="mb-7 flex h-64 items-center justify-center text-sm text-slate-500">Carregando gráficos de atendimento…</div>}><TicketAnalytics data={analytics.data} loading={analytics.isLoading} /></Suspense>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="border-slate-200/80 shadow-[0_8px_30px_rgba(18,59,74,0.04)]">
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div><CardTitle className="text-lg text-[#123B4A]">Fila de chamados</CardTitle><p className="mt-1 text-sm text-slate-500">Ordenada pelo critério selecionado.</p></div>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input className="w-56 pl-9" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar na fila" aria-label="Buscar na fila" /></div>
                    <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }} aria-label="Filtrar por status"><option value="">Todos os status</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
                    <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={priority} onChange={event => { setPriority(event.target.value); setPage(1); }} aria-label="Filtrar por prioridade"><option value="">Todas as prioridades</option>{Object.entries(priorityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
                    <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={assigneeId} onChange={event => { setAssigneeId(event.target.value); setPage(1); }} aria-label="Filtrar por responsável"><option value="">Todos os responsáveis</option>{assignees.data?.map(person => <option key={person.id} value={person.id}>{person.name || person.email || `Pessoa ${person.id}`}</option>)}</select>
                    <select className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm" value={order} onChange={event => { setOrder(event.target.value as "due" | "recent"); setPage(1); }} aria-label="Ordenar chamados"><option value="due">Prazo mais próximo</option><option value="recent">Mais recentes</option></select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {tickets.isLoading && <div className="flex items-center gap-3 p-8 text-sm text-slate-500"><RefreshCw className="h-4 w-4 animate-spin" /> Carregando a fila…</div>}
                {tickets.isError && <div className="p-8 text-sm text-red-700" role="alert">Não foi possível carregar os chamados. <button className="underline" onClick={() => tickets.refetch()}>Tentar novamente</button></div>}
                {!tickets.isLoading && !tickets.isError && tickets.data?.items.length ? <div className="divide-y divide-slate-100">{tickets.data.items.map(ticket => <button key={ticket.id} onClick={() => { setSelectedId(ticket.id); setActivityPage(1); }} className={`grid w-full gap-3 px-5 py-4 text-left transition hover:bg-slate-50 md:grid-cols-[minmax(0,1fr)_150px_120px] ${selectedId === ticket.id ? "bg-[#f0f5f5]" : ""}`}><div className="min-w-0"><div className="mb-1 flex items-center gap-2"><span className="truncate font-medium text-[#123B4A]">{ticket.title}</span>{isOverdue(ticket.dueAt, ticket.status) && <span className="text-[11px] font-semibold uppercase tracking-wide text-red-600">fora do SLA</span>}</div><p className="truncate text-sm text-slate-500">#{ticket.id} · {ticket.category}</p></div><div><Badge className={priorityClass[ticket.priority]}>{priorityLabels[ticket.priority]}</Badge><p className="mt-1 text-xs text-slate-500">{statusLabels[ticket.status]}</p></div><div className="text-right text-xs text-slate-500"><p className="font-medium text-slate-700">{formatDate(ticket.dueAt)}</p><p className="mt-1">prazo</p></div></button>)}</div> : null}
                {!tickets.isLoading && !tickets.isError && !tickets.data?.items.length && <div className="flex flex-col items-center justify-center px-6 py-16 text-center"><CheckCircle2 className="mb-3 h-8 w-8 text-emerald-600" /><h3 className="font-medium text-[#123B4A]">A fila está limpa</h3><p className="mt-1 max-w-sm text-sm text-slate-500">Nenhum chamado corresponde aos filtros. Quando algo chegar, ele aparecerá aqui.</p></div>}
                {!tickets.isLoading && !tickets.isError && tickets.data && tickets.data.total > 0 && <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Mostrando {(page - 1) * tickets.data.pageSize + 1}–{Math.min(page * tickets.data.pageSize, tickets.data.total)} de {tickets.data.total} chamados</p><div className="flex items-center gap-2"><Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}>Anterior</Button><span className="min-w-20 text-center text-xs text-slate-500">Página {tickets.data.page} de {tickets.data.totalPages}</span><Button type="button" variant="outline" disabled={page >= tickets.data.totalPages} onClick={() => setPage(value => Math.min(tickets.data.totalPages, value + 1))}>Próxima</Button></div></div>}
              </CardContent>
            </Card>
            <Card className="h-fit border-slate-200/80 shadow-[0_8px_30px_rgba(18,59,74,0.04)]">
              <CardHeader><CardTitle className="text-lg text-[#123B4A]">Detalhe do chamado</CardTitle><p className="mt-1 text-sm text-slate-500">Selecione um item da fila para acompanhar o contexto.</p></CardHeader>
              <CardContent>
                {selectedId !== null && detail.isLoading && <div className="flex items-center gap-3 py-12 text-sm text-slate-500"><RefreshCw className="h-4 w-4 animate-spin" /> Carregando o histórico…</div>}
                {selectedId !== null && detail.isError && <div className="py-12 text-sm text-red-700" role="alert">Não foi possível carregar o detalhe. <button className="underline" onClick={() => detail.refetch()}>Tentar novamente</button></div>}
                {selected && !detail.isLoading && !detail.isError && detail.data && <div className="space-y-5"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">#{selected.id} · {selected.category}</p><h2 className="mt-2 text-xl font-semibold leading-tight text-[#123B4A]">{selected.title}</h2><p className="mt-3 text-sm leading-6 text-slate-600">{selected.description}</p></div><div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status<select className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal text-slate-700" value={selected.status} disabled={update.isPending} onChange={event => update.mutate({ id: selected.id, status: event.target.value as "new" | "in_progress" | "waiting" | "resolved" })}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prioridade<select className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal text-slate-700" value={selected.priority} disabled={update.isPending} onChange={event => update.mutate({ id: selected.id, priority: event.target.value as "low" | "medium" | "high" | "critical" })}>{Object.entries(priorityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Responsável<select className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal text-slate-700" value={selected.assigneeId?.toString() ?? ""} disabled={update.isPending || assignees.isLoading} onChange={event => update.mutate({ id: selected.id, assigneeId: event.target.value ? Number(event.target.value) : null })}><option value="">Sem responsável</option>{assignees.data?.map(person => <option key={person.id} value={person.id}>{person.name || person.email || `Pessoa ${person.id}`}</option>)}</select></label><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">SLA</p><p className={`mt-3 text-sm font-medium ${isOverdue(selected.dueAt, selected.status) ? "text-red-600" : "text-slate-700"}`}>{formatDate(selected.dueAt)}</p></div></div><div><div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Histórico</p><span className="text-xs text-slate-400">{detail.data.activityTotal} registros</span></div><div className="space-y-3 border-l border-slate-200 pl-4">{detail.data.activities.map(activity => <div key={activity.id} className="relative"><span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#E6A23C]" /><p className="text-sm text-slate-700">{activity.message}</p><p className="mt-0.5 text-xs text-slate-400">{formatDate(activity.createdAt)}</p></div>)}{detail.data.activities.length === 0 && <p className="text-sm text-slate-500">Nenhuma atividade registrada.</p>}</div>{detail.data.activityTotalPages > 1 && <div className="mt-4 flex items-center justify-between gap-2"><Button type="button" variant="outline" disabled={activityPage <= 1} onClick={() => setActivityPage(value => Math.max(1, value - 1))}>Anterior</Button><span className="text-xs text-slate-500">Página {detail.data.activityPage} de {detail.data.activityTotalPages}</span><Button type="button" variant="outline" disabled={activityPage >= detail.data.activityTotalPages} onClick={() => setActivityPage(value => Math.min(activityTotalPages, value + 1))}>Próxima</Button></div>}</div></div>}
                {selectedId !== null && detail.data && !detail.data.ticket && <p className="py-12 text-center text-sm text-slate-500">Chamado não encontrado ou indisponível.</p>}
                {selectedId === null && <div className="flex flex-col items-center py-12 text-center text-slate-400"><UserRound className="mb-3 h-7 w-7" /><p className="text-sm">Escolha um chamado para ver o histórico.</p></div>}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </DashboardLayout>
  );
}
