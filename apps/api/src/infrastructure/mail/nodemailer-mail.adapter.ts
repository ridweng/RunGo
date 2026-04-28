import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer from "nodemailer";
import type { MailPort, SendEmailVerificationInput, SendTeamInviteAcceptedInput, SendTeamInviteInput } from "../../application/ports/mail";

@Injectable()
export class NodemailerMailAdapter implements MailPort {
  private readonly from: string;
  private readonly transporter: nodemailer.Transporter;

  constructor(config: ConfigService) {
    this.from = config.getOrThrow<string>("MAIL_FROM");
    const user = config.get<string>("SMTP_USER") ?? "";
    const pass = config.get<string>("SMTP_PASSWORD") ?? "";
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>("SMTP_HOST"),
      port: config.getOrThrow<number>("SMTP_PORT"),
      secure: config.get<boolean>("SMTP_SECURE") ?? false,
      ...(user ? { auth: { user, pass } } : {}),
    });
  }

  async sendEmailVerification(input: SendEmailVerificationInput) {
    await this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: "Verify your RunGo email",
      text: [
        `Hi ${input.username},`,
        "",
        "Verify your RunGo email address to finish creating your account.",
        `Verification link: ${input.verificationUrl}`,
        "",
        `This link expires in ${input.expiresInMinutes} minutes.`,
        "If you did not create a RunGo account, you can ignore this email.",
      ].join("\n"),
      html: this.renderTemplate({
        title: "Verify your RunGo email",
        eyebrow: "Runner access",
        greeting: `Hi ${this.escapeHtml(input.username)},`,
        body: "Verify your email address to activate your runner identity and join the territory conquest.",
        ctaLabel: "Verify email",
        ctaUrl: input.verificationUrl,
        footnote: `This link expires in ${input.expiresInMinutes} minutes. If you did not create a RunGo account, you can ignore this email.`,
      }),
    });
  }

  async sendTeamInvite(input: SendTeamInviteInput) {
    await this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: `${input.invitedByName} invited you to join ${input.teamName} on RunGo`,
      text: [
        `${input.invitedByName} invited you to join ${input.teamName} on RunGo.`,
        "",
        "Open RunGo, sign up or log in with this email, then open the team screen to accept or decline.",
        `RunGo: ${input.appUrl}`,
        "",
        `This invite expires in ${input.expiresInDays} days.`,
      ].join("\n"),
      html: this.renderTemplate({
        title: "Join the squad",
        eyebrow: "Team invite",
        greeting: `${this.escapeHtml(input.invitedByName)} wants you on ${this.escapeHtml(input.teamName)}.`,
        body: "Open RunGo with this email and accept the invitation from the team screen. Pending invites follow your email, even if you create the account later.",
        ctaLabel: "Open RunGo",
        ctaUrl: input.appUrl,
        footnote: `This invite expires in ${input.expiresInDays} days. Ignore it if you were not expecting a RunGo invitation.`,
      }),
    });
  }

  async sendTeamInviteAccepted(input: SendTeamInviteAcceptedInput) {
    await this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: `${input.invitedName} joined ${input.teamName} on RunGo`,
      text: `${input.invitedName} accepted your RunGo team invitation and joined ${input.teamName}.`,
      html: this.renderTemplate({
        title: "Invite accepted",
        eyebrow: "Team update",
        greeting: `${this.escapeHtml(input.invitedName)} joined ${this.escapeHtml(input.teamName)}.`,
        body: "Your squad has a new runner ready to push the map line and claim more territory.",
        ctaLabel: "Open RunGo",
        ctaUrl: "https://rungo.local",
        footnote: "You are receiving this because you sent a RunGo team invite.",
      }),
    });
  }

  private renderTemplate(input: { title: string; eyebrow: string; greeting: string; body: string; ctaLabel: string; ctaUrl: string; footnote: string }) {
    return `
      <div style="margin:0;padding:0;background:#05070c;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#05070c;padding:28px 12px;font-family:Inter,Arial,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid rgba(185,242,39,.28);border-radius:18px;overflow:hidden;background:#080d16;">
                <tr>
                  <td style="padding:28px;background:linear-gradient(135deg,#0b1220 0%,#101827 50%,#11251d 100%);">
                    <div style="color:#b9f227;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">${this.escapeHtml(input.eyebrow)}</div>
                    <h1 style="margin:10px 0 0;color:#f8fafc;font-size:34px;line-height:38px;font-weight:900;">${this.escapeHtml(input.title)}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px;color:#dbeafe;">
                    <p style="margin:0 0 14px;font-size:18px;line-height:28px;color:#f8fafc;">${input.greeting}</p>
                    <p style="margin:0 0 22px;font-size:15px;line-height:24px;color:#a8b3c7;">${this.escapeHtml(input.body)}</p>
                    <a href="${input.ctaUrl}" style="display:inline-block;background:#b9f227;color:#07100b;text-decoration:none;font-weight:900;padding:14px 18px;border-radius:10px;box-shadow:0 0 24px rgba(185,242,39,.25);">${this.escapeHtml(input.ctaLabel)}</a>
                    <p style="margin:24px 0 0;font-size:12px;line-height:19px;color:#7c8aa2;">${this.escapeHtml(input.footnote)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </div>
    `;
  }

  private escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#039;",
      };
      return entities[character] ?? character;
    });
  }
}
