import { memo } from "react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";

const DashboardFAQ = memo(() => {
  return (
    <section aria-labelledby="faq-heading" className="animate-fade-in">
      <Collapsible defaultOpen={true}>
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <CollapsibleTrigger className="group w-full px-4 sm:px-6 py-4 bg-secondary/40 flex items-center justify-between cursor-pointer hover:bg-secondary/60 transition-colors">
            <div className="text-left">
              <h2 id="faq-heading" className="text-sm font-semibold text-foreground flex items-center gap-2">
                <span aria-hidden="true">❓</span> Perguntas Frequentes
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-2.5 group-data-[state=open]:hidden">
                <span className="text-xs text-muted-foreground">Instalação, créditos, reembolso e mais — <span className="text-foreground font-medium">11 perguntas respondidas</span></span>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 flex-shrink-0 ml-3" />
          </CollapsibleTrigger>
          <CollapsibleContent>
        <div className="p-4 sm:p-6">
          <Accordion type="single" collapsible className="w-full text-left space-y-1">
            <AccordionItem value="q1" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">O que é o Nexus Pro?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                O Nexus Pro é uma <strong className="text-foreground">extensão que você instala no seu navegador</strong> (como o Chrome). 
                Ele permite que você use o Lovable <strong className="text-foreground">sem gastar seus créditos</strong>. 
                Além disso, traz funcionalidades extras como digitação por voz, modo pensar e captura de texto.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q2" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Como instalo a extensão?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                É bem simples, são só 3 passos:
                <ol className="list-decimal pl-5 mt-2 space-y-1.5">
                  <li><strong className="text-foreground">Baixe</strong> o arquivo ZIP clicando no botão de download</li>
                  <li><strong className="text-foreground">Extraia</strong> o ZIP (clique com o botão direito → "Extrair tudo")</li>
                  <li>No Chrome, vá em <strong className="text-foreground">chrome://extensions</strong>, ative o "Modo do desenvolvedor" e clique em "Carregar sem compactação" — selecione a pasta extraída</li>
                </ol>
                <p className="mt-2">Pronto! A extensão vai aparecer no canto do seu navegador. 🎉</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q3" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">O que são créditos? Como funcionam?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                Os créditos que você compra aqui são <strong className="text-foreground">exclusivos da extensão Nexus</strong> — não têm nada a ver com os créditos da sua conta Lovable. 
                Cada comando enviado pela extensão gasta <strong className="text-foreground">1 crédito Nexus</strong>, enquanto seus créditos do Lovable ficam intactos. 
                Por exemplo: se você comprou o pack de 150 créditos, pode enviar 150 comandos pela extensão. 
                Simples assim! E o melhor: <strong className="text-foreground">seus créditos nunca expiram</strong>.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q3b" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Os créditos que compro aqui são os mesmos do Lovable?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                <strong className="text-foreground">Não!</strong> São créditos completamente separados. 
                Os créditos comprados no Nexus servem <strong className="text-foreground">exclusivamente para a extensão</strong>. 
                Quando você envia um comando pela extensão, gasta 1 crédito Nexus e <strong className="text-foreground">preserva os créditos da sua conta Lovable</strong>. 
                É justamente essa a vantagem: economizar seus créditos do Lovable usando a extensão.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q4" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">O token de teste é grátis mesmo? O que ele inclui?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                Sim, é <strong className="text-foreground">100% grátis</strong>! Você recebe <strong className="text-foreground">30 créditos</strong> para 
                testar todas as funcionalidades da extensão sem pagar nada. 
                É limitado a 1 por conta, mas é o suficiente para você ver como funciona e decidir se vale a pena.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q5" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Todos os pacotes incluem todas as funcionalidades?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                <strong className="text-foreground">Sim!</strong> Não importa qual pacote você escolha — todos incluem 
                acesso completo a todas as funcionalidades: Chat, Modo Pensar, Captura de Texto, Upload de Arquivos, 
                Digitação por Voz e Reescrever Prompt. A única diferença entre os pacotes é a <strong className="text-foreground">quantidade de créditos</strong>.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q6" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Como funciona o programa de afiliados?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                É simples: você compartilha seu link de indicação e ganha recompensas quando alguém se cadastra ou compra através dele. 
                Você pode acompanhar tudo no <strong className="text-foreground">painel de afiliados</strong> dentro do seu dashboard.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q7" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Funciona em qualquer navegador?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                Funciona em todos os navegadores baseados no Chrome, como:
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li><strong className="text-foreground">Google Chrome</strong></li>
                  <li><strong className="text-foreground">Microsoft Edge</strong></li>
                  <li><strong className="text-foreground">Brave</strong></li>
                  <li><strong className="text-foreground">Opera</strong> e <strong className="text-foreground">Vivaldi</strong></li>
                </ul>
                <p className="mt-2">Não funciona no Firefox ou Safari.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q8" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">Por que a extensão não está na Chrome Web Store?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                Por questão de <strong className="text-foreground">segurança</strong>. Se publicássemos nas lojas oficiais, 
                o código ficaria exposto e qualquer pessoa poderia copiar ou piratear a extensão. 
                Por isso fazemos a distribuição direta — assim garantimos que você sempre recebe a versão original e protegida.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q8b" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">A extensão pede meu e-mail ou senha do Lovable?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                <strong className="text-foreground">Jamais!</strong> A extensão Nexus <strong className="text-foreground">nunca solicita seus dados de acesso</strong> (e-mail, senha ou qualquer informação da sua conta Lovable). 
                Sua privacidade é 100% preservada. Os comandos são enviados exclusivamente pela extensão, de forma segura e criptografada — nós não temos acesso à sua conta.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q11" className="border-b border-border/50">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">A extensão não funciona. O que faço?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                Primeiro, verifique se sua conta no Lovable tem <strong className="text-foreground">pelo menos 1 crédito</strong> — o Lovable bloqueia o envio de comandos em contas com saldo zero. 
                Além disso, use <strong className="text-foreground">sempre a extensão para enviar mensagens</strong> (não use o chat nativo do Lovable ao mesmo tempo, pois isso pode causar conflitos). 
                Se o problema persistir, entre em contato pelo suporte.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q9" className="border-none">
              <AccordionTrigger className="text-sm sm:text-base hover:no-underline py-4 font-medium">E se eu não gostar? Posso pedir reembolso?</AccordionTrigger>
              <AccordionContent className="text-sm sm:text-base text-muted-foreground leading-relaxed pb-4">
                <strong className="text-foreground">Claro!</strong> Você tem <strong className="text-foreground">15 dias de garantia</strong>. 
                Se não ficar satisfeito, é só entrar em contato pelo chat de suporte (funciona das 10h às 22h, de segunda a sexta) 
                e devolvemos seu dinheiro. Sem burocracia, sem perguntas.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </section>
  );
});

DashboardFAQ.displayName = "DashboardFAQ";

export default DashboardFAQ;
