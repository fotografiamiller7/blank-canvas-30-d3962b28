import { useState, useRef, useEffect, useCallback } from "react";
import { Headset, X, Send, Minus, Volume2, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  content: string;
  sender: "user" | "agent";
  timestamp: Date;
  audioUrl?: string;
}

const KNOWLEDGE_BASE: { keywords: string[]; response: string | ((name: string) => string); audioUrl?: string }[] = [
  {
    keywords: ["humano", "pessoa real", "atendente", "falar com", "whatsapp", "zap", "whats", "pessoa", "alguém", "alguem", "real"],
    response: (name) =>
      `Claro, ${name}! Nosso time está disponível das 10h às 22h (segunda a sexta) pelo WhatsApp: wa.me/5511993662905 📱\n\nÉ só mandar uma mensagem que um atendente vai te responder!`,
  },
  {
    keywords: ["alexa", "quem é você", "quem e voce", "qual seu nome", "qual o seu nome"],
    response: (name) =>
      `${name}, eu sou a Alexa! 🤖 Sou a assistente virtual da Nexus Pro. Estou aqui para tirar todas as suas dúvidas sobre a extensão, planos, instalação e tudo mais! Se precisar de algo mais específico, posso te encaminhar para nosso time humano pelo WhatsApp 😊`,
  },
  {
    keywords: ["suporte", "ajuda", "problema", "erro", "bug", "não funciona", "nao funciona", "contato", "não consigo", "nao consigo", "travou", "parou", "quebrou", "deu erro"],
    response: (name) =>
      `${name}, sinto muito por isso! 😔\n\nNosso suporte funciona das 10h às 22h (segunda a sexta). Você pode:\n\n• Falar pelo WhatsApp: wa.me/5511993662905\n• Abrir um ticket no painel (após login)\n\nNosso time vai te ajudar a resolver! 💪`,
  },
  {
    keywords: ["premium", "pro", "diferença", "diferenca", "basico", "básico"],
    response:
      "As principais diferenças entre os planos:\n\n⚡ Premium — Pagamento único com chat ilimitado. Inclui Chat e Atalhos Rápidos.\n💎 PRO — Pagamento único com TUDO ilimitado: Chat, Atalhos Rápidos, Modo Pensar, Captura de Texto, Upload de Arquivos, Digitação por Voz e Reescrever Prompt.\n\nO PRO é o mais completo e recomendado! 🏆",
  },
  {
    keywords: ["token", "chave", "ativar", "ativação", "ativacao", "licença", "licenca"],
    response:
      "Após o pagamento, seu token é ativado automaticamente! 🔑\n\nEle aparece no painel do dashboard. Basta copiar a chave e colar na extensão para começar a usar.\n\nImportante: os tokens Premium e PRO não expiram — uma vez comprados, são seus para sempre com uso ilimitado!",
  },
  {
    keywords: ["teste", "grátis", "gratis", "free", "experimentar", "testar"],
    response:
      "Sim! Oferecemos um token de teste totalmente grátis com 60 minutos de uso ilimitado e acesso a TODAS as funcionalidades (Chat, Modo Pensar, Captura de Texto, Upload, Voz e mais)! 🎉\n\nO tempo começa a contar no primeiro comando. É limitado a 1 por conta. Basta criar sua conta e ativar o token de teste no painel.",
  },
  {
    keywords: ["preço", "preco", "valor", "quanto custa", "plano", "planos", "mensalidade", "custo"],
    response: (name) =>
      `${name}, preparei um áudio explicando todos os nossos pacotes e preços! Dá uma ouvida 🎧`,
    audioUrl: "/audio/alexa-pacotes.mp3",
  },
  {
    keywords: ["instalar", "instalação", "instalacao", "download", "baixar", "como instala", "não consigo instalar", "nao consigo instalar", "dificuldade", "ajuda instalar"],
    response:
      "Preparei um áudio explicando o passo a passo da instalação! Dá uma ouvida 🎧\n\nSe ainda ficar com dúvida, me chama aqui! 😊",
    audioUrl: "/audio/alexa-instalacao.mp3",
  },
  {
    keywords: ["pix", "cartão", "cartao", "pagamento", "pagar", "boleto", "comprar"],
    response:
      "Aceitamos as seguintes formas de pagamento:\n\n💳 Cartão de crédito — Visa, Mastercard, Elo\n🏦 PIX — Pagamento instantâneo com QR Code\n\nTodos os pagamentos são únicos (sem recorrência). O PIX é aprovado em segundos! ⚡",
  },
  {
    keywords: ["afiliado", "indicar", "indicação", "indicacao", "comissão", "comissao", "ganhar dinheiro", "revender"],
    response: (name) =>
      `${name}, preparei um áudio explicando tudo sobre nosso programa de afiliados! Dá uma ouvida 🎧`,
    audioUrl: "/audio/alexa-afiliados.mp3",
  },
  {
    keywords: ["modo pensar", "thinking", "raciocinio", "raciocínio", "pensar"],
    response:
      "O Modo Pensar é um recurso exclusivo dos planos PRO e Pacote! 🧠\n\nEle ativa o raciocínio avançado da IA automaticamente, gerando respostas mais inteligentes e completas sem você precisar lembrar de ativar. É como ter uma IA que \"pensa antes de responder\"!",
  },
  {
    keywords: ["captura", "copiar pagina", "copiar página", "extrair"],
    response:
      "A Captura de Texto permite extrair texto de qualquer página da web direto no seu navegador! 📋\n\nÉ um recurso exclusivo dos planos PRO e Pacote. Muito útil para coletar informações rapidamente sem precisar copiar manualmente.",
  },
  {
    keywords: ["voz", "microfone", "ditar", "digitação por voz", "digitacao por voz"],
    response:
      "A Digitação por Voz permite que você dite seus prompts em vez de digitar! 🎙️\n\nDisponível nos planos PRO e Pacote. É perfeito para quem quer mais agilidade ou prefere falar em vez de escrever.",
  },
  {
    keywords: ["reescrever", "melhorar prompt", "reformular"],
    response:
      "O recurso Reescrever Prompt usa IA para melhorar automaticamente seus prompts antes de enviá-los! ✨\n\nDisponível nos planos PRO e Pacote. Ele reformula suas instruções para que a IA do Lovable entenda melhor e entregue resultados superiores.",
  },
  {
    keywords: ["upload", "arquivo", "foto", "enviar arquivo"],
    response:
      "O Upload de Arquivos permite enviar imagens e arquivos diretamente pelo chat da extensão! 📎\n\nDisponível nos planos PRO e Pacote. Muito útil para compartilhar referências visuais, screenshots e documentos com a IA.",
  },
  {
    keywords: ["atalho", "atalhos", "rapido", "rápido", "shortcut", "template"],
    response:
      "Os Atalhos Rápidos são templates de prompts prontos que já funcionam! ⚡\n\nDisponíveis em todos os planos (incluindo o grátis). Pare de desperdiçar tentativas — use templates testados que entregam resultado de primeira.",
  },
  {
    keywords: ["navegador", "chrome", "edge", "brave", "opera", "vivaldi", "firefox", "safari", "compatível", "compativel"],
    response:
      "A extensão é compatível com navegadores baseados em Chromium:\n\n✅ Google Chrome\n✅ Microsoft Edge\n✅ Brave\n✅ Opera\n✅ Vivaldi\n\n❌ Firefox e Safari não são suportados.",
  },
  {
    keywords: ["nexus", "extensão", "extensao", "o que é", "o que e", "como funciona", "sobre"],
    response: (name) =>
      `${name}, preparei um áudio explicando tudo sobre a Nexus Pro! Dá uma ouvida 🎧`,
    audioUrl: "/audio/alexa-nexus-intro.mp3",
  },
  {
    keywords: ["credito", "crédito", "créditos", "creditos", "economizar", "economia", "gastar"],
    response: (name) =>
      `${name}, essa é a maior vantagem da Nexus! 💰\n\nCada prompt no Lovable consome créditos da sua conta. Com a Nexus, o contador fica zerado — seus créditos ficam intactos!\n\nVocê acompanha em tempo real quanto economizou no painel da extensão.`,
  },
  {
    keywords: ["garantia", "reembolso", "devolver", "devolução", "devolucao", "arrependimento"],
    response:
      "Oferecemos garantia de 15 dias! 🛡️\n\nSe a extensão não funcionar como esperado ou se você não sentir que economizou mais do que pagou, devolvemos cada centavo — sem burocracia.\n\nBasta solicitar o reembolso pelo chat de suporte (funciona das 10h às 22h, segunda a sexta).",
  },
  {
    keywords: ["seguro", "segurança", "seguranca", "confiável", "confiavel", "golpe", "fraude", "virus", "vírus"],
    response:
      "A Nexus é 100% segura! ✅\n\n🔒 Não armazenamos senhas ou dados sensíveis\n🛡️ A extensão funciona apenas no Lovable\n💰 Garantia de 15 dias com reembolso total\n👥 +2.000 usuários já utilizam\n\nVocê pode usar com total tranquilidade!",
  },
  {
    keywords: ["lovable", "projeto", "projetos"],
    response:
      "A Nexus funciona diretamente no Lovable! Ela intercepta o envio de comandos e usa seus próprios recursos, fazendo com que seus créditos do Lovable fiquem intactos. ⚙️\n\nImportante: é necessário ter pelo menos 1 crédito na conta do Lovable e enviar comandos exclusivamente pela extensão (não use o chat nativo).",
  },
  {
    keywords: ["comando", "comandos", "quantos", "limite", "ilimitado"],
    response:
      "Depende do seu plano:\n\n🆓 Grátis — 60 minutos de uso ilimitado (todas as funções)\n⚡ Premium — Ilimitado (apenas Chat e Atalhos)\n💎 PRO — Ilimitado (todas as funções)\n📦 Pacote — Quantidade fixa com todas as funções PRO\n\nOs tokens Premium e PRO nunca expiram! ♾️",
  },
  {
    keywords: ["expira", "expirar", "validade", "vencimento", "vence", "permanente", "para sempre"],
    response:
      "Ótima pergunta! Os tokens Premium e PRO NÃO expiram — são permanentes com uso ilimitado! ♾️\n\nO token de teste gratuito tem limite de 60 minutos (contados a partir do primeiro comando). Uma vez que você compra um Premium ou PRO, é seu para sempre.",
  },
  {
    keywords: ["loja", "chrome web store", "web store", "store", "por que não está na loja"],
    response:
      "A extensão não está nas lojas oficiais (Chrome Web Store, Edge Add-ons) por dois motivos:\n\n1️⃣ A natureza da extensão dificulta a aprovação\n2️⃣ Disponibilizar nas lojas exigiria código aberto, possibilitando pirataria e cópias\n\nPor isso optamos pela distribuição direta — mais segura e exclusiva! 🔒",
  },
  {
    keywords: ["saldo zero", "zero credito", "zero crédito", "sem credito", "sem crédito", "conta zerada"],
    response:
      "Essa é uma limitação do próprio Lovable — ele não permite enviar comandos em contas com saldo ZERO. ⚠️\n\nPara a extensão funcionar, você precisa ter pelo menos 1 crédito na conta do Lovable. Além disso, envie comandos apenas pela extensão, nunca pelo chat nativo do Lovable.",
  },
  {
    keywords: ["pack", "pacote", "pacotes", "avulso"],
    response: (name) =>
      `${name}, os Pacotes de Créditos são ótimos para quem quer todas as funcionalidades PRO sem compromisso ilimitado! 📦\n\nCada pacote tem uma quantidade fixa de créditos e inclui TODOS os recursos: Chat, Modo Pensar, Captura de Texto, Upload, Voz e Reescrever Prompt.\n\nConfira as opções na seção de preços!`,
  },
  {
    keywords: ["conta", "cadastro", "registrar", "criar conta", "login", "entrar", "acessar"],
    response:
      "Para criar sua conta é super simples! 📝\n\n1️⃣ Acesse nosso site e clique em \"Criar Conta\"\n2️⃣ Preencha seus dados (use dados reais para garantir suporte futuro)\n3️⃣ Verifique seu telefone com o código OTP\n4️⃣ Pronto! Você já pode ativar seu token de teste grátis.\n\nDica: não use e-mails temporários! 😉",
  },
  {
    keywords: ["funcionalidade", "funcionalidades", "recurso", "recursos", "feature", "features"],
    response:
      "A Nexus Pro oferece diversas funcionalidades:\n\n💬 Chat com IA\n⚡ Atalhos Rápidos (templates prontos)\n🧠 Modo Pensar (raciocínio avançado)\n📋 Captura de Texto de páginas\n📎 Upload de Arquivos\n🎙️ Digitação por Voz\n✨ Reescrever Prompt com IA\n📊 Painel de economia de créditos\n🔔 Alertas sonoros e visuais\n\nTudo direto no navegador!",
  },
  {
    keywords: ["atualização", "atualizacao", "atualizar", "versão", "versao", "update", "nova versão"],
    response:
      "As atualizações da extensão são frequentes! 🔄\n\nSempre que lançamos uma nova versão, você recebe uma notificação. Para atualizar, basta baixar a nova versão no painel e substituir a pasta anterior.\n\nFique de olho nas notificações por WhatsApp e e-mail para não perder nenhuma novidade!",
  },
];

const FALLBACK_RESPONSES = [
  (name: string) =>
    `${name}, essa é uma ótima pergunta! Para te dar a melhor resposta, recomendo falar com nosso time pelo WhatsApp: wa.me/5511993662905 📱`,
  () =>
    "Hmm, não tenho certeza sobre isso. Nosso time no WhatsApp pode te ajudar melhor: wa.me/5511993662905 😊",
  (name: string) =>
    `${name}, para essa dúvida específica, nosso suporte especializado pode te atender melhor! Entre em contato pelo WhatsApp: wa.me/5511993662905`,
];

const GREETING_MESSAGES = [
  (name: string) => `Olá, ${name}! 👋 Seja bem-vindo(a) ao suporte da Nexus! Antes de tudo, ouça esse áudio onde eu explico tudo sobre a extensão 🎧`,
  (name: string) => `Oi, ${name}! 😊 Que bom ter você aqui! Preparei um áudio explicando como a Nexus funciona, dá uma ouvida 🎧`,
  (name: string) => `Bem-vindo(a), ${name}! 🎉 Para começar, ouça esse áudio rápido onde eu explico tudo sobre a Nexus 🎧`,
];

const ALEXA_AUDIO_URL = "/audio/alexa-nexus-intro.mp3";
const ALEXA_INSTALL_AUDIO_URL = "/audio/alexa-instalacao.mp3";

function findResponse(message: string, userName: string): { text: string; audioUrl?: string } {
  const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  for (const entry of KNOWLEDGE_BASE) {
    const matched = entry.keywords.some((kw) => normalized.includes(kw));
    if (matched) {
      const text = typeof entry.response === "function" ? entry.response(userName) : entry.response;
      return { text, audioUrl: entry.audioUrl };
    }
  }

  const fallback = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
  return { text: fallback(userName) };
}

function randomDelay() {
  return 1500 + Math.random() * 2500;
}

const TypingIndicator = () => (
  <div className="flex items-center gap-2 px-4 py-2">
    <Avatar className="h-7 w-7">
      <AvatarFallback className="bg-primary text-primary-foreground text-xs">A</AvatarFallback>
    </Avatar>
    <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5 flex items-center gap-1">
      <span className="text-xs text-muted-foreground mr-1">Alexa está digitando</span>
      <span className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce"
            style={{ animationDelay: `${i * 0.2}s`, animationDuration: "0.8s" }}
          />
        ))}
      </span>
    </div>
  </div>
);

const AudioPlayer = ({ src }: { src: string }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex items-center gap-2 bg-primary/10 rounded-xl px-3 py-2 mt-1.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
        onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
      />
      <button
        onClick={toggle}
        className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 hover:bg-primary/90 transition-colors"
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <div className="h-1.5 bg-primary/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-200"
            style={{ width: duration ? `${(progress / duration) * 100}%` : "0%" }}
          />
        </div>
        <div className="flex justify-between mt-0.5">
          <span className="text-[10px] text-muted-foreground">{formatTime(progress)}</span>
          <span className="text-[10px] text-muted-foreground">{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};

const SupportChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const INITIAL_SUGGESTIONS = [
    "Como funciona a extensão?",
    "Quais são os valores?",
    "Como instalar?",
    "Como funciona o sistema de afiliados?",
  ];

  const CONTEXTUAL_SUGGESTIONS: Record<string, string[]> = {
    extensao: ["Quais são os valores?", "Como instalar?", "É seguro usar?", "Quais funcionalidades tem?"],
    valores: ["Qual a diferença entre Premium e PRO?", "Tem teste grátis?", "Quais formas de pagamento?", "Como funciona o sistema de afiliados?"],
    instalacao: ["Como funciona a extensão?", "Quais são os valores?", "Quais navegadores são compatíveis?", "Preciso de créditos no Lovable?"],
    afiliados: ["Quais são os valores?", "Como funciona a extensão?", "Como criar minha conta?", "Tem teste grátis?"],
    planos: ["Quais são os valores?", "Tem teste grátis?", "Quais formas de pagamento?", "Como instalar?"],
    teste: ["Quais são os valores?", "Como instalar?", "Quais funcionalidades tem?", "Como funciona a extensão?"],
    pagamento: ["Quais são os valores?", "Tem teste grátis?", "É seguro usar?", "Como instalar?"],
    seguranca: ["Como funciona a extensão?", "Quais são os valores?", "Tem garantia?", "Como instalar?"],
    garantia: ["Quais são os valores?", "Como funciona a extensão?", "Quais formas de pagamento?", "É seguro usar?"],
    funcionalidades: ["Qual a diferença entre Premium e PRO?", "Quais são os valores?", "Tem teste grátis?", "Como instalar?"],
    navegador: ["Como instalar?", "Como funciona a extensão?", "Quais são os valores?"],
    conta: ["Tem teste grátis?", "Como instalar?", "Quais são os valores?", "Como funciona a extensão?"],
    suporte: ["Como funciona a extensão?", "Quais são os valores?", "Como instalar?"],
    fallback: ["Como funciona a extensão?", "Quais são os valores?", "Como instalar?", "Como funciona o sistema de afiliados?"],
  };

  const getContextualSuggestions = useCallback((userMessage: string): string[] => {
    const normalized = userMessage.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const topicMap: [string[], string][] = [
      [["extensao", "nexus", "como funciona", "o que e", "sobre"], "extensao"],
      [["preco", "valor", "quanto custa", "plano", "planos", "mensalidade", "pacote"], "valores"],
      [["instalar", "instalacao", "download", "baixar"], "instalacao"],
      [["afiliado", "indicar", "indicacao", "comissao", "ganhar dinheiro", "revender"], "afiliados"],
      [["premium", "pro", "diferenca", "basico"], "planos"],
      [["teste", "gratis", "free", "experimentar", "testar"], "teste"],
      [["pix", "cartao", "pagamento", "pagar", "comprar"], "pagamento"],
      [["seguro", "seguranca", "confiavel", "golpe", "virus"], "seguranca"],
      [["garantia", "reembolso", "devolver"], "garantia"],
      [["funcionalidade", "recurso", "feature"], "funcionalidades"],
      [["navegador", "chrome", "edge", "brave", "compativel"], "navegador"],
      [["conta", "cadastro", "registrar", "login", "entrar"], "conta"],
      [["suporte", "ajuda", "problema", "erro", "bug", "contato"], "suporte"],
    ];
    for (const [keywords, topic] of topicMap) {
      if (keywords.some(kw => normalized.includes(kw))) {
        return CONTEXTUAL_SUGGESTIONS[topic];
      }
    }
    return CONTEXTUAL_SUGGESTIONS.fallback;
  }, []);

  const [currentSuggestions, setCurrentSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 50);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  const addAgentMessage = useCallback(
    (content: string, audioUrl?: string) => {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), content, sender: "agent", timestamp: new Date(), audioUrl },
      ]);
      setHasNewMessage(true);
      scrollToBottom();
    },
    [scrollToBottom]
  );

  const handleStartChat = () => {
    const name = nameInput.trim();
    if (!name) return;
    setUserName(name);

    const greeting = GREETING_MESSAGES[Math.floor(Math.random() * GREETING_MESSAGES.length)];
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      addAgentMessage(greeting(name), ALEXA_AUDIO_URL);
      setCurrentSuggestions(INITIAL_SUGGESTIONS);
      setShowSuggestions(true);
    }, randomDelay());
  };

  const sendMessage = useCallback((text: string) => {
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      content: text,
      sender: "user",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    scrollToBottom();

    setIsTyping(true);
    setShowSuggestions(false);

    const result = findResponse(text, userName);
    const nextSuggestions = getContextualSuggestions(text);
    setTimeout(() => {
      setIsTyping(false);
      addAgentMessage(result.text, result.audioUrl);
      setCurrentSuggestions(nextSuggestions);
      setShowSuggestions(true);
    }, randomDelay());
  }, [userName, addAgentMessage, scrollToBottom, getContextualSuggestions]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isTyping) return;
    setInput("");
    sendMessage(text);
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (isTyping) return;
    sendMessage(suggestion);
  };

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    setHasNewMessage(false);
    setTimeout(() => inputRef.current?.focus(), 300);
  };

  return (
    <>
      {/* Chat Window */}
      <div
        className={cn(
          "fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[380px] max-h-[520px] bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 origin-bottom-right",
          isOpen ? "scale-100 opacity-100 pointer-events-auto" : "scale-90 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="bg-primary px-4 py-3 flex items-center gap-3 shrink-0">
          <Avatar className="h-9 w-9 border-2 border-primary-foreground/20">
            <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground text-sm font-semibold">
              A
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-primary-foreground font-semibold text-sm">Alexa — Suporte Nexus</p>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-primary-foreground/70 text-xs">Online agora</span>
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
              onClick={() => setIsOpen(false)}
            >
              <Minus className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
              onClick={() => {
                setIsOpen(false);
                setMessages([]);
                setUserName("");
                setNameInput("");
                setShowSuggestions(false);
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        {!userName ? (
          /* Name capture screen */
          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Headset className="w-8 h-8 text-primary" />
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-foreground">Olá! 👋</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Para começar, qual é o seu nome?
              </p>
            </div>
            <div className="flex gap-2 w-full">
              <Input
                ref={inputRef}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleStartChat()}
                placeholder="Seu nome..."
                maxLength={50}
                className="flex-1"
              />
              <Button onClick={handleStartChat} disabled={!nameInput.trim()} size="icon">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          /* Chat area */
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto py-3 space-y-3 min-h-0" style={{ maxHeight: 360 }}>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-end gap-2 px-4 animate-in fade-in slide-in-from-bottom-2 duration-300",
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.sender === "agent" && (
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs">A</AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      "max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line",
                      msg.sender === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm"
                    )}
                  >
                    {msg.content.split(/(https?:\/\/\S+|wa\.me\/\S+)/g).map((part, i) =>
                      /^(https?:\/\/|wa\.me\/)/.test(part) ? (
                        <a
                          key={i}
                          href={part.startsWith("http") ? part : `https://${part}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-medium break-all"
                        >
                          {part}
                        </a>
                      ) : (
                        <span key={i}>{part}</span>
                      )
                    )}
                    {msg.audioUrl && <AudioPlayer src={msg.audioUrl} />}
                  </div>
                </div>
              ))}

              {isTyping && <TypingIndicator />}
            </div>

            {/* Quick Suggestions */}
            {showSuggestions && !isTyping && (
              <div className="border-t border-border px-3 py-2 shrink-0">
                <p className="text-[10px] text-muted-foreground mb-1.5">Perguntas rápidas:</p>
                <div className="flex flex-wrap gap-1.5">
                  {currentSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-colors animate-in fade-in slide-in-from-bottom-1 duration-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border px-3 py-2.5 flex gap-2 shrink-0">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Digite sua mensagem..."
                maxLength={500}
                disabled={isTyping}
                className="flex-1"
              />
              <Button onClick={handleSend} disabled={!input.trim() || isTyping} size="icon">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Floating Button */}
      <button
        onClick={handleToggle}
        aria-label="Suporte ao vivo"
        className={cn(
          "fixed bottom-6 right-4 sm:right-6 z-50 w-14 h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-105",
          isOpen && "rotate-0"
        )}
      >
        {isOpen ? <X className="w-6 h-6" /> : <Headset className="w-6 h-6" />}
        {/* Online badge */}
        {!isOpen && (
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background animate-pulse" />
        )}
        {/* New message badge */}
        {!isOpen && hasNewMessage && (
          <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center animate-bounce">
            !
          </span>
        )}
      </button>
    </>
  );
};

export default SupportChat;
