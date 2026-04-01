import { forwardRef, useEffect, useRef, useState } from "react";
import { Quote } from "lucide-react";

const testimonials = [
  {
    name: "Lucas Ferreira",
    role: "Desenvolvedor Full-Stack",
    initials: "LF",
    text: "Economizei mais de 200 créditos por mês usando o Nexus Pro. A automação é absurda — o que antes levava horas, agora resolve em minutos.",
    accent: "bg-primary/10 text-primary",
  },
  {
    name: "Mariana Souza",
    role: "Designer & No-Code Builder",
    initials: "MS",
    text: "Eu testava tudo manualmente no Lovable. Depois que descobri o Nexus, minha produtividade triplicou. Sério, não consigo mais trabalhar sem.",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    name: "Rafael Oliveira",
    role: "Freelancer de Automação",
    initials: "RO",
    text: "O suporte é rápido e o sistema nunca me deixou na mão. Já indiquei pra 8 pessoas pelo programa de afiliados e todas adoraram.",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    name: "Camila Rocha",
    role: "Empreendedora Digital",
    initials: "CR",
    text: "Comprei o pacote de créditos e valeu cada centavo. A extensão funciona perfeitamente e a interface é super intuitiva.",
    accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    name: "Thiago Mendes",
    role: "Tech Lead",
    initials: "TM",
    text: "A garantia de 7 dias me convenceu a testar. Em 2 dias já sabia que não ia devolver. Ferramenta essencial pro meu workflow.",
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
];

const TestimonialCard = ({
  item,
  index,
  isVisible,
}: {
  item: (typeof testimonials)[0];
  index: number;
  isVisible: boolean;
}) => (
  <div
    className="group relative rounded-2xl border border-border bg-card p-6 sm:p-8 transition-all duration-500 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
    style={{
      opacity: isVisible ? 1 : 0,
      transform: isVisible ? "translateY(0) scale(1)" : "translateY(20px) scale(0.97)",
      filter: isVisible ? "blur(0px)" : "blur(4px)",
      transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${index * 90}ms, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${index * 90}ms, filter 0.6s cubic-bezier(0.16,1,0.3,1) ${index * 90}ms, box-shadow 0.3s ease`,
    }}
  >
    <Quote className="w-5 h-5 text-muted-foreground/30 mb-4" />
    <p className="text-foreground/90 text-sm sm:text-base leading-relaxed mb-6" style={{ textWrap: "pretty" }}>
      "{item.text}"
    </p>
    <div className="flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wide ${item.accent}`}
      >
        {item.initials}
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{item.name}</p>
        <p className="text-xs text-muted-foreground">{item.role}</p>
      </div>
    </div>
  </div>
);

const LandingTestimonials = forwardRef<HTMLDivElement>((_, ref) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className="py-20 sm:py-28" id="testimonials-section">
      <div ref={sectionRef} className="max-w-6xl mx-auto px-4 sm:px-6">
        <div
          className="text-center mb-12 sm:mb-16"
          style={{
            opacity: isVisible ? 1 : 0,
            transform: isVisible ? "translateY(0)" : "translateY(16px)",
            filter: isVisible ? "blur(0px)" : "blur(4px)",
            transition: "all 0.7s cubic-bezier(0.16,1,0.3,1)",
          }}
        >
          <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">
            Depoimentos
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold font-heading text-foreground" style={{ textWrap: "balance" }}>
            Quem usa, recomenda
          </h2>
          <p className="mt-4 text-muted-foreground max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Veja o que nossos usuários estão dizendo sobre a experiência com o Nexus Pro.
          </p>
        </div>

        {/* Desktop: masonry-like 2-col stagger */}
        <div className="hidden md:grid md:grid-cols-2 gap-5 lg:gap-6">
          <div className="flex flex-col gap-5 lg:gap-6">
            {testimonials.filter((_, i) => i % 2 === 0).map((item, i) => (
              <TestimonialCard key={item.name} item={item} index={i * 2} isVisible={isVisible} />
            ))}
          </div>
          <div className="flex flex-col gap-5 lg:gap-6 mt-8">
            {testimonials.filter((_, i) => i % 2 === 1).map((item, i) => (
              <TestimonialCard key={item.name} item={item} index={i * 2 + 1} isVisible={isVisible} />
            ))}
          </div>
        </div>

        {/* Mobile: single column */}
        <div className="flex flex-col gap-4 md:hidden">
          {testimonials.map((item, i) => (
            <TestimonialCard key={item.name} item={item} index={i} isVisible={isVisible} />
          ))}
        </div>
      </div>
    </section>
  );
});

LandingTestimonials.displayName = "LandingTestimonials";
export default LandingTestimonials;
