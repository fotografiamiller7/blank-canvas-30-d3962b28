export const RECOVERY_EMAIL_SUBJECT = `🔓 {nome}, sua conta pode ser recuperada — Desconto EXCLUSIVO!`;

export const RECOVERY_EMAIL_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:32px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.08);">

<!-- HERO -->
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#6d28d9 40%,#5b21b6 100%);padding:40px 40px 36px;text-align:center;">
  <table cellpadding="0" cellspacing="0" style="margin:0 auto;margin-bottom:16px;">
    <tr><td style="background:rgba(255,255,255,0.2);padding:8px 24px;border-radius:24px;border:1px solid rgba(255,255,255,0.3);">
      <span style="color:#ffffff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">🔓 RECUPERAÇÃO DE CONTA</span>
    </td></tr>
  </table>
  <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:900;line-height:1.2;letter-spacing:-0.5px;">Sua conta pode ser<br/>restaurada!</h1>
  <p style="margin:10px 0 0;color:rgba(255,255,255,0.85);font-size:15px;font-weight:500;">Desconto exclusivo para você voltar a usar o Nexus Pro.</p>
</td></tr>

<!-- BODY -->
<tr><td style="background:#ffffff;padding:32px 40px;">
  <p style="margin:0 0 16px;color:#1a1a1a;font-size:16px;line-height:1.6;">Olá <strong>{nome}</strong>,</p>
  <p style="margin:0 0 16px;color:#4b5563;font-size:14px;line-height:1.7;">Sabemos que você tentou burlar o sistema para conseguir créditos <strong>gratuitamente</strong> para editar seus projetos no Lovable e, sinceramente, <strong>entendemos seu lado</strong>.</p>
  <p style="margin:0 0 16px;color:#4b5563;font-size:14px;line-height:1.7;">Sabemos que não é todo mundo que tem grana pra ficar comprando créditos no Lovable, e foi exatamente por isso que desenvolvemos nossa extensão para ajudar pessoas como você.</p>
  <p style="margin:0 0 24px;color:#1a1a1a;font-size:14px;line-height:1.7;font-weight:600;">Por conta disso, estamos lhe oferecendo a oportunidade de garantir <span style="color:#7c3aed;">acesso ilimitado</span> à nossa ferramenta com um <span style="color:#7c3aed;font-weight:800;">desconto exclusivo!</span></p>

  <!-- PRICING CARDS -->
  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
    <tr>
      <td width="50%" style="padding:0 6px 0 0;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #e5e7eb;border-radius:16px;overflow:hidden;">
          <tr><td style="background:#f9fafb;padding:12px;text-align:center;border-bottom:1px solid #e5e7eb;">
            <span style="color:#1a1a1a;font-size:14px;font-weight:800;">Token Premium</span>
          </td></tr>
          <tr><td style="padding:20px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:12px;text-decoration:line-through;">De R$ 80</p>
            <p style="margin:4px 0 12px;color:#1a1a1a;font-size:32px;font-weight:900;">R$ 50</p>
            <p style="margin:0;color:#6b7280;font-size:12px;line-height:1.5;">✅ Créditos ilimitados<br/>✅ Conta restaurada<br/>✅ Atualizações incluídas</p>
          </td></tr>
        </table>
      </td>
      <td width="50%" style="padding:0 0 0 6px;vertical-align:top;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #7c3aed;border-radius:16px;overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#7c3aed,#6d28d9);padding:12px;text-align:center;">
            <span style="color:#ffffff;font-size:14px;font-weight:800;">⭐ Token PRO</span>
          </td></tr>
          <tr><td style="padding:20px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:12px;text-decoration:line-through;">De R$ 150</p>
            <p style="margin:4px 0 12px;color:#7c3aed;font-size:32px;font-weight:900;">R$ 100</p>
            <p style="margin:0;color:#6b7280;font-size:12px;line-height:1.5;">✅ Créditos ilimitados<br/>✅ Conta restaurada<br/>✅ Atualizações incluídas<br/>✅ Suporte VIP</p>
          </td></tr>
        </table>
      </td>
    </tr>
  </table>

  <!-- CTA -->
  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
    <tr><td align="center">
      <a href="{link_recovery}" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#6d28d9 100%);color:#ffffff;font-size:18px;font-weight:800;padding:18px 60px;border-radius:12px;text-decoration:none;letter-spacing:0.5px;box-shadow:0 8px 24px rgba(124,58,237,0.4);text-transform:uppercase;">
        🔓 RECUPERAR MINHA CONTA
      </a>
    </td></tr>
  </table>

  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;margin-bottom:20px;">
    <tr><td style="padding:16px 20px;text-align:center;">
      <p style="margin:0;color:#7c3aed;font-size:13px;line-height:1.5;font-weight:600;">💡 Ao adquirir um token, sua conta é restaurada automaticamente e você ganha acesso ilimitado à extensão Nexus Pro.</p>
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
