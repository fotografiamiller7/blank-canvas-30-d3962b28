export const YOUTUBE_EMAIL_SUBJECT = "🎬 {nome}, nova dica pra você do Nexus Pro!";

export const YOUTUBE_EMAIL_HTML = `<!DOCTYPE html>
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
<tr><td style="background:linear-gradient(135deg,#ef4444,#dc2626);border-radius:12px 12px 0 0;padding:36px 24px;text-align:center;">
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>
<td style="font-family:'Space Grotesk',sans-serif;font-size:26px;color:#ffffff;font-weight:700;letter-spacing:-0.5px;">⚡ Nexus Pro</td>
</tr>
<tr>
<td style="font-family:'Inter',sans-serif;font-size:13px;color:rgba(255,255,255,0.85);padding-top:6px;letter-spacing:0.3px;">📺 Dica em Vídeo</td>
</tr>
</table>
</td></tr>

<!-- Body -->
<tr><td style="background-color:#ffffff;padding:36px 28px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">

<!-- Greeting -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:700;color:#1e293b;padding-bottom:8px;">Olá, {nome}!</td></tr>
<tr><td style="font-size:15px;color:#64748b;line-height:1.7;padding-bottom:24px;">
Preparamos um vídeo especial pra você. Assista e aproveite ao máximo o Nexus Pro!
</td></tr>
</table>

<!-- Video Thumbnail -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
<tr><td align="center">
<a href="{video_url}" target="_blank" style="text-decoration:none;display:block;">
<div style="position:relative;max-width:520px;width:100%;margin:0 auto;">
<img src="{video_thumbnail}" alt="Thumbnail do vídeo" style="width:100%;max-width:520px;border-radius:12px;display:block;border:1px solid #e2e8f0;" />
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin-top:-80px;position:relative;z-index:1;">
<tr><td align="center" style="padding-bottom:40px;">
<div style="width:64px;height:64px;background-color:rgba(239,68,68,0.95);border-radius:50%;text-align:center;line-height:64px;font-size:28px;color:#ffffff;box-shadow:0 4px 20px rgba(0,0,0,0.3);">▶</div>
</td></tr>
</table>
</div>
</a>
</td></tr>
</table>

<!-- Video Title -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
<tr><td style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:20px;text-align:center;">
<p style="margin:0 0 4px;font-family:'Space Grotesk',sans-serif;font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#dc2626;font-weight:600;">Vídeo</p>
<p style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:18px;font-weight:700;color:#1e293b;line-height:1.4;">{video_titulo}</p>
</td></tr>
</table>

<!-- Description -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td style="font-size:14px;color:#64748b;line-height:1.7;">
{video_descricao}
</td></tr>
</table>

<!-- CTA Button -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
<tr><td align="center">
<a href="{video_url}" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#ef4444,#dc2626);color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;">
▶ Assistir Agora
</a>
</td></tr>
</table>

<!-- Divider + Dashboard link -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;padding-top:24px;">
<tr><td style="font-size:14px;color:#64748b;line-height:1.7;text-align:center;">
Acesse seu painel para gerenciar tokens, baixar a extensão e muito mais.
</td></tr>
<tr><td align="center" style="padding-top:16px;">
<a href="https://nexxus-pro.online/dashboard" target="_blank" style="display:inline-block;background-color:#18181b;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:8px;"> style="display:inline-block;background-color:#18181b;color:#ffffff;font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:8px;">
Acessar Meu Painel →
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
