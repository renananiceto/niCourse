import nodemailer from "nodemailer";

const SMTP_USER = process.env.SMTP_USER || "nicourseoficial@gmail.com";
const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://ni-course.vercel.app").replace(/\/$/, "");
const APP_NAME = "niCourse";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getTransporter() {
  const pass = process.env.SMTP_PASS;
  if (!pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: SMTP_USER,
      pass,
    },
  });
}

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
  password: string;
  planExpiresAt: Date | null;
}): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[EMAIL] SMTP_PASS não configurado. E-mail de boas-vindas não enviado.");
    return { sent: false, reason: "SMTP_PASS não configurado" };
  }

  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.to);
  const safePassword = escapeHtml(params.password);
  const planText = params.planExpiresAt
    ? `Válido até ${params.planExpiresAt.toLocaleDateString("pt-BR")}`
    : "Acesso Vitalício";

  const loginUrl = `${APP_URL}/login`;

  const html = `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head><meta charset="UTF-8" /></head>
  <body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#18181b;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;background:linear-gradient(135deg,#4f46e5,#6366f1);text-align:center;">
                <h1 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;">Bem-vindo(a) à ${APP_NAME}!</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7;">
                  Olá, <strong>${safeName}</strong>!
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                  Muito obrigado por se juntar à nossa plataforma! Seu acesso já foi liberado e abaixo estão suas credenciais provisórias para entrar:
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;border:1px solid #27272a;border-radius:12px;margin-bottom:24px;">
                  <tr>
                    <td style="padding:20px;">
                      <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#71717a;">E-mail de acesso</p>
                      <p style="margin:0 0 16px;font-size:15px;font-family:monospace;color:#f4f4f5;">${safeEmail}</p>

                      <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#71717a;">Senha provisória</p>
                      <p style="margin:0 0 16px;font-size:22px;font-weight:700;font-family:monospace;letter-spacing:0.12em;color:#818cf8;">${safePassword}</p>

                      <p style="margin:0 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#71717a;">Plano</p>
                      <p style="margin:0;font-size:14px;color:#d4d4d8;">${planText}</p>
                    </td>
                  </tr>
                </table>

                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:24px;">
                      <a href="${loginUrl}" style="display:inline-block;padding:14px 28px;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;border-radius:9999px;">
                        Acessar a Plataforma
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0;font-size:13px;line-height:1.6;color:#71717a;">
                  Por segurança, recomendamos que você altere sua senha provisória assim que entrar, acessando o menu <strong>Configurações</strong>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #27272a;text-align:center;">
                <p style="margin:0;font-size:12px;color:#52525b;">
                  &copy; ${new Date().getFullYear()} ${APP_NAME}. Bons estudos!
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${SMTP_USER}>`,
      to: params.to,
      subject: `Bem-vindo(a) à ${APP_NAME}! Seu acesso foi liberado`,
      text: `Olá ${params.name}!\n\nObrigado por se juntar à ${APP_NAME}. Seu acesso já está liberado:\n\nE-mail: ${params.to}\nSenha provisória: ${params.password}\nPlano: ${planText}\n\nAcesse em: ${loginUrl}\n\nRecomendamos alterar sua senha em Configurações após o primeiro login.`,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("[EMAIL_WELCOME_ERROR]", error);
    return { sent: false, reason: "Erro ao enviar e-mail via Gmail" };
  }
}

export async function sendPlanExpiringEmail(params: {
  to: string;
  name: string;
  planExpiresAt: Date;
  daysRemaining: number;
}): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[EMAIL] SMTP_PASS não configurado. E-mail de expiração não enviado.");
    return { sent: false, reason: "SMTP_PASS não configurado" };
  }

  const safeName = escapeHtml(params.name);
  const formattedDate = params.planExpiresAt.toLocaleDateString("pt-BR");
  const dayLabel = params.daysRemaining === 1 ? "1 dia" : `${params.daysRemaining} dias`;
  const loginUrl = `${APP_URL}/login`;

  const html = `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head><meta charset="UTF-8" /></head>
  <body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#18181b;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;background:linear-gradient(135deg,#d97706,#f59e0b);text-align:center;">
                <h1 style="margin:0;font-size:21px;font-weight:700;color:#ffffff;">Seu plano está próximo de expirar</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7;">
                  Olá, <strong>${safeName}</strong>!
                </p>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                  Passando para avisar que o seu acesso à plataforma <strong>${APP_NAME}</strong> expira em <strong style="color:#fbbf24;">${dayLabel}</strong> (no dia <strong>${formattedDate}</strong>).
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                  Para continuar assistindo às aulas sem interrupções, entre em contato conosco para renovar seu plano antes do vencimento.
                </p>

                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:16px;">
                      <a href="${loginUrl}" style="display:inline-block;padding:14px 28px;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;border-radius:9999px;">
                        Continuar Estudando
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #27272a;text-align:center;">
                <p style="margin:0;font-size:12px;color:#52525b;">
                  &copy; ${new Date().getFullYear()} ${APP_NAME}. Em caso de dúvidas, responda este e-mail.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${SMTP_USER}>`,
      to: params.to,
      subject: `Aviso: seu acesso na ${APP_NAME} expira em ${dayLabel}`,
      text: `Olá ${params.name}!\n\nSeu acesso à plataforma ${APP_NAME} está próximo de expirar: faltam ${dayLabel} (vence em ${formattedDate}).\n\nEntre em contato para renovar seu plano e continuar estudando sem interrupções.\n\nAcesse: ${loginUrl}`,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("[EMAIL_EXPIRING_ERROR]", error);
    return { sent: false, reason: "Erro ao enviar e-mail via Gmail" };
  }
}

export async function sendTemporaryPasswordEmail(params: {
  to: string;
  name: string;
  password: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[EMAIL] SMTP_PASS não configurado. E-mail de nova senha não enviado.");
    return { sent: false, reason: "SMTP_PASS não configurado" };
  }

  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.to);
  const safePassword = escapeHtml(params.password);
  const loginUrl = `${APP_URL}/login`;

  const html = `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head><meta charset="UTF-8" /></head>
  <body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#18181b;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;background:linear-gradient(135deg,#4f46e5,#6366f1);text-align:center;">
                <h1 style="margin:0;font-size:21px;font-weight:700;color:#ffffff;">Nova senha provisória — ${APP_NAME}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7;">
                  Olá, <strong>${safeName}</strong>!
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                  Uma nova senha provisória foi gerada pelo administrador para que você volte a acessar a plataforma:
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;border:1px solid #27272a;border-radius:12px;margin-bottom:24px;">
                  <tr>
                    <td style="padding:20px;">
                      <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#71717a;">E-mail de acesso</p>
                      <p style="margin:0 0 16px;font-size:15px;font-family:monospace;color:#f4f4f5;">${safeEmail}</p>

                      <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#71717a;">Nova senha provisória</p>
                      <p style="margin:0;font-size:22px;font-weight:700;font-family:monospace;letter-spacing:0.12em;color:#818cf8;">${safePassword}</p>
                    </td>
                  </tr>
                </table>

                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:24px;">
                      <a href="${loginUrl}" style="display:inline-block;padding:14px 28px;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;border-radius:9999px;">
                        Acessar a Plataforma
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0;font-size:13px;line-height:1.6;color:#71717a;">
                  Por segurança, altere sua senha provisória assim que entrar acessando <strong>Alterar senha</strong> no seu menu de perfil.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #27272a;text-align:center;">
                <p style="margin:0;font-size:12px;color:#52525b;">
                  &copy; ${new Date().getFullYear()} ${APP_NAME}.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${SMTP_USER}>`,
      to: params.to,
      subject: `Nova senha provisória de acesso — ${APP_NAME}`,
      text: `Olá ${params.name}!\n\nUma nova senha provisória foi gerada para sua conta na ${APP_NAME}:\n\nE-mail: ${params.to}\nNova senha provisória: ${params.password}\n\nAcesse em: ${loginUrl}\n\nRecomendamos alterar sua senha após entrar.`,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("[EMAIL_TEMP_PASSWORD_ERROR]", error);
    return { sent: false, reason: "Erro ao enviar e-mail via Gmail" };
  }
}

export async function sendPasswordResetLinkEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[EMAIL] SMTP_PASS não configurado. E-mail de redefinição não enviado.");
    return { sent: false, reason: "SMTP_PASS não configurado" };
  }

  const safeName = escapeHtml(params.name);
  const safeUrl = escapeHtml(params.resetUrl);

  const html = `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head><meta charset="UTF-8" /></head>
  <body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#18181b;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;background:linear-gradient(135deg,#4f46e5,#6366f1);text-align:center;">
                <h1 style="margin:0;font-size:21px;font-weight:700;color:#ffffff;">Redefinição de senha — ${APP_NAME}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e4e4e7;">
                  Olá, <strong>${safeName}</strong>!
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#a1a1aa;">
                  Recebemos uma solicitação para redefinir a senha da sua conta na <strong>${APP_NAME}</strong>. Clique no botão abaixo para criar uma nova senha:
                </p>

                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:24px;">
                      <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;border-radius:9999px;">
                        Redefinir Minha Senha
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#a1a1aa;">
                  Este link é de <strong>uso único</strong> e expira em <strong>30 minutos</strong>.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#71717a;">
                  Se você não solicitou a troca de senha, pode ignorar este e-mail com segurança — sua senha atual não foi alterada.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #27272a;text-align:center;">
                <p style="margin:0;font-size:12px;color:#52525b;">
                  &copy; ${new Date().getFullYear()} ${APP_NAME}.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${SMTP_USER}>`,
      to: params.to,
      subject: `Redefinição de senha — ${APP_NAME}`,
      text: `Olá ${params.name}!\n\nRecebemos uma solicitação para redefinir sua senha na ${APP_NAME}.\n\nAcesse este link (válido por 30 minutos e de uso único):\n${params.resetUrl}\n\nSe você não solicitou isso, ignore este e-mail.`,
      html,
    });
    return { sent: true };
  } catch (error) {
    console.error("[EMAIL_RESET_LINK_ERROR]", error);
    return { sent: false, reason: "Erro ao enviar e-mail via Gmail" };
  }
}
