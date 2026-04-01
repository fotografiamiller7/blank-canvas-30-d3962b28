import { useState, useRef, useCallback } from "react";
import { Send, Paperclip, X, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { compressImage, getFileCategory, getMaxFileSize, ACCEPTED_FILE_TYPES } from "@/lib/imageCompression";

interface ChatInputProps {
  onSend: (message: string, file: File | null) => Promise<void>;
  disabled: boolean;
}

const ChatInput = ({ onSend, disabled }: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  const handleFileSelect = useCallback(async (file: File) => {
    const category = getFileCategory(file.type);
    const maxSize = getMaxFileSize(category);

    let processedFile = file;
    if (category === "image" && file.size > 1024 * 1024) {
      try {
        processedFile = await compressImage(file);
        toast({ title: "Imagem compactada", description: `${(file.size / 1024 / 1024).toFixed(1)}MB → ${(processedFile.size / 1024 / 1024).toFixed(1)}MB` });
      } catch {
        toast({ title: "Erro ao compactar imagem", variant: "destructive" });
        return;
      }
    }

    if (processedFile.size > maxSize) {
      const maxMB = (maxSize / 1024 / 1024).toFixed(0);
      toast({ title: "Arquivo muito grande", description: `Máximo ${maxMB}MB para ${category}`, variant: "destructive" });
      return;
    }

    setAttachmentFile(processedFile);
    if (category === "image") {
      setAttachmentPreview(URL.createObjectURL(processedFile));
    } else {
      setAttachmentPreview(null);
    }
  }, []);

  const clearAttachment = useCallback(() => {
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachmentFile(null);
    setAttachmentPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [attachmentPreview]);

  const handleSend = async () => {
    if (!message.trim() && !attachmentFile) return;
    setSending(true);
    try {
      await onSend(message.trim(), attachmentFile);
      setMessage("");
      clearAttachment();
    } finally {
      setSending(false);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items?.length) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  return (
    <div
      className="border-t border-border relative"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-10 bg-primary/5 border-2 border-dashed border-primary/40 rounded-b-lg flex items-center justify-center backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 text-primary">
            <Upload className="w-8 h-8 animate-bounce" />
            <span className="text-sm font-medium">Solte o arquivo aqui</span>
          </div>
        </div>
      )}

      {/* Attachment preview */}
      {attachmentFile && (
        <div className="px-4 pt-2 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-1 duration-200">
          {attachmentPreview ? (
            <img src={attachmentPreview} alt="" className="w-12 h-12 object-cover rounded border border-border" />
          ) : (
            <div className="flex items-center gap-1.5 bg-secondary rounded px-2 py-1 text-xs text-foreground">
              <Paperclip className="w-3 h-3" />
              <span className="truncate max-w-[150px]">{attachmentFile.name}</span>
            </div>
          )}
          <button onClick={clearAttachment} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
          {sending && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>
      )}

      <div className="px-4 py-3 flex gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_TYPES}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelect(file);
            e.target.value = "";
          }}
        />
        <Button
          variant="outline"
          size="icon"
          className="shrink-0"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || sending}
        >
          <Paperclip className="w-4 h-4" />
        </Button>
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Digite sua mensagem..."
          maxLength={2000}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          disabled={disabled || sending}
        />
        <Button onClick={handleSend} disabled={disabled || sending || (!message.trim() && !attachmentFile)} size="icon">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
};

export default ChatInput;
