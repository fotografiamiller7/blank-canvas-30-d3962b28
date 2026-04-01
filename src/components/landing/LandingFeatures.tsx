import React from "react";
import { CreditCard, FileText, BarChart3, Bell, Brain, Download } from "lucide-react";

const features = [
  { 
    icon: CreditCard, 
    title: "Seus créditos ficam intactos", 
    description: "Normalmente, cada mensagem no Lovable gasta créditos. Com o Nexus, o contador fica zerado — você usa sem gastar nada." 
  },
  { 
    icon: FileText, 
    title: "Prompts prontos que funcionam", 
    description: "Não precisa pensar no que escrever. Use nossos templates testados e tenha resultado de primeira, sem tentativa e erro." 
  },
  { 
    icon: BarChart3, 
    title: "Veja quanto você economizou", 
    description: "Um painel mostra em tempo real quantos créditos você deixou de gastar. Assim você vê o valor na prática." 
  },
  { 
    icon: Bell, 
    title: "Avisa quando o projeto fica pronto", 
    description: "Não precisa ficar olhando a tela esperando. A extensão te avisa com um alerta quando o comando terminar." 
  },
  { 
    icon: Brain, 
    title: "IA mais inteligente, automática", 
    description: "O \"modo pensar\" é ativado sozinho. Isso faz a IA dar respostas melhores sem você precisar configurar nada." 
  },
  { 
    icon: Download, 
    title: "Instala em 2 minutos", 
    description: "Baixou, instalou, ativou. É simples assim. Não precisa de conhecimento técnico nem configuração complicada." 
  },
];

const LandingFeatures = React.forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref}>
    <section id="features-section" className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground mb-3">
            Por que mais de 2.000 pessoas já usam o Nexus
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Cada funcionalidade foi pensada para resolver um problema real de quem usa o Lovable no dia a dia.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div key={f.title} className="group rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-md">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-bold text-foreground mb-2 text-base">{f.title}</h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  </div>
));

LandingFeatures.displayName = "LandingFeatures";
export default LandingFeatures;
