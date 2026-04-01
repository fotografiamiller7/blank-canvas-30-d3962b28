import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { ShieldX, Phone, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BannedScreenProps {
  profile: { banned_reason: string | null };
  onSignOut: () => void;
}

const BannedScreen = ({ profile, onSignOut }: BannedScreenProps) => {
  const navigate = useNavigate();

  return (
    <>
      <SEOHead title="Conta Banida — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
            <ShieldX className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Conta Banida</h1>
          <p className="text-muted-foreground leading-relaxed">
            Sua conta foi suspensa.
          </p>
          <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border">
            <span className="font-medium text-destructive">Motivo:</span>{" "}
            {profile.banned_reason || "Atividade fraudulenta detectada"}
          </p>

          {/* Recovery Section */}
          <div className="border border-primary/20 rounded-xl p-5 bg-card space-y-4">
            <h2 className="text-lg font-semibold text-foreground">🔓 Recuperar Conta</h2>
            <p className="text-sm text-muted-foreground">
              Você pode restaurar seu acesso adquirindo um token Premium ou PRO.
            </p>
            <Button
              onClick={() => navigate("/recovery")}
              className="w-full gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Recuperar Conta
            </Button>
          </div>

          <p className="text-sm text-muted-foreground">
            Se você acredita que houve um erro, entre em contato com o suporte.
          </p>
          <div className="flex flex-col items-center gap-4">
            <a
              href="https://wa.me/5511993662905"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white px-4 py-2 rounded-md transition-colors text-sm font-medium"
            >
              <Phone className="w-4 h-4" />
              WhatsApp
            </a>
            <button
              onClick={onSignOut}
              className="text-sm text-primary underline hover:text-primary/80 transition-colors"
            >
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default BannedScreen;
