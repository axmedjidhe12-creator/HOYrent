const path = require("path");
const nodemailer = require("nodemailer");
require("dotenv").config();

const APP_NAME = "HooyRent";

// Sent inside the email, because mail programs often block pictures from the internet.
const LOGO = {
  filename: "hooyrent.png",
  path: path.join(__dirname, "../assets/logo-lockup.png"),
  cid: "hooyrent-logo",
  contentDisposition: "inline",
};

const isEmailConfigured = () => Boolean(process.env.SMTP_HOST);

let transporter = null;

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      // Never send the mailbox password over an unencrypted connection.
      requireTLS: port !== 465 && Boolean(user),
      auth: user ? { user, pass: process.env.SMTP_PASSWORD } : undefined,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return transporter;
}

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
  );

/** The address comes from the settings, never from the request, so a link cannot be pointed elsewhere. */
const frontendUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

const TEMPLATES = {
  "reset-password": ({ token, minutes }) => ({
    subject: `Reset your ${APP_NAME} password`,
    intro: `We received a request to reset the password of your ${APP_NAME} account.`,
    action: "Choose a new password",
    link: `${frontendUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`,
    outro: `The link works once and expires in ${minutes} minutes. If you did not ask for this, ignore this email and your password stays the same.`,
  }),
};

// Mail programs do not support CSS variables, so the brand colours are written out here.
function renderHtml({ greeting, intro, action, link, outro }) {
  const url = escapeHtml(link);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <meta name="color-scheme" content="light only">
  <title>${APP_NAME}</title>
</head>
<body style="margin:0;padding:24px;background:#F4F6FA;font-family:Arial,Helvetica,sans-serif;color:#161C2E;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border:1px solid #E3E7EF;border-radius:12px;">
      <tr><td style="padding:32px;font-size:16px;line-height:24px;">
        <p style="margin:0 0 24px;"><img src="cid:${LOGO.cid}" width="150" height="44" alt="${APP_NAME}" style="display:block;border:0;font-size:22px;font-weight:bold;color:#161C2E;"></p>
        <p style="margin:0 0 16px;">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px;">${escapeHtml(intro)}</p>
        <p style="margin:0 0 24px;"><a href="${url}" style="display:inline-block;padding:12px 20px;background:#F97316;color:#161C2E;font-weight:bold;text-decoration:none;border-radius:8px;">${escapeHtml(action)}</a></p>
        <p style="margin:0 0 16px;font-size:14px;line-height:20px;color:#475467;">If the button does not work, open this address:<br><a href="${url}" style="color:#C2410C;word-break:break-all;">${url}</a></p>
        <p style="margin:0;font-size:14px;line-height:20px;color:#475467;">${escapeHtml(outro)}</p>
      </td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

/** Sends one of the emails above. Resolves to true when the mail server accepted it. */
const sendEmailLink = async ({ send_to, token, type, username, minutes }) => {
  const template = TEMPLATES[type];
  if (!template || !send_to || !isEmailConfigured()) return false;

  const content = template({ token, minutes });
  const name = String(username ?? "").trim();
  const greeting = name ? `Hello ${name},` : "Hello,";
  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || { name: APP_NAME, address: process.env.SMTP_USER || "no-reply@localhost" },
      to: { name, address: send_to },
      subject: content.subject,
      text: [greeting, content.intro, `${content.action}: ${content.link}`, content.outro].join("\n\n"),
      html: renderHtml({ greeting, ...content }),
      attachments: [LOGO],
    });
    return true;
  } catch (error) {
    // The message and code only: the link itself must not reach the log.
    console.error("Email not sent:", error.code || "", error.message);
    return false;
  }
};

module.exports = { sendEmailLink, isEmailConfigured };
