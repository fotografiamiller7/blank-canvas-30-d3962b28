import { Helmet } from "react-helmet-async";

interface SEOHeadProps {
  title?: string;
  description?: string;
  noindex?: boolean;
}

const SEOHead = ({
  title = "Nexxus PRO — Crie Projetos no Lovable Sem Gastar Créditos",
  description = "Extensão de navegador que automatiza a criação de projetos no Lovable. Economize créditos, aumente sua produtividade. Fácil de instalar.",
  noindex = false,
}: SEOHeadProps) => (
  <Helmet>
    <title>{title}</title>
    <meta name="description" content={description} />
    {noindex && <meta name="robots" content="noindex, nofollow" />}
  </Helmet>
);

export default SEOHead;
