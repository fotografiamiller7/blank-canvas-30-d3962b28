export const PROMO_EMAIL_SUBJECT = `🚨 ÚLTIMA OPORTUNIDADE, {nome}! Token PRO por R$\{preco_promo} — Encerra à MEIA-NOITE!`;

export const PROMO_EMAIL_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:32px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.08);">

<!-- HERO - URGÊNCIA -->
<tr><td style="background:linear-gradient(135deg,#b91c1c 0%,#991b1b 40%,#7f1d1d 100%);padding:40px 40px 36px;text-align:center;">
  <table cellpadding="0" cellspacing="0" style="margin:0 auto;margin-bottom:16px;">
    <tr><td style="background:rgba(255,255,255,0.2);padding:8px 24px;border-radius:24px;border:1px solid rgba(255,255,255,0.3);">
      <span style="color:#ffffff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">🚨 ÚLTIMA OPORTUNIDADE 🚨</span>
    </td></tr>
  </table>
  <h1 style="margin:0;color:#ffffff;font-size:32px;font-weight:900;line-height:1.2;letter-spacing:-0.5px;">ENCERRA HOJE<br/>À MEIA-NOITE!</h1>
  <p style="margin:10px 0 0;color:rgba(255,255,255,0.85);font-size:15px;font-weight:500;">Depois disso, este preço NUNCA mais volta.</p>
</td></tr>

<!-- COUNTDOWN BANNER -->
<tr><td style="background:#fef2f2;border-bottom:2px solid #fecaca;padding:16px 40px;text-align:center;">
  <p style="margin:0;color:#b91c1c;font-size:15px;font-weight:800;letter-spacing:0.5px;">⏰ CONTAGEM REGRESSIVA: ÚLTIMAS HORAS!</p>
  <p style="margin:4px 0 0;color:#dc2626;font-size:13px;">A promoção encerra às <strong>00:00h de hoje</strong>. Não haverá prorrogação.</p>
</td></tr>

<!-- BODY -->
<tr><td style="background:#ffffff;padding:32px 40px;">
  <p style="margin:0 0 16px;color:#1a1a1a;font-size:16px;line-height:1.6;"><strong>{nome}</strong>, esta é a sua <span style="color:#b91c1c;font-weight:800;">ÚLTIMA CHANCE</span>.</p>
  <p style="margin:0 0 24px;color:#4b5563;font-size:14px;line-height:1.7;">Estamos encerrando a promoção do <strong>Token PRO Créditos Ilimitados</strong> definitivamente. Quando o relógio bater meia-noite, <strong style="color:#b91c1c;">o preço volta ao normal</strong> e essa oportunidade desaparece para sempre.</p>

  <!-- PRICE CARD -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:3px solid #dc2626;border-radius:16px;margin-bottom:28px;overflow:hidden;">
    <tr><td style="background:#b91c1c;padding:10px;text-align:center;">
      <span style="color:#ffffff;font-size:13px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;">⚡ OFERTA FINAL — NÃO SERÁ REPETIDA</span>
    </td></tr>
    <tr><td style="padding:28px;text-align:center;">
      <table width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="50%" style="text-align:center;vertical-align:middle;">
          <p style="margin:0;color:#9ca3af;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">De</p>
          <p style="margin:6px 0 0;color:#d1d5db;font-size:40px;font-weight:800;text-decoration:line-through;line-height:1;">R$&nbsp;{preco_original}</p>
        </td>
        <td width="50%" style="text-align:center;vertical-align:middle;">
          <p style="margin:0;color:#b91c1c;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">Só hoje por</p>
          <p style="margin:6px 0 0;color:#dc2626;font-size:52px;font-weight:900;line-height:1;">R$&nbsp;{preco_promo}</p>
        </td>
      </tr></table>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;">
        <tr><td style="background:linear-gradient(135deg,#dc2626,#b91c1c);border-radius:10px;padding:12px 16px;text-align:center;">
          <span style="color:#ffffff;font-size:14px;font-weight:800;">🔥 ECONOMIA DE R$&nbsp;{economia} — Válido até MEIA-NOITE</span>
        </td></tr>
      </table>
    </td></tr>
  </table>

  <!-- WHAT YOU GET -->
  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
    <tr>
      <td width="50%" style="padding:0 6px 12px 0;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">
          <tr><td style="padding:16px;">
            <span style="font-size:20px;display:block;margin-bottom:6px;">♾️</span>
            <span style="color:#7f1d1d;font-size:13px;font-weight:700;display:block;margin-bottom:2px;">Créditos Ilimitados</span>
            <span style="color:#6b7280;font-size:12px;line-height:1.4;display:block;">Use sem limites, para sempre</span>
          </td></tr>
        </table>
      </td>
      <td width="50%" style="padding:0 0 12px 6px;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">
          <tr><td style="padding:16px;">
            <span style="font-size:20px;display:block;margin-bottom:6px;">🔄</span>
            <span style="color:#7f1d1d;font-size:13px;font-weight:700;display:block;margin-bottom:2px;">Atualizações</span>
            <span style="color:#6b7280;font-size:12px;line-height:1.4;display:block;">Todas incluídas sem custo</span>
          </td></tr>
        </table>
      </td>
    </tr>
    <tr>
      <td width="50%" style="padding:0 6px 0 0;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">
          <tr><td style="padding:16px;">
            <span style="font-size:20px;display:block;margin-bottom:6px;">🛡️</span>
            <span style="color:#7f1d1d;font-size:13px;font-weight:700;display:block;margin-bottom:2px;">Pagamento Único</span>
            <span style="color:#6b7280;font-size:12px;line-height:1.4;display:block;">Pague uma vez, use sempre</span>
          </td></tr>
        </table>
      </td>
      <td width="50%" style="padding:0 0 0 6px;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">
          <tr><td style="padding:16px;">
            <span style="font-size:20px;display:block;margin-bottom:6px;">🎯</span>
            <span style="color:#7f1d1d;font-size:13px;font-weight:700;display:block;margin-bottom:2px;">Suporte VIP</span>
            <span style="color:#6b7280;font-size:12px;line-height:1.4;display:block;">Atendimento prioritário</span>
          </td></tr>
        </table>
      </td>
    </tr>
  </table>

  <!-- CTA -->
  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr><td align="center">
      <a href="https://nexxus-pro.online/dashboard" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#dc2626 0%,#b91c1c 100%);color:#ffffff;font-size:18px;font-weight:800;padding:18px 60px;border-radius:12px;text-decoration:none;letter-spacing:0.5px;box-shadow:0 8px 24px rgba(220,38,38,0.4);text-transform:uppercase;"> style="display:inline-block;background:linear-gradient(135deg,#dc2626 0%,#b91c1c 100%);color:#ffffff;font-size:18px;font-weight:800;padding:18px 60px;border-radius:12px;text-decoration:none;letter-spacing:0.5px;box-shadow:0 8px 24px rgba(220,38,38,0.4);text-transform:uppercase;">
        🚀 GARANTIR ANTES QUE ACABE
      </a>
    </td></tr>
  </table>

  <!-- FINAL WARNING -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:2px solid #dc2626;border-radius:12px;margin-bottom:20px;">
    <tr><td style="padding:16px 20px;text-align:center;">
      <p style="margin:0;color:#b91c1c;font-size:14px;line-height:1.5;font-weight:700;">⚠️ AVISO FINAL</p>
      <p style="margin:6px 0 0;color:#991b1b;font-size:13px;line-height:1.5;">Às <strong>00:00h</strong> esta promoção será encerrada <strong>definitivamente</strong>.<br/>O preço volta para <strong>R$&nbsp;{preco_original}</strong> e não haverá nova oportunidade.</p>
    </td></tr>
  </table>

  <p style="margin:0;color:#9ca3af;font-size:13px;text-align:center;">Dúvidas? Responda este e-mail ou acesse nosso suporte.</p>
</td></tr>

<!-- FOOTER -->
<tr><td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
  <p style="margin:0;color:#9ca3af;font-size:12px;">© 2026 Nexus Pro — Todos os direitos reservados</p>
  <p style="margin:6px 0 0;color:#9ca3af;font-size:10px;">Enviado para {email}</p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
