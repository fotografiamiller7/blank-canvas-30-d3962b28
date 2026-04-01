import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface NewTicketFormProps {
  subject: string;
  message: string;
  creating: boolean;
  onSubjectChange: (v: string) => void;
  onMessageChange: (v: string) => void;
  onCancel: () => void;
  onCreate: () => void;
}

const NewTicketForm = ({
  subject,
  message,
  creating,
  onSubjectChange,
  onMessageChange,
  onCancel,
  onCreate,
}: NewTicketFormProps) => (
  <div className="bg-card border border-border rounded-lg p-6 space-y-4 mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
    <h2 className="text-sm font-semibold text-foreground">Novo Ticket</h2>
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">Assunto</label>
      <Input
        value={subject}
        onChange={(e) => onSubjectChange(e.target.value)}
        placeholder="Ex: Bug na extensão, dúvida sobre token..."
        maxLength={200}
      />
    </div>
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">Mensagem</label>
      <Textarea
        value={message}
        onChange={(e) => onMessageChange(e.target.value)}
        placeholder="Descreva seu problema ou dúvida..."
        rows={4}
        maxLength={2000}
      />
    </div>
    <div className="flex gap-2">
      <Button variant="outline" onClick={onCancel}>
        Cancelar
      </Button>
      <Button onClick={onCreate} disabled={creating || !subject.trim() || !message.trim()}>
        {creating ? "Criando..." : "Criar Ticket"}
      </Button>
    </div>
  </div>
);

export default NewTicketForm;
