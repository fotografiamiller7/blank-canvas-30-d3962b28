import { memo } from "react";
import { Trophy, Star, Crown, Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { MilestoneStatus } from "@/hooks/useAffiliateStats";

interface Props {
  realReferralCount: number;
  milestones: {
    "5_referrals": MilestoneStatus;
    "10_referrals": MilestoneStatus;
  };
  newMilestones: string[];
}

const AffiliateMilestones = memo(({ realReferralCount, milestones, newMilestones }: Props) => {
  const items = [
    {
      key: "5_referrals",
      label: "5 Convites",
      description: "Ganhe um Pack de 100 créditos",
      target: 5,
      icon: Star,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/30",
      progressColor: "bg-blue-500",
    },
    {
      key: "10_referrals",
      label: "10 Convites",
      description: "Ganhe um Pack de 250 créditos",
      target: 10,
      icon: Crown,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/30",
      progressColor: "bg-amber-500",
    },
  ];

  return (
    <section className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-border bg-secondary/50 flex items-center gap-2">
        <Trophy className="w-4 h-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Recompensas por Indicações</h2>
      </div>
      <div className="p-4 space-y-1">
        <p className="text-xs text-muted-foreground mb-3">
          Indicações reais: convidados ativos (não banidos, não suspeitos, que usaram o token).
          Você tem <span className="text-foreground font-semibold">{realReferralCount}</span> indicação(ões) real(is).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((item) => {
            const achieved = milestones[item.key as keyof typeof milestones]?.achieved;
            const isNew = newMilestones.includes(item.key);
            const progress = Math.min((realReferralCount / item.target) * 100, 100);
            const Icon = item.icon;

            return (
              <div
                key={item.key}
                className={`rounded-lg border p-4 transition-all ${
                  achieved
                    ? `${item.borderColor} ${item.bgColor}`
                    : "border-border bg-secondary/30"
                } ${isNew ? "ring-2 ring-primary ring-offset-2 ring-offset-background animate-pulse" : ""}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`rounded-full p-2 ${achieved ? item.bgColor : "bg-muted"}`}>
                    <Icon className={`w-5 h-5 ${achieved ? item.color : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{item.label}</span>
                      {achieved && <Check className="w-4 h-4 text-green-500" />}
                      {isNew && (
                        <span className="text-[10px] font-bold uppercase bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                          Novo!
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>

                {achieved ? (
                  <p className="text-xs font-medium text-green-600 dark:text-green-400">
                    ✅ Conquistado! Pack de créditos gerado automaticamente.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{realReferralCount}/{item.target} indicações reais</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

AffiliateMilestones.displayName = "AffiliateMilestones";
export default AffiliateMilestones;
