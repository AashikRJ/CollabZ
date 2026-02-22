using System.Net;

namespace Microproject.Services;

public sealed class EmailTemplateService : IEmailTemplateService
{
    private readonly string _appName;
    private readonly string _brandColor;
    private readonly string? _logoUrl;
    private readonly string _frontendUrl;

    public EmailTemplateService(IConfiguration config)
    {
        _appName     = config["Branding:AppName"]        ?? "CollabZ";
        _brandColor  = config["Branding:PrimaryColor"]   ?? "#3B82F6"; // Tailwind blue-500
        _logoUrl     = config["Branding:LogoUrl"];
        _frontendUrl = config["Branding:FrontendUrl"]    ?? "http://localhost:3000";
    }

    public (string Subject, string Html) Welcome(string displayName)
    {
        var subj = $"Welcome to {_appName} 🎉";
        var body = $@"
            <p>Hi {Enc(displayName)},</p>
            <p>Welcome to <b>{Enc(_appName)}</b>! You’re all set to share updates, recognize peers, and keep your team aligned.</p>
            <p><a class=""btn"" href=""{_frontendUrl}"">Open {_appName}</a></p>
            <p>If you have any questions, just reply to this email.</p>";
        return (subj, Wrap("Welcome aboard!", body));
    }

    public (string Subject, string Html) PasswordReset(string displayName, string resetLink)
    {
        var subj = $"{_appName} — Reset your password";
        var body = $@"
            <p>Hi {Enc(displayName)},</p>
            <p>We received a request to reset your password. Click the button below to continue.</p>
            <p><a class=""btn"" href=""{Enc(resetLink)}"">Reset Password</a></p>
            <p>If you didn’t request this, you can safely ignore this email.</p>";
        return (subj, Wrap("Password reset", body));
    }

    public (string Subject, string Html) RoleChanged(string displayName, string newRole)
    {
        var subj = $"{_appName} — Your role has changed";
        var body = $@"
            <p>Hi {Enc(displayName)},</p>
            <p>Your role has been updated to <b>{Enc(newRole)}</b>.</p>
            <p>You may need to sign out and back in for changes to take effect.</p>
            <p><a class=""btn"" href=""{_frontendUrl}"">Open {_appName}</a></p>";
        return (subj, Wrap("Role updated", body));
    }

    public (string Subject, string Html) PostApproved(string displayName, string postTitle, string? postLink = null)
    {
        var subj = $"{_appName} — Your post was approved 🎉";
        var link = string.IsNullOrWhiteSpace(postLink) ? "" :
            $@"<p><a class=""btn"" href=""{Enc(postLink!)}"">View Post</a></p>";

        var body = $@"
            <p>Hi {Enc(displayName)},</p>
            <p>Your post <b>{Enc(postTitle)}</b> was approved and is now visible to your audience.</p>
            {link}";
        return (subj, Wrap("Post approved", body));
    }

    public (string Subject, string Html) PostRejected(string displayName, string postTitle, string? reason)
    {
        var subj = $"{_appName} — Your post was not approved";
        var reasonHtml = string.IsNullOrWhiteSpace(reason) ? "" :
            $@"<p><b>Reason:</b> {Enc(reason!)}</p>";

        var body = $@"
            <p>Hi {Enc(displayName)},</p>
            <p>Your post <b>{Enc(postTitle)}</b> was not approved by a moderator.</p>
            {reasonHtml}
            ";
        return (subj, Wrap("Post not approved", body));
    }

    // ---------- helpers ----------

    private string Wrap(string title, string inner)
    {
        // simple, bulletproof table layout + inline styles + dark-mode friendly enough
        var logo = string.IsNullOrWhiteSpace(_logoUrl)
            ? ""
            : $@"<tr>
                    <td style=""padding:16px 24px;text-align:center"">
                        <img src=""{Enc(_logoUrl!)}"" alt=""{Enc(_appName)}"" style=""max-height:40px;"">
                    </td>
                 </tr>";

        return $@"<!doctype html>
<html>
<head>
  <meta charset=""utf-8"" />
  <meta name=""viewport"" content=""width=device-width,initial-scale=1"" />
  <title>{Enc(title)}</title>
  <style>
    .btn {{
      display:inline-block;
      background:{_brandColor};
      color:#fff !important;
      text-decoration:none;
      padding:10px 16px;
      border-radius:8px;
      font-weight:600;
    }}
    a {{ color:{_brandColor}; }}
  </style>
</head>
<body style=""margin:0;background:#f5f7fb;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif"">
  <table role=""presentation"" width=""100%"" cellpadding=""0"" cellspacing=""0"" style=""background:#f5f7fb"">
    <tr>
      <td align=""center"">
        <table role=""presentation"" width=""100%"" cellpadding=""0"" cellspacing=""0"" style=""max-width:640px;background:#fff;margin:24px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.06);overflow:hidden"">
          {logo}
          <tr>
            <td style=""padding:24px 24px 8px 24px"">
              <h1 style=""margin:0 0 4px;font-size:20px;color:#0f172a"">{Enc(title)}</h1>
              <p style=""margin:0 0 0;color:#64748b"">{Enc(_appName)}</p>
            </td>
          </tr>
          <tr>
            <td style=""padding:8px 24px 24px 24px;font-size:14px;line-height:1.7;color:#0f172a"">
              {inner}
              <hr style=""border:none;border-top:1px solid #e5e7eb;margin:24px 0"">
              <p style=""margin:0;color:#64748b"">You received this email because you have an account on {Enc(_appName)}.</p>
            </td>
          </tr>
        </table>
        <p style=""color:#94a3b8;font-size:12px;margin:8px 0 24px"">© {DateTime.UtcNow.Year} {Enc(_appName)}</p>
      </td>
    </tr>
  </table>
</body>
</html>";
    }

    private static string Enc(string s) => WebUtility.HtmlEncode(s);
}