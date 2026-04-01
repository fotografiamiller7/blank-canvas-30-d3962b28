import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { UserKey, PackOption, TimedOption } from "./types";

interface DashboardData {
  profile: { username: string | null; avatar_url: string | null; affiliate_code: string | null; banned: boolean; banned_reason: string | null } | null;
  keys: UserKey[];
  packOptions: PackOption[];
  timedOptions: TimedOption[];
  trialDuration: number;
}

export const useDashboardData = (userId: string | undefined) => {
  return useQuery<DashboardData>({
    queryKey: ["dashboard-data", userId],
    enabled: !!userId,
    staleTime: 10_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const [profileRes, keysRes, pricesRes] = await Promise.all([
        supabase.from("profiles").select("username, avatar_url, affiliate_code, banned, banned_reason").eq("id", userId!).single(),
        supabase.from("keys").select("*").eq("user_id", userId!).order("created_at", { ascending: false }),
        supabase.from("app_settings").select("key, value"),
      ]);

      const profile = profileRes.data || null;

      let packOptions: PackOption[] = [];
      let timedOptions: TimedOption[] = [];
      let trialDuration = 60;

      if (pricesRes.data) {
        packOptions = pricesRes.data
          .filter((s) => /^pack_\d+_price$/.test(s.key))
          .map((s) => {
            const match = s.key.match(/^pack_(\d+)_price$/);
            return { key: s.key, credits: Number(match?.[1] || 0), price: Number(s.value) };
          })
          .sort((a, b) => a.credits - b.credits);

        timedOptions = pricesRes.data
          .filter((s) => /^timed_\d+[hd]_price$/.test(s.key))
          .map((s) => {
            const match = s.key.match(/^timed_(\d+[hd])_price$/);
            const duration = match?.[1] || "";
            return { key: s.key, duration, price: Number(s.value) };
          })
          .filter((opt) => opt.duration !== '60d' && opt.duration !== '90d')
          .sort((a, b) => {
            const aVal = parseInt(a.duration);
            const bVal = parseInt(b.duration);
            const aUnit = a.duration.slice(-1);
            const bUnit = b.duration.slice(-1);
            if (aUnit === bUnit) return aVal - bVal;
            return aUnit === 'h' ? -1 : 1;
          });

        const trialSetting = pricesRes.data.find(s => s.key === 'trial_duration_minutes');
        if (trialSetting) trialDuration = Number(trialSetting.value);
      }

      return {
        profile,
        keys: (keysRes.data as unknown as UserKey[]) || [],
        packOptions,
        timedOptions,
        trialDuration,
      };
    },
  });
};
