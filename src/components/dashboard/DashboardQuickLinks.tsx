import { MessageCircle, Users, ExternalLink, ShieldCheck, LifeBuoy, Home, Store } from "lucide-react";
import { memo } from "react";
import { Link } from "react-router-dom";

interface Props {
  isAdmin?: boolean;
  isReseller?: boolean;
}

const DashboardQuickLinks = memo(({ isAdmin, isReseller }: Props) => {
  const links = [
    {
      label: "Página Inicial",
      description: "Voltar para o site",
      icon: Home,
      href: "/",
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
    {
      label: "Suporte Técnico",
      description: "Precisa de ajuda?",
      icon: LifeBuoy,
      href: "/support",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      label: "Área de Afiliados",
      description: "Ganhe comissões",
      icon: Users,
      href: "/affiliates",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
    },
    {
      label: "WhatsApp Oficial",
      description: "Grupo de avisos",
      icon: MessageCircle,
      href: "https://chat.whatsapp.com/GisLhRk9Y0U1yN7gQ6vL1R",
      external: true,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    ...(isReseller ? [{
      label: "Painel de Revenda",
      description: "Compre com desconto",
      icon: Store,
      href: "/reseller",
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
    }] : []),
    ...(isAdmin ? [{
      label: "Painel Admin",
      description: "Gerenciar sistema",
      icon: ShieldCheck,
      href: "/admin",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    }] : []),
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
      {links.map((link) => {
        const Content = (
          <div className="bg-card border border-border p-4 rounded-xl flex items-center gap-4 hover:bg-secondary/50 transition-colors group">
            <div className={`p-3 rounded-lg ${link.bgColor}`}>
              <link.icon className={`w-5 h-5 ${link.color}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-foreground">
                  {link.label}
                </p>
                {link.external && <ExternalLink className="w-3 h-3 text-muted-foreground group-hover:text-foreground transition-colors" />}
              </div>
              <p className="text-xs text-muted-foreground">
                {link.description}
              </p>
            </div>
          </div>
        );

        if (link.external) {
          return (
            <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
              {Content}
            </a>
          );
        }

        return (
          <Link key={link.label} to={link.href}>
            {Content}
          </Link>
        );
      })}
    </div>
  );
});

DashboardQuickLinks.displayName = "DashboardQuickLinks";

export default DashboardQuickLinks;
