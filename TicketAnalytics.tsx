import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type TicketAnalyticsData = {
  total: number;
  resolved: number;
  resolutionRate: number;
  unassigned: number;
  byStatus: { status: "new" | "in_progress" | "waiting" | "resolved"; count: number }[];
  byPriority: { priority: "low" | "medium" | "high" | "critical"; count: number }[];
  byCategory: { category: string; count: number }[];
};

const statusChartLabels = { new: "Novos", in_progress: "Em andamento", waiting: "Aguardando", resolved: "Resolvidos" } as const;
const priorityChartLabels = { low: "Baixa", medium: "Média", high: "Alta", critical: "Crítica" } as const;
const chartColors = ["#123B4A", "#E6A23C", "#7BA7A9", "#C65D4B", "#6D7D82", "#8B6F9E"];

function AnalyticsCard({ title, description, empty, loading, children }: { title: string; description: string; empty: boolean; loading: boolean; children: React.ReactNode }) {
  return <Card className="border-slate-200/80 shadow-[0_8px_30px_rgba(18,59,74,0.04)]"><CardHeader className="pb-2"><CardTitle className="text-lg text-[#123B4A]">{title}</CardTitle><p className="text-sm text-slate-500">{description}</p></CardHeader><CardContent>{loading ? <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500">Calculando atendimento…</div> : empty ? <div className="flex h-64 items-center justify-center text-center text-sm text-slate-400">Os dados aparecerão aqui quando houver chamados.</div> : <div className="h-64">{children}</div>}</CardContent></Card>;
}

export default function TicketAnalytics({ data, loading }: { data: TicketAnalyticsData | undefined; loading: boolean }) {
  const hasData = (data?.total ?? 0) > 0;
  const statusChartData = data?.byStatus.map(item => ({ label: statusChartLabels[item.status], count: item.count })) ?? [];
  const priorityChartData = data?.byPriority.map(item => ({ label: priorityChartLabels[item.priority], count: item.count })) ?? [];
  const categoryChartData = data?.byCategory.map(item => ({ label: item.category, count: item.count })) ?? [];

  return <div className="mb-7 grid gap-6 xl:grid-cols-3">
    <AnalyticsCard title="Por status" description="Distribuição atual da fila." loading={loading} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%"><BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" name="Chamados" fill="#123B4A" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>
    </AnalyticsCard>
    <AnalyticsCard title="Por prioridade" description="Onde está concentrado o risco." loading={loading} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={priorityChartData} dataKey="count" nameKey="label" cx="50%" cy="50%" innerRadius={58} outerRadius={88} paddingAngle={3} label={({ label, percent }) => `${label} ${Math.round((percent ?? 0) * 100)}%`}>{priorityChartData.map((entry, index) => <Cell key={entry.label} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
    </AnalyticsCard>
    <AnalyticsCard title="Por categoria" description="Volume por frente de atendimento." loading={loading} empty={!hasData || categoryChartData.length === 0}>
      <ResponsiveContainer width="100%" height="100%"><BarChart data={categoryChartData} layout="vertical" margin={{ top: 8, right: 12, left: 12, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" /><XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} /><YAxis dataKey="label" type="category" width={74} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" name="Chamados" fill="#E6A23C" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer>
    </AnalyticsCard>
  </div>;
}
