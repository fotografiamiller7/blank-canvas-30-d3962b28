import { memo } from "react";
import { MessageSquare, Phone, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  isAdmin: boolean;
}

const DashboardFooter = memo(({ isAdmin }: Props) => {
  const navigate = useNavigate();

  return (
    <footer className="pb-8 space-y-5 animate-fade-in" role="contentinfo">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
        <button
          onClick={() => navigate("/support")}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground px-5 py-2.5 rounded-xl transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          aria-label="Abrir suporte"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          Suporte
        </button>
        <a
          href="https://wa.me/5511993662905"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white px-5 py-2.5 rounded-xl transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          aria-label="Contato via WhatsApp"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          WhatsApp
        </a>
        {isAdmin && (
          <button
            onClick={() => navigate("/admin")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground px-5 py-2.5 rounded-xl transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Painel administrativo"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            Admin
          </button>
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">© 2026 Nexus Pro — Todos os direitos reservados</p>
    </footer>
  );
});

DashboardFooter.displayName = "DashboardFooter";
export default DashboardFooter;
