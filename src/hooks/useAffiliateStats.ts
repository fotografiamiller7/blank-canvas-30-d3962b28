import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Referral {
  username: string;
  created_at: string;
  has_purchased: boolean;
  commission: number;
}

export interface MonthlyEarning {
  month: string;
  commissions: number;
}

export interface MilestoneStatus {
  achieved: boolean;
  rewarded_at?: string;
}

interface AffiliateStats {
  affiliateCode: string;
  referrals: Referral[];
  totalReferrals: number;
  totalCommissions: number;
  availableBalance: number;
  totalWithdrawn: number;
  totalPending: number;
  monthlyEarnings: MonthlyEarning[];
  realReferralCount: number;
  milestones: {
    "5_referrals": MilestoneStatus;
    "10_referrals": MilestoneStatus;
  };
  newMilestones: string[];
  loading: boolean;
}

function buildMonthlyEarnings(referrals: Referral[]): MonthlyEarning[] {
  const map = new Map<string, number>();

  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map.set(key, 0);
  }

  for (const r of referrals) {
    if (!r.created_at) continue;
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const entry = map.get(key);
    if (entry !== undefined) {
      map.set(key, entry + r.commission);
    }
  }

  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  return Array.from(map.entries()).map(([key, commissions]) => ({
    month: monthNames[parseInt(key.split("-")[1]) - 1],
    commissions,
  }));
}

export const useAffiliateStats = () => {
  const [stats, setStats] = useState<AffiliateStats>({
    affiliateCode: "",
    referrals: [],
    totalReferrals: 0,
    totalCommissions: 0,
    availableBalance: 0,
    totalWithdrawn: 0,
    totalPending: 0,
    monthlyEarnings: [],
    realReferralCount: 0,
    milestones: {
      "5_referrals": { achieved: false },
      "10_referrals": { achieved: false },
    },
    newMilestones: [],
    loading: true,
  });

  const fetchStats = useCallback(async () => {
    setStats((prev) => ({ ...prev, loading: true }));
    try {
      const { data, error } = await supabase.functions.invoke("affiliate-data", {
        body: { action: "get_stats" },
      });
      if (error) throw error;
      const referrals = data.referrals || [];
      setStats({
        affiliateCode: data.affiliate_code || "",
        referrals,
        totalReferrals: data.total_referrals || 0,
        totalCommissions: data.total_commissions || 0,
        availableBalance: data.available_balance || 0,
        totalWithdrawn: data.total_withdrawn || 0,
        totalPending: data.total_pending || 0,
        monthlyEarnings: buildMonthlyEarnings(referrals),
        realReferralCount: data.real_referral_count || 0,
        milestones: data.milestones || {
          "5_referrals": { achieved: false },
          "10_referrals": { achieved: false },
        },
        newMilestones: data.new_milestones || [],
        loading: false,
      });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message || "Falha ao carregar dados", variant: "destructive" });
      setStats((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  return { ...stats, fetchStats };
};
