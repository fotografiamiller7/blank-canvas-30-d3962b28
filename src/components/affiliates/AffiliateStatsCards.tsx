import { memo } from "react";
import { Users, DollarSign, Wallet } from "lucide-react";

interface AffiliateStatsCardsProps {
  totalReferrals: number;
  totalCommissions: number;
  availableBalance: number;
  totalPending: number;
}

const AffiliateStatsCards = memo(({
  totalReferrals,
  totalCommissions,
  availableBalance,
  totalPending,
}: AffiliateStatsCardsProps) => (
  <section className="grid grid-cols-2 sm:grid-cols-3 gap-4">
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-1">
        <Users className="w-4 h-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Indicações</p>
      </div>
      <p className="text-2xl font-bold text-foreground">{totalReferrals}</p>
    </div>
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-1">
        <DollarSign className="w-4 h-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Comissões</p>
      </div>
      <p className="text-2xl font-bold text-foreground">R${totalCommissions.toFixed(0)}</p>
    </div>
    <div className="bg-card border border-border rounded-lg p-4 col-span-2 sm:col-span-1">
      <div className="flex items-center gap-2 mb-1">
        <Wallet className="w-4 h-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Saldo Disponível</p>
      </div>
      <p className="text-2xl font-bold text-primary">R${availableBalance.toFixed(2)}</p>
      {totalPending > 0 && (
        <p className="text-xs text-muted-foreground mt-1">R${totalPending.toFixed(2)} pendente</p>
      )}
    </div>
  </section>
));

AffiliateStatsCards.displayName = "AffiliateStatsCards";
export default AffiliateStatsCards;
