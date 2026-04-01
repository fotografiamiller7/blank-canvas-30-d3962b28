import { useEffect, useState } from "react";
import { Download, ExternalLink, FileArchive, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface ExtensionFile {
  name: string;
  created_at: string;
  size: number;
  publicUrl: string;
}

interface ExtensionVersionsModalProps {
  open: boolean;
  onClose: () => void;
}

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const ExtensionVersionsModal = ({ open, onClose }: ExtensionVersionsModalProps) => {
  const [files, setFiles] = useState<ExtensionFile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    supabase.storage
      .from("extension-dist")
      .list("", { sortBy: { column: "created_at", order: "desc" } })
      .then(({ data, error }) => {
        if (error) {
          console.error("Erro ao carregar versões:", error);
          toast.error("Erro ao carregar lista de versões.");
          setLoading(false);
          return;
        }
        
        if (data) {
          const mapped = data
            .filter((f) => /\.(zip|rar)$/i.test(f.name))
            .map((f) => {
              const { data: urlData } = supabase.storage.from("extension-dist").getPublicUrl(f.name);
              return {
                name: f.name,
                created_at: f.created_at || "",
                size: (f.metadata as any)?.size || 0,
                publicUrl: urlData.publicUrl,
              };
            });
          setFiles(mapped);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erro inesperado:", err);
        setLoading(false);
      });
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-lg font-semibold text-foreground">
            Versões da Extensão
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Selecione a versão que deseja baixar.
          </p>
        </DialogHeader>

        <div className="px-6 pb-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : files.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">
              Nenhuma versão disponível no momento.
            </p>
          ) : (
            <div className="space-y-3 max-h-[546px] overflow-y-auto">
              {files.map((file, idx) => (
                <a
                  key={file.name}
                  href={file.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block rounded-xl p-4 transition-all cursor-pointer group ${
                    idx === 0
                      ? 'bg-primary/5 border-2 border-primary/20 hover:border-primary/40'
                      : 'bg-secondary/40 border border-border hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                      <FileArchive className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {file.name}
                        </p>
                        {idx === 0 && (
                          <span className="flex-shrink-0 text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                            Novo
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span>{file.created_at ? new Date(file.created_at).toLocaleDateString("pt-BR") : "—"}</span>
                        {file.size > 0 && (
                          <>
                            <span>·</span>
                            <span>{formatFileSize(file.size)}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                      <Download className="w-4 h-4 text-primary" />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExtensionVersionsModal;
