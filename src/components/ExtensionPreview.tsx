import { useState, useCallback, useRef, useEffect } from "react";
import {
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Paperclip,
  Mic,
  Target,
  MessageSquare,
  RefreshCw,
  HelpCircle,
  Square,
  LogOut,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Send,
  Trash2,
  Maximize2,
  Minimize2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Zap,
  PanelRight,
  Move,
  Settings,
  ShieldOff,
  X,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import nexusIcon from "@/assets/nexus-icon.png";

// Types and Templates
interface PlanInfo {
  id: "PRO" | "BASIC" | "PACK";
  label: string;
  color: string;
}

const PLANS: Record<string, PlanInfo> = {
  PRO: { id: "PRO", label: "PRO", color: "bg-indigo-600" },
  BASIC: { id: "BASIC", label: "BASIC", color: "bg-slate-500" },
  PACK: { id: "PACK", label: "PACK", color: "bg-amber-500" },
};

const promptTemplates = [
  {
    icon: "🔧",
    label: "Corrigir bugs",
    prompt:
      "Analise o código e identifique todos os bugs, erros e falhas. Corrija cada um deles explicando o problema e a solução aplicada.",
  },
  {
    icon: "📝",
    label: "Refatorar",
    prompt: "Elabore um plano completo de refatoração e otimização do sistema em etapas.",
  },
  {
    icon: "🛡️",
    label: "Tratar erros",
    prompt:
      "Implemente tratamento de erros robusto em todo o código, incluindo try/catch, validações e mensagens de erro amigáveis para o usuário.",
  },
  {
    icon: "⚡",
    label: "Otimizar",
    prompt:
      "Analise e otimize a performance do sistema, identificando gargalos, melhorando queries, reduzindo re-renders e aplicando boas práticas.",
  },
  {
    icon: "💬",
    label: "Comentários",
    prompt:
      "Adicione comentários claros e documentação em todo o código, explicando a lógica, parâmetros e retornos de cada função.",
  },
  {
    icon: "🧪",
    label: "Testes",
    prompt:
      "Crie testes unitários completos para todas as funções e componentes, cobrindo cenários de sucesso, erro e edge cases.",
  },
  {
    icon: "🎨",
    label: "Melhorar UI",
    prompt:
      "Melhore a interface do usuário tornando-a mais moderna, responsiva e acessível, seguindo boas práticas de UX/UI.",
  },
  {
    icon: "📦",
    label: "Componentizar",
    prompt:
      "Reorganize o código separando em componentes reutilizáveis, bem estruturados e com responsabilidades únicas.",
  },
  {
    icon: "🔍",
    label: "Code review",
    prompt:
      "Faça uma revisão completa do código identificando problemas de qualidade, segurança, performance e sugerindo melhorias.",
  },
];

const InteractiveWidget = () => {
  const [screen, setScreen] = useState<"login" | "chat" | "error">("chat");
  const [plan, setPlan] = useState<"PRO" | "BASIC" | "PACK">("PRO");
  const [errorType, setErrorType] = useState<"expired" | "duplicate" | "credits">("expired");
  const [minimized, setMinimized] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [layoutMode, setLayoutMode] = useState<"floating" | "sidebar">("floating");
  const [thinkMode, setThinkMode] = useState(false);
  const [captureText, setCaptureText] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [command, setCommand] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [licenseKey, setLicenseKey] = useState("");
  const [logMessage, setLogMessage] = useState<{ text: string; type: "success" | "warning" | "error" | "info" } | null>(
    null,
  );
  const [sending, setSending] = useState(false);
  const [creditsUsed, setCreditsUsed] = useState(32);
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const hasFiles = attachedFiles.length > 0;
  const creditsTotal = 50;

  // Cleanup log message
  useEffect(() => {
    if (logMessage) {
      const timer = setTimeout(() => setLogMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [logMessage]);

  const handleActivate = useCallback(() => {
    if (!licenseKey.trim()) {
      setLogMessage({ text: "Insira uma chave válida.", type: "warning" });
      return;
    }
    setLogMessage({ text: "Validando licença...", type: "info" });
    setTimeout(() => {
      const key = licenseKey.toUpperCase();
      if (key.startsWith("PRO")) setPlan("PRO");
      else if (key.startsWith("BASIC")) setPlan("BASIC");
      else if (key.startsWith("PACK") || key.startsWith("PAKC")) setPlan("PACK");
      else setPlan("PRO");

      setScreen("chat");
      setLogMessage({ text: "Licença ativada com sucesso!", type: "success" });
    }, 800);
  }, [licenseKey]);

  const handleSend = useCallback(() => {
    if ((!command.trim() && !hasFiles) || sending) return;
    setSending(true);
    setLogMessage({ text: "Processando comando...", type: "info" });

    setTimeout(() => {
      if (plan === "PACK") {
        const newUsed = creditsUsed + 1;
        if (newUsed >= creditsTotal) {
          setCreditsUsed(creditsTotal);
          setErrorType("credits");
          setScreen("error");
          setLogMessage({ text: "Créditos esgotados!", type: "error" });
        } else {
          setCreditsUsed(newUsed);
          setLogMessage({ text: "Comando processado!", type: "success" });
        }
      } else {
        setLogMessage({ text: "Comando processado!", type: "success" });
      }
      setCommand("");
      setThinkMode(false);
      setCaptureText(false);
      setAttachedFiles([]);
      setSending(false);
    }, 1200);
  }, [command, sending, plan, creditsUsed, creditsTotal, hasFiles]);

  const handleLogout = useCallback(() => {
    setScreen("login");
    setLicenseKey("");
    setCommand("");
    setLogMessage(null);
    setCreditsUsed(32);
    setThinkMode(false);
    setCaptureText(false);
    setAttachedFiles([]);
  }, []);

  const handleSelectTemplate = useCallback((text: string) => {
    setCommand(text);
  }, []);

  const isBasic = plan === "BASIC";
  const isPack = plan === "PACK";
  const creditPct = Math.min((creditsUsed / creditsTotal) * 100, 100);

  return (
    <>
      {minimized ? (
        <motion.button
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setMinimized(false)}
          className="w-14 h-14 rounded-full shadow-2xl border border-slate-200/50 bg-white/90 flex items-center justify-center cursor-pointer hover:shadow-indigo-500/20 hover:border-indigo-300 transition-all duration-300"
          title="Abrir Nexus Pro"
          aria-label="Abrir Nexus Pro"
        >
          <img src={nexusIcon} alt="Nexus Pro" className="w-9 h-9 rounded-full" />
        </motion.button>
      ) : (
        <motion.div
          layout
          initial={false}
          className={cn(
            "relative flex flex-col overflow-hidden transition-all duration-500",
            "rounded-[2rem] border shadow-2xl",
            darkMode
              ? "bg-slate-950/90 border-slate-800 text-slate-100"
              : "bg-white/90 border-slate-200 text-slate-900",
            "w-[360px] max-h-[700px]",
          )}
          role="region"
          aria-label="Nexus Pro Extension Preview"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 shrink-0 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
                <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping opacity-50" />
              </div>
              <span className="text-sm font-bold tracking-tight">Nexus Pro</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={cn(
                  "p-1.5 rounded-lg transition-colors hover:bg-slate-100/10",
                  soundEnabled ? "text-indigo-400" : "text-slate-500",
                )}
                title={soundEnabled ? "Desativar sons" : "Ativar sons"}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                onClick={() => setLayoutMode(layoutMode === "floating" ? "sidebar" : "floating")}
                className={cn(
                  "p-1.5 rounded-lg transition-colors hover:bg-slate-100/10",
                  layoutMode === "sidebar" ? "text-indigo-400" : "text-slate-500",
                )}
                title={layoutMode === "floating" ? "Modo Sidebar" : "Modo Flutuante"}
              >
                {layoutMode === "sidebar" ? <PanelRight size={16} /> : <Move size={16} />}
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-1.5 rounded-lg transition-colors hover:bg-slate-100/10 text-slate-500"
                title={darkMode ? "Modo Claro" : "Modo Escuro"}
              >
                {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                className="p-1.5 rounded-lg transition-colors hover:bg-slate-100/10 text-slate-500"
                title="Configurações"
              >
                <Settings size={16} />
              </button>
              <button
                onClick={() => setMinimized(true)}
                className="p-1.5 rounded-lg transition-colors hover:bg-slate-100/10 text-slate-500"
                title="Minimizar"
              >
                <Minimize2 size={16} />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-5 overflow-y-auto custom-scrollbar flex flex-col gap-4"
            >
              {/* LOGIN SCREEN */}
              {screen === "login" && (
                <div className="flex flex-col gap-5 py-4">
                  <div className="text-center space-y-2">
                    <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto">
                      <Sparkles className="text-indigo-500" size={32} />
                    </div>
                    <h3 className="text-lg font-bold">Boas-vindas à Nexus</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Insira sua chave para ativar o poder total da Nexus Pro em seu navegador.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="relative group">
                      <input
                        className={cn(
                          "w-full px-4 py-3 bg-slate-100/5 border rounded-2xl text-sm transition-all outline-none",
                          darkMode
                            ? "border-slate-800 focus:border-indigo-500"
                            : "border-slate-200 focus:border-indigo-500",
                        )}
                        placeholder="Sua chave de licença..."
                        value={licenseKey}
                        onChange={(e) => setLicenseKey(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleActivate()}
                      />
                    </div>
                    <button
                      onClick={handleActivate}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98]"
                    >
                      Ativar Licença
                    </button>
                    <button className="w-full py-3 bg-slate-500/10 hover:bg-slate-500/20 border border-slate-500/20 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2">
                      <HelpCircle size={18} />
                      Obter chave de acesso
                    </button>
                  </div>

                  <a
                    href="#"
                    className="text-[11px] font-medium text-center text-slate-500 hover:text-indigo-400 transition-colors flex items-center justify-center gap-1"
                  >
                    <span>🎬</span> Ver tutorial de configuração
                  </a>
                </div>
              )}

              {/* CHAT SCREEN */}
              {screen === "chat" && (
                <div className="flex flex-col gap-4">
                  {/* User Info Card */}
                  <div
                    className={cn(
                      "p-3 rounded-2xl border flex flex-col gap-3",
                      darkMode ? "bg-slate-900/50 border-slate-800" : "bg-slate-50 border-slate-100",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold">
                          U1
                        </div>
                        <div>
                          <div className="text-xs font-bold">User001</div>
                          <div className="flex items-center gap-1.5 text-[9px]">
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-white font-black uppercase text-[8px]",
                                PLANS[plan].color,
                              )}
                            >
                              {plan}
                            </span>
                            <span className="text-slate-400 font-mono">e6d6fb...</span>
                            <CheckCircle2 size={10} className="text-emerald-500" />
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={handleLogout}
                        className="p-2 rounded-xl hover:bg-red-500/10 text-red-400 transition-colors"
                        title="Sair"
                      >
                        <LogOut size={16} />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <div className="flex items-center gap-1">
                          <Clock size={10} />
                          Expira em 59:46
                        </div>
                        <span>99%</span>
                      </div>
                      <div className="h-1 bg-slate-200/20 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: "99%" }}
                          className="h-full bg-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {isPack && (
                    <div
                      className={cn(
                        "p-3 rounded-2xl border space-y-2",
                        darkMode ? "bg-amber-500/5 border-amber-500/20" : "bg-amber-50 border-amber-100",
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <div className="flex items-center gap-1.5 text-amber-500">
                          <Zap size={14} />
                          Créditos Disponíveis
                        </div>
                        <span className="text-slate-500">
                          {creditsUsed} / {creditsTotal}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200/20 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${creditPct}%` }}
                          className={cn(
                            "h-full transition-all duration-1000",
                            creditPct > 90 ? "bg-red-500" : creditPct > 70 ? "bg-amber-500" : "bg-indigo-500",
                          )}
                        />
                      </div>
                    </div>
                  )}

                  {/* Input Area */}
                  <div className="relative flex flex-col gap-3">
                    <textarea
                      className={cn(
                        "w-full p-4 rounded-2xl text-sm transition-all outline-none resize-none min-h-[120px]",
                        darkMode
                          ? "bg-slate-900 border-slate-800 focus:border-indigo-500"
                          : "bg-slate-50 border-slate-200 focus:border-indigo-500",
                      )}
                      placeholder="Qual sua dúvida hoje? Digite seu comando..."
                      value={command}
                      onChange={(e) => setCommand(e.target.value)}
                    />

                    {/* Action Icons */}
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-slate-500/10 p-1 rounded-xl">
                        {!isBasic && (
                          <>
                            <ActionIcon
                              icon={<Paperclip size={18} />}
                              title="Anexar arquivo"
                              onClick={() =>
                                setAttachedFiles(
                                  hasFiles
                                    ? []
                                    : [
                                        "image-01.png",
                                        "screenshot-final.png",
                                        "dados-relatorio.pdf",
                                        "captura-tela.png",
                                      ],
                                )
                              }
                              active={!!hasFiles}
                            />
                            <ActionIcon
                              icon={isVoiceRecording ? <Square size={16} /> : <Mic size={18} />}
                              title="Voz para texto"
                              onClick={() => setIsVoiceRecording(!isVoiceRecording)}
                              recording={isVoiceRecording}
                            />
                            <ActionIcon
                              icon={<Target size={18} />}
                              title="Capturar tela"
                              onClick={() => setCaptureText(!captureText)}
                              active={captureText}
                            />
                            <ActionIcon
                              icon={<MessageSquare size={18} />}
                              title="Modo Pensar"
                              onClick={() => setThinkMode(!thinkMode)}
                              active={thinkMode}
                            />
                            <ActionIcon
                              icon={<RefreshCw size={18} />}
                              title="Limpar conversa"
                              onClick={() => {
                                setCommand("");
                                setAttachedFiles([]);
                              }}
                            />
                          </>
                        )}
                      </div>
                      <button
                        onClick={handleSend}
                        disabled={sending || (!command.trim() && !hasFiles)}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all active:scale-95 shadow-lg",
                          sending || (!command.trim() && !hasFiles)
                            ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                            : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20",
                        )}
                      >
                        {sending ? <RefreshCw className="animate-spin" size={18} /> : <Send size={18} />}
                        <span className="text-sm">{sending ? "Enviando..." : "Enviar"}</span>
                      </button>
                    </div>

                    {/* Attached files list */}
                    {hasFiles && (
                      <div className="flex flex-col gap-1">
                        {attachedFiles.map((file, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className={cn(
                              "flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px]",
                              darkMode ? "bg-slate-800/50" : "bg-slate-50",
                            )}
                          >
                            <FileText size={12} className="text-indigo-500 shrink-0" />
                            <span className="truncate flex-1" title={file}>
                              {file.length > 22 ? file.slice(0, 18) + "..." + file.slice(file.lastIndexOf(".")) : file}
                            </span>
                            <button
                              onClick={() => setAttachedFiles((prev) => prev.filter((_, idx) => idx !== i))}
                              className="text-slate-400 hover:text-red-400 transition-colors shrink-0"
                            >
                              <X size={12} />
                            </button>
                          </motion.div>
                        ))}
                        <div className="flex items-center gap-1.5 text-[10px] text-emerald-500 font-bold mt-0.5 px-1">
                          <CheckCircle2 size={10} />
                          {attachedFiles.length} arquivo(s) anexado(s)
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Shortcuts */}
                  {!isBasic && (
                    <div className="space-y-2.5 mt-2">
                      <button
                        onClick={() => setShowSuggestions(!showSuggestions)}
                        className="w-full flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-300 transition-colors group"
                      >
                        <div className="flex items-center gap-2">
                          <Sparkles size={12} className="group-hover:text-indigo-400 transition-colors" />
                          Sugestões Rápidas
                        </div>
                        <motion.div
                          animate={{ rotate: showSuggestions ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown size={14} />
                        </motion.div>
                      </button>
                      
                      <AnimatePresence>
                        {showSuggestions && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="grid grid-cols-3 gap-2 py-1">
                              {promptTemplates.map((t, i) => (
                                <button
                                  key={i}
                                  onClick={() => handleSelectTemplate(t.prompt)}
                                  className={cn(
                                    "px-2 py-2 rounded-xl text-[10px] font-bold transition-all border text-center leading-tight truncate",
                                    darkMode
                                      ? "bg-slate-900 border-slate-800 hover:border-indigo-500 text-slate-300"
                                      : "bg-white border-slate-200 hover:border-indigo-500 text-slate-600",
                                  )}
                                  title={t.prompt}
                                >
                                  {t.icon} {t.label}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              )}

              {/* ERROR SCREEN */}
              {screen === "error" && (
                <div className="flex flex-col gap-6 py-4 items-center text-center">
                  <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center text-red-500">
                    <AlertCircle size={40} />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold">Opa, algo deu errado</h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-[240px]">
                      {errorType === "expired" &&
                        "Sua sessão expirou por inatividade. Faça login novamente para continuar."}
                      {errorType === "duplicate" && "Sua conta está sendo usada em outro dispositivo."}
                      {errorType === "credits" && "Você atingiu o limite de créditos do seu plano PACK."}
                    </p>
                  </div>
                  <div className="w-full flex flex-col gap-3">
                    <button
                      onClick={handleLogout}
                      className="w-full py-3 bg-slate-950 text-white rounded-2xl text-sm font-bold active:scale-95 transition-transform"
                    >
                      Voltar para Login
                    </button>
                    <button className="w-full py-3 bg-white border border-slate-200 text-slate-900 rounded-2xl text-sm font-bold">
                      Suporte Nexus
                    </button>
                  </div>
                </div>
              )}

              {/* Logs / Feedback */}
              <AnimatePresence>
                {logMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className={cn(
                      "mt-auto flex items-center gap-2 p-3 rounded-2xl text-[11px] font-bold",
                      logMessage.type === "success" &&
                        "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
                      logMessage.type === "error" && "bg-red-500/10 text-red-500 border border-red-500/20",
                      logMessage.type === "warning" && "bg-amber-500/10 text-amber-500 border border-amber-500/20",
                      logMessage.type === "info" && "bg-indigo-500/10 text-indigo-500 border border-indigo-500/20",
                    )}
                  >
                    {logMessage.type === "success" && <CheckCircle2 size={14} />}
                    {logMessage.type === "error" && <AlertCircle size={14} />}
                    {logMessage.type === "warning" && <AlertCircle size={14} />}
                    {logMessage.type === "info" && <RefreshCw size={14} className="animate-spin" />}
                    {logMessage.text}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Remove badge button */}
              {screen === "chat" && !isBasic && (
                <button className="w-full py-2 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 text-emerald-500/70 hover:text-emerald-500 rounded-xl text-[11px] font-medium transition-all flex items-center justify-center gap-2 active:scale-[0.98]">
                  <ShieldOff size={14} />
                  Remover marca d'água Lovable
                </button>
              )}

              <div className="mt-auto pt-4 border-t border-white/5 flex justify-center">
                <a
                  href="#"
                  className="text-[10px] font-bold text-slate-400 hover:text-indigo-500 transition-colors flex items-center gap-1 uppercase tracking-widest"
                >
                  <HelpCircle size={12} />
                  Suporte
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
};

const ActionIcon = ({ icon, title, onClick, active = false, recording = false }: any) => (
  <button
    onClick={onClick}
    title={title}
    className={cn(
      "w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-300",
      active
        ? "bg-indigo-600 text-white"
        : recording
          ? "bg-red-500 text-white animate-pulse"
          : "hover:bg-indigo-500/10 text-slate-500 hover:text-indigo-500",
    )}
  >
    {icon}
  </button>
);

const ExtensionPreview = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setRotation({ x: y * -8, y: x * 8 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    setRotation({ x: 0, y: 0 });
  }, []);

  return (
    <div className="py-12 px-4 flex items-center justify-center overflow-hidden">
      <div
        ref={containerRef}
        className="relative perspective-1000"
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          animate={{
            rotateX: rotation.x,
            rotateY: rotation.y,
            scale: isHovering ? 1.02 : 1,
          }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30,
            mass: 0.5,
          }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative"
        >
          <InteractiveWidget />
        </motion.div>
      </div>
    </div>
  );
};

export default ExtensionPreview;
