import { memo, useState, useCallback } from "react";
import { Copy, Check, Infinity, MessageSquare, Package, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { UserKey } from "./types";
import { isExpired } from "./types";

interface Props {
  keys: UserKey[];
}

const DashboardTokensList = memo(({ keys }: Props) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyKey = useCallback((id: string, key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  const getKeyIcon = (k: UserKey) => {
    if (k.type === "pro") return <Infinity className="w-4 h-4 text-primary" aria-hidden="true" />;
    if (k.type === "basic") return <MessageSquare className="w-4 h-4 text-blue-500" aria-hidden="true" />;
    if (k.type === "pack") return <Package className="w-4 h-4 text-orange-500" aria-hidden="true" />;
    return <MessageSquare className="w-4 h-4 text-muted-foreground" aria-hidden="true" />;
  };

  const getTestTimeBadge = (k: UserKey) => {
    if (!k.expires_at) {
      return <Badge variant="outline" className="text-xs font-mono">⏳ Ativação pendente</Badge>;
    }
    const exp = new Date(k.expires_at);
    const now = new Date();
    if (exp < now) {
      return <Badge variant="destructive" className="text-xs">Expirado</Badge>;
    }
    const remainingSec = Math.max(0, Math.floor((exp.getTime() - now.getTime()) / 1000));
    const min = Math.floor(remainingSec / 60);
    const sec = remainingSec % 60;
    return <Badge variant="outline" className="text-xs font-mono">⏱️ {min}:{sec.toString().padStart(2, "0")}</Badge>;
  };

  const getKeyBadge = (k: UserKey) => {
    if (k.type === "test") {
      return getTestTimeBadge(k);
    }
    if (k.credit_limit) {
      const exhausted = k.command_count >= k.credit_limit;
      if (exhausted) return <Badge variant="destructive" className="text-xs">Esgotado</Badge>;
      if (k.type === "pack") return <Badge className="text-xs bg-orange-500 hover:bg-orange-500/80 border-transparent">Pack</Badge>;
      const remaining = k.credit_limit - k.command_count;
      return <Badge variant="outline" className="text-xs font-mono">🎯 {remaining} créditos</Badge>;
    }
    const expired = isExpired(k.expires_at);
    if (expired) return <Badge variant="destructive" className="text-xs">Expirado</Badge>;
    if (k.type === "pro") return <Badge className="text-xs">Créditos Ilimitados</Badge>;
    if (k.type === "basic") return <Badge className="text-xs bg-blue-500 hover:bg-blue-500/80 border-transparent">Premium</Badge>;
    return <Badge variant="outline" className="text-xs font-mono">Ativo</Badge>;
  };

  if (keys.length === 0) return null;

  return (
    <section aria-labelledby="tokens-heading" className="animate-fade-in">
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 sm:px-6 py-3.5 border-b border-border bg-secondary/40">
          <h2 id="tokens-heading" className="text-sm font-semibold text-foreground flex items-center gap-2">
            <span aria-hidden="true">🎟️</span> Meus Tokens
          </h2>
        </div>
        <div className="p-4 sm:p-6 space-y-2.5" role="list" aria-label="Lista de tokens">
          {keys.map((k) => {
            const expired = isExpired(k.expires_at);
            const exhausted = k.credit_limit ? k.command_count >= k.credit_limit : false;
            const inactive = expired || exhausted;
            return (
              <div
                key={k.id}
                role="listitem"
                className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 border rounded-lg p-3 sm:p-3.5 transition-all duration-200 ${
                  inactive
                    ? "border-destructive/30 bg-destructive/5 opacity-60"
                    : "border-border bg-secondary/20 hover:bg-secondary/40 hover:border-border/80"
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-secondary/60 flex items-center justify-center">
                    {getKeyIcon(k)}
                  </div>
                  <code className="flex-1 text-xs font-mono text-foreground/90 tracking-wider truncate">{k.key}</code>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pl-11 sm:pl-0">
                  <span className="text-xs text-muted-foreground whitespace-nowrap" title="Comandos enviados">
                    {k.type === "test" ? `📨 ${k.command_count} cmd` : k.credit_limit ? `📨 ${k.command_count}/${k.credit_limit}` : `📨 ${k.command_count} cmd`}
                  </span>
                  <div className="flex items-center gap-2">
                    {getKeyBadge(k)}
                    <button
                      onClick={() => copyKey(k.id, k.key)}
                      className="p-2 border border-border rounded-lg hover:bg-secondary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      title="Copiar token"
                      aria-label={`Copiar token ${k.key.slice(0, 8)}...`}
                    >
                      {copiedId === k.id ? (
                        <Check className="w-3.5 h-3.5 text-primary" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="px-4 sm:px-6 pb-4 pt-1">
          <a
            href="https://youtu.be/hH1Oq9aMoxs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 hover:underline transition-colors"
          >
            <PlayCircle className="w-4 h-4" />
            Como instalar a extensão e ativar o token?
          </a>
        </div>
      </div>
    </section>
  );
});

DashboardTokensList.displayName = "DashboardTokensList";
export default DashboardTokensList;
