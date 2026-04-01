import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useAdminRole = (enabled = true) => {
  const { user } = useAuth();

  const { data: isAdmin = false, isLoading: loading } = useQuery({
    queryKey: ["admin-role", user?.id],
    enabled: !!user && enabled,
    staleTime: 5 * 60_000, // 5 min cache
    gcTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user!.id)
        .maybeSingle();
      
      if (error) {
        console.error("Error fetching admin role:", error);
        return false;
      }
      return !!data?.is_admin;
    },
  });

  return { isAdmin, loading: enabled ? loading : false };
};
