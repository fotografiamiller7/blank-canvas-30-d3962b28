import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { initPixel } from "@/lib/metaTracking";

export const useAffiliateCapture = () => {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      localStorage.setItem("affiliate_ref", ref);

      // Resolve affiliate pixel
      supabase.functions
        .invoke("resolve-affiliate-pixel", { body: { affiliate_code: ref } })
        .then(({ data }) => {
          if (data?.pixel_id) {
            localStorage.setItem("affiliate_pixel_id", data.pixel_id);
            initPixel();
          } else {
            localStorage.removeItem("affiliate_pixel_id");
          }
        })
        .catch(() => {
          // silently fail
        });
    }
  }, [searchParams]);
};
