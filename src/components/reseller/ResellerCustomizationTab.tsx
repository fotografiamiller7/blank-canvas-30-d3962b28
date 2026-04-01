import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Palette, MessageSquare, Globe, Mail, Phone, Type, FileText, Loader2, Upload, Trash2, Image, Sun, Moon, Volume2, VolumeX, PanelRight, Move, Settings, Minimize2, Sparkles, HelpCircle, LogOut, CheckCircle2, Clock, Zap, Paperclip, Mic, Target, Send, ShieldOff, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import nexusIcon from "@/assets/nexus-icon.png";

interface CustomizationData {
  id?: string;
  extension_name: string;
  support_url: string;
  support_email: string;
  support_whatsapp: string;
  welcome_message: string;
  footer_text: string;
  primary_color: string;
  custom_logo_url: string;
}

const defaultData: CustomizationData = {
  extension_name: "Nexxus PRO",
  support_url: "",
  support_email: "",
  support_whatsapp: "",
  welcome_message: "",
  footer_text: "",
  primary_color: "#3B82F6",
  custom_logo_url: "",
};

interface Props {
  userId: string;
}

const ResellerCustomizationTab = ({ userId }: Props) => {
  const [data, setData] = useState<CustomizationData>(defaultData);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview State
  const [previewScreen, setPreviewScreen] = useState<"login" | "chat">("login");
  const [previewDarkMode, setPreviewDarkMode] = useState(false);
  const [previewSound, setPreviewSound] = useState(true);
  const [previewLayout, setPreviewLayout] = useState<"floating" | "sidebar">("floating");

  useEffect(() => {
    const fetchCustomization = async () => {
      const { data: row, error } = await supabase
        .from("reseller_customizations" as any)
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (!error && row) {
        const r = row as any;
        setData({
          id: r.id,
          extension_name: r.extension_name || defaultData.extension_name,
          support_url: r.support_url || "",
          support_email: r.support_email || "",
          support_whatsapp: r.support_whatsapp || "",
          welcome_message: r.welcome_message || "",
          footer_text: r.footer_text || "",
          primary_color: r.primary_color || defaultData.primary_color,
          custom_logo_url: r.custom_logo_url || "",
        });
      }
      setLoading(false);
    };
    fetchCustomization();
  }, [userId]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Formato inválido", description: "Envie apenas imagens PNG, JPG ou WEBP.", variant: "destructive" });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Arquivo muito grande", description: "O logo deve ter no máximo 2MB.", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${userId}/logo.${ext}`;

      // Remove old logo if exists
      await supabase.storage.from("reseller-logos").remove([filePath]);

      const { error: uploadError } = await supabase.storage
        .from("reseller-logos")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("reseller-logos")
        .getPublicUrl(filePath);

      const logoUrl = urlData.publicUrl + "?t=" + Date.now();
      setData(prev => ({ ...prev, custom_logo_url: logoUrl }));
      toast({ title: "Logo enviado!", description: "O logo será salvo quando você clicar em Salvar." });
    } catch {
      toast({ title: "Erro no upload", description: "Não foi possível enviar o logo.", variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveLogo = () => {
    setData(prev => ({ ...prev, custom_logo_url: "" }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        user_id: userId,
        extension_name: data.extension_name.trim() || defaultData.extension_name,
        support_url: data.support_url.trim() || null,
        support_email: data.support_email.trim() || null,
        support_whatsapp: data.support_whatsapp.trim() || null,
        welcome_message: data.welcome_message.trim() || null,
        footer_text: data.footer_text.trim() || null,
        primary_color: data.primary_color || defaultData.primary_color,
        custom_logo_url: data.custom_logo_url.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (data.id) {
        const { error } = await supabase
          .from("reseller_customizations" as any)
          .update(payload as any)
          .eq("id", data.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from("reseller_customizations" as any)
          .insert(payload as any)
          .select()
          .single();
        if (error) throw error;
        if (inserted) setData(prev => ({ ...prev, id: (inserted as any).id }));
      }

      toast({ title: "Personalização salva!", description: "As configurações da sua extensão foram atualizadas." });
    } catch {
      toast({ title: "Erro ao salvar", description: "Não foi possível salvar as configurações.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof CustomizationData, value: string) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Form Column */}
        <div className="flex-1 w-full space-y-6">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-border bg-muted/20 backdrop-blur-sm sticky top-0 z-10 sm:static sm:backdrop-blur-none">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20 shadow-inner">
                    <Palette className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-lg tracking-tight">Personalização da Extensão</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      Sua marca, suas cores, sua identidade.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setData(prev => ({ ...prev, ...defaultData, id: prev.id }))}
                    className="text-muted-foreground hover:text-foreground hidden sm:flex"
                  >
                    Restaurar Padrões
                  </Button>
                  <Button onClick={handleSave} disabled={saving} className="gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 px-6">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Salvar
                  </Button>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-8">
              {/* Identidade */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                  <Type className="w-4 h-4 text-primary" />
                  <h4 className="font-semibold text-foreground">Identidade da Marca</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="extension_name" className="text-sm font-medium">Nome Comercial</Label>
                    <Input
                      id="extension_name"
                      value={data.extension_name}
                      onChange={e => updateField("extension_name", e.target.value)}
                      placeholder="Ex: Nexxus PRO"
                      maxLength={50}
                      className="bg-background/50"
                    />
                    <p className="text-[11px] text-muted-foreground">Como sua marca aparecerá para os clientes.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="primary_color" className="text-sm font-medium">Cor de Destaque</Label>
                    <div className="flex items-center gap-3">
                      <div className="relative group shrink-0">
                        <input
                          type="color"
                          id="primary_color"
                          value={data.primary_color}
                          onChange={e => updateField("primary_color", e.target.value)}
                          className="w-10 h-10 rounded-lg border border-border cursor-pointer appearance-none bg-transparent"
                        />
                        <div 
                          className="absolute inset-0 rounded-lg pointer-events-none border border-black/5" 
                          style={{ backgroundColor: data.primary_color }} 
                        />
                      </div>
                      <Input
                        value={data.primary_color}
                        onChange={e => updateField("primary_color", e.target.value)}
                        placeholder="#3B82F6"
                        maxLength={7}
                        className="flex-1 font-mono text-sm bg-background/50"
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground">Usada em botões e elementos de destaque.</p>
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="space-y-3 pt-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Image className="w-4 h-4" /> Logo da Extensão
                  </Label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-4 rounded-lg border border-dashed border-border bg-muted/10">
                    <div className="relative shrink-0">
                      {data.custom_logo_url ? (
                        <div className="relative group">
                          <img
                            src={data.custom_logo_url}
                            alt="Logo"
                            className="w-20 h-20 rounded-xl object-cover border-2 border-background shadow-md"
                          />
                          <button
                            onClick={handleRemoveLogo}
                            className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110"
                            title="Remover logo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/20">
                          <Image className="w-8 h-8 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 space-y-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="gap-2 bg-background hover:bg-muted"
                      >
                        {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        {uploading ? "Enviando..." : "Substituir Imagem"}
                      </Button>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Recomendamos imagens quadradas (512x512px).<br />
                        PNG ou WEBP com fundo transparente são ideais.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Suporte */}
              <section className="space-y-4 pt-4 border-t border-border/50">
                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <h4 className="font-semibold text-foreground">Canais de Atendimento</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="support_url" className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5" /> Link do Site
                    </Label>
                    <Input
                      id="support_url"
                      value={data.support_url}
                      onChange={e => updateField("support_url", e.target.value)}
                      placeholder="https://suaempresa.com"
                      type="url"
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="support_email" className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5" /> E-mail de Suporte
                    </Label>
                    <Input
                      id="support_email"
                      value={data.support_email}
                      onChange={e => updateField("support_email", e.target.value)}
                      placeholder="suporte@suaempresa.com"
                      type="email"
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="support_whatsapp" className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5" /> WhatsApp Business
                    </Label>
                    <Input
                      id="support_whatsapp"
                      value={data.support_whatsapp}
                      onChange={e => updateField("support_whatsapp", e.target.value)}
                      placeholder="Ex: 5511999999999"
                      className="bg-background/50"
                    />
                    <p className="text-[11px] text-muted-foreground">Apenas números (DDI + DDD + Número).</p>
                  </div>
                </div>
              </section>

              {/* Conteúdo */}
              <section className="space-y-4 pt-4 border-t border-border/50">
                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                  <FileText className="w-4 h-4 text-primary" />
                  <h4 className="font-semibold text-foreground">Mensagens da Interface</h4>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="welcome_message">Mensagem de Boas-vindas</Label>
                    <Textarea
                      id="welcome_message"
                      value={data.welcome_message}
                      onChange={e => updateField("welcome_message", e.target.value)}
                      placeholder="Olá! Estamos felizes em ter você aqui. Ative sua chave abaixo."
                      maxLength={200}
                      rows={3}
                      className="bg-background/50 resize-none"
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-[11px] text-muted-foreground">Exibida na tela de ativação da extensão.</p>
                      <p className="text-[11px] text-muted-foreground">{data.welcome_message.length}/200</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="footer_text">Texto de Rodapé (Copyright)</Label>
                    <Input
                      id="footer_text"
                      value={data.footer_text}
                      onChange={e => updateField("footer_text", e.target.value)}
                      placeholder="© 2026 Nexxus PRO - Todos os direitos reservados"
                      maxLength={100}
                      className="bg-background/50"
                    />
                    <p className="text-[11px] text-muted-foreground">Aparece discretamente na base de todas as telas.</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Preview Column */}
        <div className="w-full lg:w-[320px] shrink-0 lg:sticky lg:top-24">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border bg-muted/10">
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Pré-visualização em Tempo Real
              </h4>
              <div className="flex items-center gap-1">
                <Button 
                  variant={previewScreen === "login" ? "secondary" : "ghost"} 
                  size="sm" 
                  onClick={() => setPreviewScreen("login")}
                  className="h-7 text-[10px] font-bold"
                >
                  Login
                </Button>
                <Button 
                  variant={previewScreen === "chat" ? "secondary" : "ghost"} 
                  size="sm" 
                  onClick={() => setPreviewScreen("chat")}
                  className="h-7 text-[10px] font-bold"
                >
                  Chat
                </Button>
              </div>
            </div>
            
            <div className="p-6 flex flex-col items-center bg-muted/5">
              {/* Fake Extension Shell */}
              <motion.div
                layout
                initial={false}
                className={cn(
                  "relative flex flex-col overflow-hidden transition-all duration-500 shadow-2xl",
                  "rounded-[2.5rem] border-8 border-slate-800",
                  previewDarkMode
                    ? "bg-slate-950 text-slate-100"
                    : "bg-white text-slate-900",
                  "w-full max-w-[280px] min-h-[480px] max-h-[520px]",
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between p-4 shrink-0 border-b border-border/10">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_10px_rgba(var(--primary),0.6)]" style={{ backgroundColor: data.primary_color }} />
                      <div className="absolute inset-0 w-2.5 h-2.5 rounded-full animate-ping opacity-50" style={{ backgroundColor: data.primary_color }} />
                    </div>
                    <span className="text-xs font-bold tracking-tight">{data.extension_name || "Nexus Pro"}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button onClick={() => setPreviewSound(!previewSound)} className={cn("p-1 rounded-lg transition-colors", previewSound ? "text-primary" : "text-muted-foreground")} style={{ color: previewSound ? data.primary_color : undefined }}>
                      {previewSound ? <Volume2 size={12} /> : <VolumeX size={12} />}
                    </button>
                    <button onClick={() => setPreviewLayout(previewLayout === "floating" ? "sidebar" : "floating")} className={cn("p-1 rounded-lg transition-colors", previewLayout === "sidebar" ? "text-primary" : "text-muted-foreground")} style={{ color: previewLayout === "sidebar" ? data.primary_color : undefined }}>
                      {previewLayout === "sidebar" ? <PanelRight size={12} /> : <Move size={12} />}
                    </button>
                    <button onClick={() => setPreviewDarkMode(!previewDarkMode)} className="p-1 rounded-lg transition-colors text-muted-foreground">
                      {previewDarkMode ? <Sun size={12} /> : <Moon size={12} />}
                    </button>
                    <button className="p-1 rounded-lg transition-colors text-muted-foreground">
                      <Settings size={12} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-5 overflow-y-auto custom-scrollbar flex flex-col gap-4">
                  <AnimatePresence mode="wait">
                    {previewScreen === "login" ? (
                      <motion.div
                        key="login"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex flex-col gap-5 py-2"
                      >
                        <div className="text-center space-y-2">
                          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto bg-muted/20 overflow-hidden">
                            {data.custom_logo_url ? (
                              <img src={data.custom_logo_url} alt="Logo" className="w-full h-full object-cover" />
                            ) : (
                              <Sparkles style={{ color: data.primary_color }} size={28} />
                            )}
                          </div>
                          <h3 className="text-md font-bold">Boas-vindas</h3>
                          <p className="text-[10px] text-muted-foreground leading-relaxed italic">
                            {data.welcome_message || "Insira sua chave para ativar o poder total da extensão em seu navegador."}
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="h-10 px-4 bg-muted/20 border border-border/50 rounded-xl text-[11px] flex items-center text-muted-foreground">
                            Sua chave de licença...
                          </div>
                          <button
                            className="w-full py-2.5 text-white rounded-xl text-[11px] font-bold transition-all shadow-lg active:scale-[0.98]"
                            style={{ backgroundColor: data.primary_color, boxShadow: `0 4px 12px ${data.primary_color}33` }}
                          >
                            Ativar Licença
                          </button>
                          <button className="w-full py-2.5 bg-muted/20 border border-border/50 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-2">
                            <HelpCircle size={14} />
                            {data.support_whatsapp ? "Obter suporte" : "Obter chave"}
                          </button>
                        </div>

                        {data.support_url && (
                          <div className="text-[10px] font-medium text-center text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1 cursor-pointer">
                            <span>🎬</span> Ver tutorial
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key="chat"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex flex-col gap-4"
                      >
                        {/* User Info */}
                        <div className={cn("p-3 rounded-xl border border-border/50 flex flex-col gap-3 bg-muted/10")}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[9px] font-bold" style={{ backgroundColor: data.primary_color }}>
                                U1
                              </div>
                              <div>
                                <div className="text-[10px] font-bold">User001</div>
                                <div className="flex items-center gap-1 text-[8px]">
                                  <span className="px-1 py-0.5 rounded text-white font-black uppercase text-[7px]" style={{ backgroundColor: data.primary_color }}>PRO</span>
                                  <span className="text-muted-foreground font-mono">e6d6fb...</span>
                                  <CheckCircle2 size={9} className="text-emerald-500" />
                                </div>
                              </div>
                            </div>
                            <button className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive/70 transition-colors">
                              <LogOut size={14} />
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[8px] font-bold text-muted-foreground uppercase tracking-widest">
                              <div className="flex items-center gap-1">
                                <Clock size={9} /> Expira em 30d
                              </div>
                              <span>100%</span>
                            </div>
                            <div className="h-1 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 w-[100%]" />
                            </div>
                          </div>
                        </div>

                        {/* Input Area */}
                        <div className="relative flex flex-col gap-2 mt-2">
                          <div className="w-full h-24 p-3 rounded-xl bg-muted/20 border border-border/50 text-[11px] text-muted-foreground">
                            Como posso te ajudar hoje?
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <button className="p-1.5 rounded-lg bg-muted/20 text-muted-foreground"><Paperclip size={14} /></button>
                              <button className="p-1.5 rounded-lg bg-muted/20 text-muted-foreground"><Mic size={14} /></button>
                              <button className="p-1.5 rounded-lg bg-muted/20 text-muted-foreground"><Target size={14} /></button>
                            </div>
                            <button className="p-1.5 rounded-lg text-white" style={{ backgroundColor: data.primary_color }}>
                              <Send size={14} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="p-3 border-t border-border/10 flex flex-col items-center gap-2">
                  <div className="flex items-center gap-3">
                    {data.support_url && <Globe size={12} className="text-muted-foreground" />}
                    {data.support_email && <Mail size={12} className="text-muted-foreground" />}
                    {data.support_whatsapp && <Phone size={12} className="text-muted-foreground" />}
                  </div>
                  <p className="text-[9px] text-muted-foreground text-center opacity-70">
                    {data.footer_text || "© 2026 Nexxus PRO"}
                  </p>
                </div>
              </motion.div>
              
              <p className="mt-6 text-xs text-muted-foreground text-center px-4 max-w-[240px]">
                Esta é a visualização real de como sua marca aparecerá na extensão.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResellerCustomizationTab;
