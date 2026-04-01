import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar, ResponsiveContainer, AreaChart, Area, Tooltip } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/50 bg-background/95 backdrop-blur-md px-3 py-2.5 text-[11px] shadow-2xl">
      <p className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground/80 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <span className="h-2 w-2 rounded-full shrink-0" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <span className="font-bold tabular-nums text-foreground">{entry.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};
import { Eye, Users, Bot, Monitor, Globe, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Calendar, Filter, RefreshCcw, AlertCircle, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface AnalyticsData {
  totalViews: number;
  uniqueVisitors: number;
  botCount: number;
  humanCount: number;
  todayViews: number;
  trafficByDay: { date: string; total: number; humans: number; bots: number }[];
  deviceBreakdown: { name: string; value: number }[];
  topPages: { page: string; views: number }[];
  browserBreakdown: { name: string; value: number }[];
  osBreakdown: { name: string; value: number }[];
  topReferrers: { source: string; views: number }[];
}

const COLORS = [
  "hsl(var(--primary))", 
  "hsl(var(--chart-2, 160 60% 45%))", 
  "hsl(var(--chart-3, 30 80% 55%))", 
  "hsl(var(--chart-4, 280 65% 60%))", 
  "hsl(var(--chart-5, 340 75% 55%))"
];

const MetricCardSkeleton = () => (
  <Card className="border-border/50 overflow-hidden">
    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-8 rounded-full" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-8 w-16 mb-2" />
      <Skeleton className="h-3 w-32" />
    </CardContent>
  </Card>
);

const DashboardMetrics = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("7d");
  const [excludeBots, setExcludeBots] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke("analytics-data", {
        body: { period, exclude_bots: excludeBots },
      });
      if (error) throw error;
      setData(result);
    } catch (e) {
      console.error("Failed to fetch analytics:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period, excludeBots]);




  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
        <Card className="border-border/50">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[300px] w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-card/50 rounded-xl border border-dashed border-border">
        <AlertCircle className="w-10 h-10 text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-semibold">Sem dados disponíveis</h3>
        <p className="text-muted-foreground text-sm">Não foi possível carregar as métricas no momento.</p>
        <button onClick={fetchData} className="mt-4 text-primary hover:underline flex items-center gap-2">
          <RefreshCcw className="w-4 h-4" /> Tentar novamente
        </button>
      </div>
    );
  }

  const summaryCards = [
    {
      title: "Total de Visitas",
      value: data.totalViews.toLocaleString(),
      subValue: `Hoje: ${data.todayViews}`,
      icon: Eye,
      color: "blue",
      trend: "+12%",
      isPositive: true,
    },
    {
      title: "Visitantes Únicos",
      value: data.uniqueVisitors.toLocaleString(),
      subValue: "Último período",
      icon: Users,
      color: "purple",
      trend: "+5.4%",
      isPositive: true,
    },
    {
      title: "Taxa de Humanos",
      value: `${((data.humanCount / (data.totalViews || 1)) * 100).toFixed(1)}%`,
      subValue: `${data.humanCount.toLocaleString()} visitantes`,
      icon: TrendingUp,
      color: "green",
      trend: "+2.1%",
      isPositive: true,
    },
    {
      title: "Bots Detectados",
      value: data.botCount.toLocaleString(),
      subValue: `${((data.botCount / (data.totalViews || 1)) * 100).toFixed(1)}% do total`,
      icon: Bot,
      color: "orange",
      trend: "-4.2%",
      isPositive: false,
    },
  ];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    purple: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    green: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    orange: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  };

  return (
    <div className="space-y-8">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Visão Geral</h2>
          <p className="text-muted-foreground">Acompanhe o desempenho e tráfego em tempo real.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-card border border-border/50 rounded-lg p-1">
            <div className="flex items-center gap-2 px-3 py-1.5 border-r border-border/50">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Período</span>
            </div>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px] border-0 focus:ring-0 shadow-none h-8 text-xs font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1d">Hoje</SelectItem>
                <SelectItem value="7d">Últimos 7 dias</SelectItem>
                <SelectItem value="30d">Últimos 30 dias</SelectItem>
                <SelectItem value="90d">Últimos 90 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3 bg-card border border-border/50 rounded-lg px-4 py-2">
            <Switch id="exclude-bots" checked={excludeBots} onCheckedChange={setExcludeBots} className="scale-75" />
            <label htmlFor="exclude-bots" className="text-xs font-medium text-muted-foreground cursor-pointer select-none whitespace-nowrap">
              Excluir bots
            </label>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {summaryCards.map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="border-border/40 hover:border-primary/20 transition-all duration-300 group overflow-hidden relative">
              <div className={cn("absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full opacity-[0.03] group-hover:opacity-[0.05] transition-opacity", colorMap[card.color].split(' ')[0])} />
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{card.title}</CardTitle>
                <div className={cn("p-2.5 rounded-xl border transition-colors", colorMap[card.color])}>
                  <card.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <div className="text-2xl font-black tracking-tight">{card.value}</div>
                  <div className={cn(
                    "flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                    card.isPositive ? "text-emerald-600 bg-emerald-500/10" : "text-rose-600 bg-rose-500/10"
                  )}>
                    {card.isPositive ? <ArrowUpRight className="w-2.5 h-2.5 mr-0.5" /> : <ArrowDownRight className="w-2.5 h-2.5 mr-0.5" />}
                    {card.trend}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1 font-medium">{card.subValue}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Main Chart */}
      <Card className="border-border/40 shadow-sm overflow-hidden">
        <CardHeader className="border-b border-border/40 bg-muted/20 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold tracking-tight">Tráfego ao Longo do Tempo</CardTitle>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Visualizações vs Visitantes</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Humanos</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-destructive border border-dashed border-destructive" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Bots</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {data.trafficByDay.length > 0 ? (
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trafficByDay}>
                  <defs>
                    <linearGradient id="colorHumans" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: 'hsl(var(--muted-foreground))' }} 
                    tickFormatter={(v) => {
                      const d = new Date(v);
                      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
                    }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Tooltip 
                    cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                    content={<CustomTooltip />}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="humans" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorHumans)" 
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="bots" 
                    stroke="hsl(var(--destructive))" 
                    strokeWidth={2} 
                    fill="transparent"
                    strokeDasharray="5 5"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[350px] flex flex-col items-center justify-center text-muted-foreground italic text-sm">
              <Calendar className="w-8 h-8 mb-2 opacity-20" />
              Sem dados no período selecionado
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Breakdown */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader className="border-b border-border/40 pb-4">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <div className="p-1 bg-blue-500/10 rounded-md">
                <Monitor className="h-3.5 w-3.5 text-blue-600" />
              </div>
              Dispositivos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {data.deviceBreakdown.length > 0 ? (
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="h-[200px] w-full md:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={data.deviceBreakdown} 
                        innerRadius={60}
                        outerRadius={80} 
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {data.deviceBreakdown.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full md:w-1/2 space-y-3">
                  {data.deviceBreakdown.map((item, i) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="font-medium text-muted-foreground">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold">{item.value}</span>
                        <span className="text-[10px] text-muted-foreground font-bold px-1.5 py-0.5 bg-muted rounded">
                          {((item.value / data.totalViews) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-10 italic">Sem dados</p>
            )}
          </CardContent>
        </Card>

        {/* Top Pages */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader className="border-b border-border/40 pb-4">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <div className="p-1 bg-purple-500/10 rounded-md">
                <Globe className="h-3.5 w-3.5 text-purple-600" />
              </div>
              Páginas Mais Visitadas
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {data.topPages.length > 0 ? (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topPages} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" hide />
                    <YAxis 
                      type="category" 
                      dataKey="page" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fontWeight: 600 }}
                      width={100}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="views" 
                      fill="hsl(var(--primary))" 
                      radius={[0, 4, 4, 0]} 
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-10 italic">Sem dados</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Browsers */}
        <Card className="border-border/40 shadow-sm lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold">Navegadores</CardTitle>
          </CardHeader>
          <CardContent>
            {data.browserBreakdown.length > 0 ? (
              <div className="space-y-4">
                {data.browserBreakdown.slice(0, 5).map((browser, i) => (
                  <div key={browser.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{browser.name}</span>
                      <span className="text-muted-foreground font-bold">{browser.value}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(browser.value / data.totalViews) * 100}%` }}
                        className="h-full bg-primary/60 rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-6 italic">Sem dados</p>
            )}
          </CardContent>
        </Card>

        {/* Referrers */}
        <Card className="border-border/40 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold">Fontes de Tráfego (Referrers)</CardTitle>
          </CardHeader>
          <CardContent>
            {data.topReferrers.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/40">
                    <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-10">Fonte</TableHead>
                    <TableHead className="text-right text-[10px] uppercase font-black text-muted-foreground tracking-widest h-10">Visitas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topReferrers.slice(0, 5).map((r, i) => (
                    <TableRow key={i} className="border-border/40 hover:bg-muted/30 transition-colors">
                      <TableCell className="py-3">
                        <span className="text-xs font-semibold">{r.source || 'Tráfego Direto'}</span>
                      </TableCell>
                      <TableCell className="text-right py-3">
                        <Badge variant="secondary" className="font-bold text-[10px] px-2 py-0 bg-muted/50 border-border/50">
                          {r.views}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-muted-foreground/40 italic text-xs">
                <Search className="w-6 h-6 mb-2 opacity-20" />
                Nenhum referrer registrado
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardMetrics;