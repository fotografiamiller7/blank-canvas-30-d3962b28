import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ResellerSubscription {
  id: string;
  user_id: string;
  status: string;
  started_at: string;
  expires_at: string;
  created_at: string;
}

export const useResellerSubscription = (userId: string | undefined) => {
  return useQuery<ResellerSubscription | null>({
    queryKey: ["reseller-subscription", userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reseller_subscriptions")
        .select("*")
        .eq("user_id", userId!)
        .maybeSingle();

      if (error) throw error;
      return data as ResellerSubscription | null;
    },
  });
};

export const isResellerActive = (sub: ResellerSubscription | null | undefined): boolean => {
  if (!sub) return false;
  return sub.status === "active" && new Date(sub.expires_at) > new Date();
};
