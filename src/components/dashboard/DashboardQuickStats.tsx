import { Key, CreditCard, Send } from "lucide-react";
import { memo } from "react";
import { UserKey } from "./types";

interface Props {
  keys: UserKey[];
}

const DashboardQuickStats = memo(({ keys }: Props) => {
  const activeTokens = keys.length;
  const remainingCredits = keys.reduce((acc, key) => {
    if (key.type === "pro") return acc; // Unlimited
    if (key.credit_limit) {
      return acc + Math.max(0, key.credit_limit - key.command_count);
    }
    return acc;
  }, 0);
  const totalCommands = keys.reduce((acc, key) => acc + (key.command_count || 0), 0);

  const stats = [
    {
      label: "Tokens Ativos",
      value: activeTokens,
      icon: Key,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      label: "Créditos Restantes",
      value: remainingCredits > 9999 ? "∞" : remainingCredits,
      icon: CreditCard,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
    },
    {
      label: "Comandos Enviados",
      value: totalCommands,
      icon: Send,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-card border border-border p-4 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className={`p-3 rounded-lg ${stat.bgColor}`}>
            <stat.icon className={`w-5 h-5 ${stat.color}`} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              {stat.label}
            </p>
            <p className="text-2xl font-bold text-foreground">
              {stat.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
});

DashboardQuickStats.displayName = "DashboardQuickStats";

export default DashboardQuickStats;
