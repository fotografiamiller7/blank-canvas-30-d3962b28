import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export function useExtensionDownload() {
  const [downloading, setDownloading] = useState(false);

  const downloadLatest = async () => {
    setDownloading(true);
    console.log("Iniciando download da versão mais recente...");
    
    try {
      // Usar o cliente supabase diretamente é mais robusto e lida com headers corretamente
      const { data, error } = await supabase.storage
        .from("extension-dist")
        .list("", { 
          sortBy: { column: "created_at", order: "desc" },
          limit: 20
        });

      if (error) {
        console.error("Erro ao listar arquivos do storage:", error);
        throw error;
      }

      const latest = data?.find((f) => /\.(zip|rar)$/i.test(f.name));
      
      if (!latest) {
        console.warn("Nenhum arquivo zip/rar encontrado no bucket extension-dist");
        toast.error("Nenhuma versão disponível no momento. Tente novamente mais tarde.");
        return;
      }

      console.log("Arquivo mais recente encontrado:", latest.name);

      const { data: urlData } = supabase.storage
        .from("extension-dist")
        .getPublicUrl(latest.name);

      if (!urlData?.publicUrl) {
        throw new Error("Não foi possível gerar a URL pública.");
      }

      await triggerDownload(urlData.publicUrl, latest.name);
      toast.success("Download iniciado!");
    } catch (error) {
      console.error("Erro fatal no download:", error);
      toast.error("Erro ao baixar a extensão. Por favor, tente novamente.");
    } finally {
      setDownloading(false);
    }
  };

  return { downloadLatest, downloading };
}

async function triggerDownload(url: string, filename: string) {
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`Status ${response.status} ao baixar arquivo: ${response.statusText}`);
      throw new Error(`Erro ao baixar: ${response.statusText}`);
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    
    // Pequeno atraso para garantir o início do download antes de limpar
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    }, 100);
  } catch (err: any) {
    console.error("Falha ao baixar arquivo:", err);
    
    // Tentar fallback: download direto pelo link
    console.log("Tentando download direto via link...");
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
