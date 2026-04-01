import { memo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { MonthlyEarning } from "@/hooks/useAffiliateStats";

interface Props {
  data: MonthlyEarning[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/50 bg-background/95 backdrop-blur-md px-3 py-2.5 text-[11px] shadow-2xl">
      <p className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground/80 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-medium">Comissões</span>
          <span className="font-bold tabular-nums text-foreground">R$ {Number(entry.value).toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
};

const AffiliateEarningsChart = memo(({ data }: Props) => {
  const hasData = data.some((d) => d.commissions > 0);

  if (!hasData) return null;

  return (
    <section className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-border bg-secondary/50">
        <h2 className="text-sm font-semibold text-foreground">📊 Comissões por Mês</h2>
      </div>
      <div className="p-4">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
            <YAxis tick={{ fontSize: 12 }} className="fill-muted-foreground" />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="commissions" name="Comissões (R$)" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
});

AffiliateEarningsChart.displayName = "AffiliateEarningsChart";
export default AffiliateEarningsChart;
