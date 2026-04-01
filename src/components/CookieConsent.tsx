import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { hasConsent, grantConsent, revokeConsent, initPixel } from "@/lib/metaTracking";

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const consent = localStorage.getItem("meta_tracking_consent");
    if (!consent) {
      setVisible(true);
    } else if (consent === "granted") {
      initPixel();
    }
  }, []);

  // Hide on auth page to avoid blocking the form
  if (!visible || location.pathname === "/auth") return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4 bg-card border-t border-border shadow-lg">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <p className="text-sm text-muted-foreground flex-1">
          Utilizamos cookies e tecnologias de rastreamento para melhorar sua experiência e medir o
          desempenho das nossas campanhas. Ao aceitar, você concorda com nossa política de privacidade
          conforme a LGPD.
        </p>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => {
              revokeConsent();
              setVisible(false);
            }}
            className="px-4 py-2 text-sm rounded-md border border-border text-muted-foreground hover:bg-accent transition-colors"
          >
            Recusar
          </button>
          <button
            onClick={() => {
              grantConsent();
              setVisible(false);
            }}
            className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
