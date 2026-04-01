import { useState, useEffect } from "react";
import { 
  Upload, FileArchive, Trash2, Loader2, RefreshCw, 
  FileCode, Copy, HardDrive, Monitor, PanelLeft, Rocket
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { formatDate } from "./adminUtils";

interface CoreSlot {
  label: string;
  fileName: string;
  icon: React.ReactNode;
  description: string;
  accentClass: string;
}

const CORE_SLOTS: CoreSlot[] = [
  {
    label: "Floating",
    fileName: "extensao-core-floating.js",
    icon: <Monitor className="w-4 h-4" />,
    description: "Widget flutuante com drag & minimize. Layout padrão.",
    accentClass: "text-primary bg-primary/10",
  },
  {
    label: "Sidebar",
    fileName: "extensao-core-sidebar.js",
    icon: <PanelLeft className="w-4 h-4" />,
    description: "Painel lateral fixo integrado à página.",
    accentClass: "text-blue-600 bg-blue-500/10",
  },
  {
    label: "Genérico (fallback)",
    fileName: "extensao-core.js",
    icon: <FileCode className="w-4 h-4" />,
    description: "Fallback usado quando o layout específico não existe.",
    accentClass: "text-amber-600 bg-amber-500/10",
  },
];

const AdminExtensionTab = () => {
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [extensionFiles, setExtensionFiles] = useState<{ name: string; created_at: string; size: number }[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [publishingSlot, setPublishingSlot] = useState<string | null>(null);

  const publishFromRepo = async (slot: CoreSlot) => {
    setPublishingSlot(slot.fileName);
    try {
      const res = await fetch(`/${slot.fileName}`);
      if (!res.ok) throw new Error(`Arquivo /${slot.fileName} não encontrado (${res.status})`);
      const blob = await res.blob();
      const file = new File([blob], slot.fileName, { type: "application/javascript" });
      const { error } = await supabase.storage.from("extensions").upload(slot.fileName, file, { upsert: true });
      if (error) throw error;
      toast({ title: "Publicado!", description: `${slot.fileName} sincronizado do repositório.` });
    } catch (err: any) {
      toast({ title: "Erro ao publicar", description: err.message, variant: "destructive" });
    } finally {
      setPublishingSlot(null);
    }
  };

  const fetchExtensionFiles = async () => {
    setLoadingFiles(true);
    try {
      const { data, error } = await supabase.storage.from("extension-dist").list("", { sortBy: { column: "created_at", order: "desc" } });
      if (error) throw error;
      setExtensionFiles(
        (data || []).filter((f) => f.name !== ".emptyFolderPlaceholder").map((f) => ({
          name: f.name, created_at: f.created_at || "", size: f.metadata?.size || 0,
        }))
      );
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => { fetchExtensionFiles(); }, []);

  const uploadCoreFile = async (file: File, targetName: string) => {
    setUploadingSlot(targetName);
    try {
      const coreFile = new File([file], targetName, { type: "application/javascript" });
      const { error } = await supabase.storage.from("extensions").upload(targetName, coreFile, { upsert: true });
      if (error) throw error;
      toast({ title: "Core atualizado!", description: `${targetName} enviado com sucesso.` });
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setUploadingSlot(null);
    }
  };

  const uploadExtensionZip = async (file: File) => {
    setUploadingZip(true);
    try {
      if (file.name.endsWith(".zip")) {
        const JSZip = (await import("jszip")).default;
        const zip = await JSZip.loadAsync(file);
        const hasManifestAtRoot = !!zip.file("manifest.json");
        if (!hasManifestAtRoot) {
          const allFiles = Object.keys(zip.files);
          const manifestInSubfolder = allFiles.find(f => f.endsWith("/manifest.json"));
          const hint = manifestInSubfolder ? ` Encontrado em "${manifestInSubfolder}". Recompacte os arquivos sem a pasta pai.` : "";
          toast({ title: "Estrutura inválida", description: `O ZIP não contém manifest.json na raiz.${hint}`, variant: "destructive" });
          setUploadingZip(false);
          return;
        }
      }
      const sanitizedName = file.name.replace(/\s+/g, "-");
      const { error } = await supabase.storage.from("extension-dist").upload(sanitizedName, file, { upsert: true });
      if (error) throw error;
      toast({ title: "Upload concluído!", description: file.name });
      fetchExtensionFiles();
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setUploadingZip(false);
    }
  };

  const deleteExtensionFile = async (name: string) => {
    try {
      const { error } = await supabase.storage.from("extension-dist").remove([name]);
      if (error) throw error;
      toast({ title: "Arquivo excluído", description: name });
      fetchExtensionFiles();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const getPublicUrl = (name: string) => {
    const { data } = supabase.storage.from("extension-dist").getPublicUrl(name);
    return data.publicUrl;
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".zip")) uploadExtensionZip(file);
      else toast({ title: "Arquivo não suportado", description: "Envie .zip para distribuição. Para cores, use os slots acima.", variant: "destructive" });
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const isUploading = !!uploadingSlot || uploadingZip;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tight">Gerenciamento da Extensão</h2>
        <p className="text-muted-foreground text-sm font-medium">Atualize os cores por layout ou publique novas versões para download.</p>
      </div>

      {/* Core Upload Slots */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <RefreshCw className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Auto-Atualização por Layout</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {CORE_SLOTS.map((slot) => {
            const isThis = uploadingSlot === slot.fileName;
            return (
              <Card key={slot.fileName} className="border-border/50 shadow-sm overflow-hidden relative group">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <div className={cn("p-1.5 rounded-lg", slot.accentClass)}>{slot.icon}</div>
                    <CardTitle className="text-xs font-bold uppercase tracking-widest">{slot.label}</CardTitle>
                  </div>
                  <CardDescription className="text-[11px] font-medium leading-relaxed">{slot.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <label className={cn(
                    "flex flex-col items-center justify-center gap-2 w-full p-4 border-2 border-dashed rounded-xl transition-all cursor-pointer",
                    isThis ? "opacity-50 cursor-not-allowed" : "hover:border-primary hover:bg-primary/5 border-border/40"
                  )}>
                    {isThis ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : <Upload className="w-5 h-5 text-muted-foreground" />}
                    <span className="text-[10px] font-black uppercase tracking-widest">{isThis ? "Enviando..." : "Upload manual"}</span>
                    <input type="file" accept=".js" className="hidden" disabled={isUploading} onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadCoreFile(file, slot.fileName);
                      e.target.value = "";
                    }} />
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-[10px] font-black uppercase tracking-widest gap-2"
                    disabled={isUploading || publishingSlot === slot.fileName}
                    onClick={() => publishFromRepo(slot)}
                  >
                    {publishingSlot === slot.fileName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                    Publicar versão atual
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Zip Upload */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-blue-500/10 rounded-lg">
              <Upload className="w-4 h-4 text-blue-600" />
            </div>
            <CardTitle className="text-sm font-bold uppercase tracking-widest">Distribuição (.zip)</CardTitle>
          </div>
          <CardDescription className="text-xs font-medium">
            Publique versões compactadas para download manual e instalação inicial.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div 
            onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
            className={cn(
              "relative min-h-[120px] flex flex-col items-center justify-center border-2 border-dashed rounded-xl transition-all text-center p-6",
              dragActive ? "border-primary bg-primary/5 scale-[0.99]" : "border-border/60 hover:border-border/100 bg-muted/20"
            )}
          >
            <div className="p-3 bg-background rounded-full shadow-sm mb-3">
              <FileArchive className={cn("w-6 h-6", dragActive ? "text-primary" : "text-muted-foreground")} />
            </div>
            <p className="text-xs font-black uppercase tracking-widest">Arraste seu arquivo .zip</p>
            <p className="text-[10px] text-muted-foreground font-medium">ou clique para selecionar</p>
            <input type="file" accept=".zip" className="absolute inset-0 opacity-0 cursor-pointer" disabled={isUploading} onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadExtensionZip(file); e.target.value = ""; }} />
          </div>
        </CardContent>
      </Card>

      {/* File List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Repositório de Versões</h3>
          </div>
          <Badge variant="outline" className="text-[9px] font-bold bg-muted/30">{extensionFiles.length} ARQUIVOS</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {loadingFiles ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="border-border/40 shadow-none"><CardContent className="p-4 space-y-3"><div className="flex gap-3"><Skeleton className="h-10 w-10 rounded-lg" /><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div></div></CardContent></Card>
              ))
            ) : extensionFiles.length === 0 ? (
              <div className="col-span-full py-12 flex flex-col items-center justify-center bg-muted/20 border border-dashed border-border rounded-2xl opacity-50">
                <HardDrive className="w-10 h-10 mb-2" />
                <p className="text-xs font-bold uppercase tracking-widest">Nenhuma versão encontrada</p>
              </div>
            ) : (
              extensionFiles.map((file) => (
                <motion.div key={file.name} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                  <Card className="border-border/50 hover:border-primary/20 transition-all group shadow-sm bg-card/50">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-500/10 rounded-lg text-blue-600"><FileArchive className="w-5 h-5" /></div>
                          <div className="flex flex-col overflow-hidden">
                            <span className="font-bold text-sm tracking-tight truncate max-w-[140px]" title={file.name}>{file.name}</span>
                            <span className="text-[10px] text-muted-foreground font-medium uppercase">{formatDate(file.created_at)}</span>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => { navigator.clipboard.writeText(getPublicUrl(file.name)); toast({ title: "Link copiado!" }); }} className="p-1.5 hover:bg-muted rounded-md text-muted-foreground transition-colors" title="Copiar Link">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button className="p-1.5 hover:bg-rose-50 rounded-md text-rose-600/40 hover:text-rose-600 transition-colors" title="Excluir">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir esta versão?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O arquivo <span className="font-black text-foreground">{file.name}</span> será removido permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteExtensionFile(file.name)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter text-muted-foreground">
                          <span>TAMANHO: {formatSize(file.size)}</span>
                          <span className="text-primary/60">PRONTO</span>
                        </div>
                        <Progress value={100} className="h-1 bg-muted [&>div]:bg-blue-500/40" />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminExtensionTab;
