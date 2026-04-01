export const AFILIADOS_UPDATE_EMAIL_SUBJECT = "💰 {nome}, você está ganhando com o Programa de Afiliados Nexus Pro?";

export const AFILIADOS_UPDATE_EMAIL_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Inter',Arial,Helvetica,sans-serif;color:#1e293b;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

<!-- Header -->
<tr><td style="background:linear-gradient(135deg,#10b981,#059669);border-radius:12px 12px 0 0;padding:36px 24px;text-align:center;">
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>
<td style="font-family:'Space Grotesk',sans-serif;font-size:26px;color:#ffffff;font-weight:700;letter-spacing:-0.5px;">⚡ Nexus Pro</td>
</tr>
<tr>
<td style="font-family:'Inter',sans-serif;font-size:13px;color:rgba(255,255,255,0.85);padding-top:6px;letter-spacing:0.3px;">💰 Programa de Afiliados</td>
</tr>
</table>
</td></tr>

<!-- Body -->
<tr><td style="background-color:#ffffff;padding:36px 28px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">

<!-- Greeting -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:700;color:#1e293b;padding-bottom:8px;">Olá, {nome}!</td></tr>
<tr><td style="font-size:15px;color:#64748b;line-height:1.7;padding-bottom:28px;">
Você sabia que pode ganhar dinheiro de verdade indicando o Nexus Pro? Nosso programa de afiliados oferece <strong style="color:#1e293b;">recompensas generosas</strong> — sem limite de ganhos!
</td></tr>
</table>

<!-- 3 Reward Cards -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">

<tr><td style="padding-bottom:10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:rgba(16,185,129,0.06);border-radius:12px;">
<tr>
<td style="width:60px;padding:18px 0 18px 20px;vertical-align:middle;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:44px;height:44px;background-color:rgba(16,185,129,0.15);border-radius:10px;text-align:center;vertical-align:middle;font-size:18px;color:#059669;font-weight:700;" valign="middle">+50</td>
</tr></table>
</td>
<td style="padding:18px 20px 18px 14px;vertical-align:middle;">
<span style="font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#059669;">50 Créditos grátis</span><br/>
<span style="font-size:13px;color:#64748b;line-height:1.5;">Por cada novo cadastro realizado pelo seu link</span>
</td>
</tr>
</table>
</td></tr>

<tr><td style="padding-bottom:10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:rgba(16,185,129,0.06);border-radius:12px;">
<tr>
<td style="width:60px;padding:18px 0 18px 20px;vertical-align:middle;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:44px;height:44px;background-color:rgba(16,185,129,0.15);border-radius:10px;text-align:center;vertical-align:middle;font-size:14px;color:#059669;font-weight:700;" valign="middle">R$</td>
</tr></table>
</td>
<td style="padding:18px 20px 18px 14px;vertical-align:middle;">
<span style="font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#059669;">R$50 de comissão</span><br/>
<span style="font-size:13px;color:#64748b;line-height:1.5;"><span style="font-size:13px;color:#64748b;line-height:1.5;">Por cada venda do plano Premium do indicado</span></span>
</td>
</tr>
</table>
</td></tr>

<tr><td>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:rgba(16,185,129,0.06);border-radius:12px;">
<tr>
<td style="width:60px;padding:18px 0 18px 20px;vertical-align:middle;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:44px;height:44px;background-color:rgba(16,185,129,0.15);border-radius:10px;text-align:center;vertical-align:middle;font-size:14px;color:#059669;font-weight:700;" valign="middle">R$</td>
</tr></table>
</td>
<td style="padding:18px 20px 18px 14px;vertical-align:middle;">
<span style="font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#059669;">R$70 de comissão</span><br/>
<span style="font-size:13px;color:#64748b;line-height:1.5;">Por cada venda do plano PRO do indicado</span>
</td>
</tr>
</table>
</td></tr>

</table>

<!-- How it works -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;padding-top:28px;margin-bottom:28px;">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#1e293b;padding-bottom:20px;">Como funciona</td></tr>

<tr><td style="padding-bottom:16px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:32px;height:32px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;" valign="middle">1</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Compartilhe seu link</strong> <span style="color:#64748b;">— Envie para amigos, grupos ou redes sociais.</span></td>
</tr></table>
</td></tr>

<tr><td style="padding-bottom:16px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:32px;height:32px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;" valign="middle">2</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Eles se cadastram</strong> <span style="color:#64748b;">— Você já ganha 50 créditos automaticamente.</span></td>
</tr></table>
</td></tr>

<tr><td style="padding-bottom:16px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:32px;height:32px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;" valign="middle">3</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Eles compram</strong> <span style="color:#64748b;">— Você recebe R$50 (Premium) ou R$70 (PRO) de comissão.</span></td>
</tr></table>
</td></tr>

<tr><td style="padding-bottom:0;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:32px;height:32px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;" valign="middle">🏆</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Marcos</strong> <span style="color:#64748b;">— 5 indicações reais = Token Premium. 10 indicações reais = Token PRO grátis!</span></td>
</tr></table>
</td></tr>
</table>

<!-- Highlight Box -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(16,185,129,0.08),rgba(5,150,105,0.05));border:1px solid rgba(16,185,129,0.2);border-radius:12px;padding:20px 24px;margin-bottom:28px;">
<tr><td style="font-size:14px;color:#065f46;line-height:1.7;text-align:center;">
<strong style="font-family:'Space Grotesk',sans-serif;font-size:16px;color:#047857;">Sem limite de ganhos!</strong><br/>
Quanto mais você indica, mais você ganha. Saques via PIX a partir de R$20.
</td></tr>
</table>

<!-- CTA Button -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td align="center">
<a href="{link_afiliado}" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;">
Acessar meu painel de afiliado →
</a>
</td></tr>
</table>

<!-- Note -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;padding-top:20px;">
<tr><td style="font-size:13px;color:#94a3b8;line-height:1.7;text-align:center;">
Copie seu link exclusivo no painel e compartilhe agora mesmo!
</td></tr>
</table>

</td></tr>

<!-- Footer -->
<tr><td style="background-color:#f8fafc;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:none;padding:24px 28px;text-align:center;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:600;color:#1e293b;padding-bottom:8px;">⚡ Nexus Pro</td></tr>
<tr><td style="font-size:12px;color:#94a3b8;line-height:1.5;">
© 2026 Nexus Pro. Todos os direitos reservados.<br/>
Você recebeu este e-mail porque está cadastrado como <strong style="color:#64748b;">{email}</strong>.
</td></tr>
</table>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
