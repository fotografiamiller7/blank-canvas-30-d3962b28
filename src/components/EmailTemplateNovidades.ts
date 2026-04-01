export const NOVIDADES_EMAIL_SUBJECT = "🚀 {nome}, confira as novas funcionalidades do Nexus Pro!";

export const NOVIDADES_EMAIL_HTML = `<!DOCTYPE html>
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
<td style="font-family:'Inter',sans-serif;font-size:13px;color:rgba(255,255,255,0.85);padding-top:6px;letter-spacing:0.3px;">🚀 Novidades & Atualizações</td>
</tr>
</table>
</td></tr>

<!-- Body -->
<tr><td style="background-color:#ffffff;padding:36px 28px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">

<!-- Greeting -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:700;color:#1e293b;padding-bottom:8px;">Olá, {nome}!</td></tr>
<tr><td style="font-size:15px;color:#64748b;line-height:1.7;padding-bottom:24px;">
Temos novidades incríveis para você! Confira as novas funcionalidades que acabamos de lançar na extensão Nexus Pro:
</td></tr>
</table>

<!-- Feature Image -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td align="center">
<img src="{imagem_destaque}" alt="Novidades Nexus Pro" style="width:100%;max-width:540px;border-radius:12px;display:block;border:1px solid #e2e8f0;" />
</td></tr>
</table>

<!-- Features List -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#1e293b;padding-bottom:16px;">O que há de novo?</td></tr>

<tr><td style="padding-bottom:14px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:36px;height:36px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-size:16px;" valign="middle">📎</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Upload Múltiplo de Arquivos</strong><br/><span style="color:#64748b;">Agora você pode anexar até 5 arquivos de uma vez nos seus comandos.</span></td>
</tr></table>
</td></tr>

<tr><td style="padding-bottom:14px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:36px;height:36px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-size:16px;" valign="middle">👁️</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Preview de Anexos Melhorado</strong><br/><span style="color:#64748b;">Veja thumbnails das imagens e informações de cada arquivo antes de enviar.</span></td>
</tr></table>
</td></tr>

<tr><td style="padding-bottom:14px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:36px;height:36px;background:linear-gradient(135deg,#10b981,#059669);border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-size:16px;" valign="middle">🎯</td>
<td style="padding-left:14px;font-size:14px;color:#1e293b;line-height:1.6;"><strong>Interface Redesenhada</strong><br/><span style="color:#64748b;">Nova UI mais limpa e moderna para uma experiência ainda melhor.</span></td>
</tr></table>
</td></tr>

</table>

<!-- CTA Button -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td align="center">
<a href="https://nexxus-pro.online/dashboard" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;"> style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;">
Acessar Meu Painel →
</a>
</td></tr>
</table>

<!-- Divider + Affiliate -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;padding-top:24px;">
<tr><td style="font-size:14px;color:#64748b;line-height:1.7;text-align:center;">
Gostou? Indique para seus amigos e ganhe créditos e comissões!
</td></tr>
<tr><td align="center" style="padding-top:12px;">
<a href="{link_afiliado}" target="_blank" style="display:inline-block;background-color:#18181b;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:8px;">
Programa de Afiliados →
</a>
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
