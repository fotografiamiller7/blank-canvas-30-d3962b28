import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Palette, MessageSquare, Globe, Mail, Phone, Type, FileText, Loader2, Upload, Trash2, Image } from "lucide-react";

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
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-foreground">Personalização da Extensão</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Configure o visual e informações de suporte que seus clientes verão na extensão.
              </p>
            </div>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Salvar
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Identidade */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Type className="w-4 h-4 text-primary" /> Identidade
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="extension_name">Nome da Extensão</Label>
                <Input
                  id="extension_name"
                  value={data.extension_name}
                  onChange={e => updateField("extension_name", e.target.value)}
                  placeholder="Nexxus PRO"
                  maxLength={50}
                />
                <p className="text-[11px] text-muted-foreground">Nome exibido na interface da extensão.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="primary_color">Cor Principal</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="primary_color"
                    value={data.primary_color}
                    onChange={e => updateField("primary_color", e.target.value)}
                    className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                  />
                  <Input
                    value={data.primary_color}
                    onChange={e => updateField("primary_color", e.target.value)}
                    placeholder="#3B82F6"
                    maxLength={7}
                    className="flex-1"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">Cor principal dos botões e elementos da extensão.</p>
              </div>
            </div>

            {/* Logo Upload */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Image className="w-3.5 h-3.5" /> Logo da Extensão
              </Label>
              <div className="flex items-center gap-4">
                {data.custom_logo_url ? (
                  <div className="relative group">
                    <img
                      src={data.custom_logo_url}
                      alt="Logo"
                      className="w-16 h-16 rounded-full object-cover border-2 border-border"
                    />
                    <button
                      onClick={handleRemoveLogo}
                      className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-border flex items-center justify-center bg-muted/30">
                    <Image className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex flex-col gap-2">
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
                    className="gap-2"
                  >
                    {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    {uploading ? "Enviando..." : "Enviar Logo"}
                  </Button>
                  <p className="text-[11px] text-muted-foreground">PNG, JPG ou WEBP. Máx 2MB. Exibido no avatar do usuário.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Suporte */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" /> Canais de Suporte
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="support_url" className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> URL de Suporte
                </Label>
                <Input
                  id="support_url"
                  value={data.support_url}
                  onChange={e => updateField("support_url", e.target.value)}
                  placeholder="https://seusite.com/suporte"
                  type="url"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="support_email" className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> E-mail de Suporte
                </Label>
                <Input
                  id="support_email"
                  value={data.support_email}
                  onChange={e => updateField("support_email", e.target.value)}
                  placeholder="suporte@seudominio.com"
                  type="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="support_whatsapp" className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> WhatsApp de Suporte
                </Label>
                <Input
                  id="support_whatsapp"
                  value={data.support_whatsapp}
                  onChange={e => updateField("support_whatsapp", e.target.value)}
                  placeholder="5511999999999"
                />
                <p className="text-[11px] text-muted-foreground">Número com código do país, sem espaços ou sinais.</p>
              </div>
            </div>
          </div>

          {/* Mensagens */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" /> Mensagens Personalizadas
            </h4>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="welcome_message">Mensagem de Boas-vindas</Label>
                <Textarea
                  id="welcome_message"
                  value={data.welcome_message}
                  onChange={e => updateField("welcome_message", e.target.value)}
                  placeholder="Bem-vindo! Use sua chave para ativar a extensão."
                  maxLength={200}
                  rows={2}
                />
                <p className="text-[11px] text-muted-foreground">Exibida quando o cliente ativa a extensão pela primeira vez.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="footer_text">Texto do Rodapé</Label>
                <Input
                  id="footer_text"
                  value={data.footer_text}
                  onChange={e => updateField("footer_text", e.target.value)}
                  placeholder="© 2026 Sua Empresa"
                  maxLength={100}
                />
                <p className="text-[11px] text-muted-foreground">Texto exibido no rodapé da extensão.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview card */}
      <div className="bg-card border border-border rounded-xl p-4 sm:p-6">
        <h4 className="text-sm font-semibold text-foreground mb-4">Pré-visualização</h4>
        <div className="bg-background border border-border rounded-lg p-4 max-w-sm mx-auto space-y-3">
          <div className="flex items-center gap-2">
            {data.custom_logo_url ? (
              <img src={data.custom_logo_url} alt="Logo" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: data.primary_color }}>
                <span className="text-white text-xs font-bold">{data.extension_name.charAt(0)}</span>
              </div>
            )}
            <span className="font-bold text-sm text-foreground">{data.extension_name || "Nexxus PRO"}</span>
          </div>
          {data.welcome_message && (
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-md p-2">{data.welcome_message}</p>
          )}
          <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground">
            {data.support_url && <span className="bg-muted px-2 py-0.5 rounded">🌐 Site</span>}
            {data.support_email && <span className="bg-muted px-2 py-0.5 rounded">📧 E-mail</span>}
            {data.support_whatsapp && <span className="bg-muted px-2 py-0.5 rounded">📱 WhatsApp</span>}
          </div>
          {data.footer_text && (
            <p className="text-[10px] text-muted-foreground text-center pt-2 border-t border-border">{data.footer_text}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResellerCustomizationTab;
