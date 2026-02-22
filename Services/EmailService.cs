using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using MimeKit;
using MailKit.Net.Smtp;
using MailKit.Security;

namespace Microproject.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _cfg;
        private readonly IHttpClientFactory _httpFactory;

        public EmailService(IConfiguration cfg, IHttpClientFactory httpFactory)
        {
            _cfg = cfg;
            _httpFactory = httpFactory;
        }

        public async Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
        {
            var provider = _cfg["Email:Provider"] ?? "Smtp";

            if (provider.Equals("Brevo", StringComparison.OrdinalIgnoreCase))
            {
                await SendWithBrevoAsync(to, subject, htmlBody, ct);
                return;
            }

            if (provider.Equals("Smtp", StringComparison.OrdinalIgnoreCase))
            {
                await SendWithSmtpAsync(to, subject, htmlBody, ct);
                return;
            }

            throw new InvalidOperationException("Email:Provider not supported. Set Email:Provider to Smtp or Brevo.");
        }

        private async Task SendWithSmtpAsync(string to, string subject, string htmlBody, CancellationToken ct)
        {
            // Read SMTP settings from config
            var host = _cfg["Email:SmtpHost"];
            var portStr = _cfg["Email:Port"];
            var username = _cfg["Email:Username"];
            var password = _cfg["Email:Password"];

            // Prefer a verified real email as FromEmail for Gmail SMTP
            var fromEmail = _cfg["Email:FromEmail"] ?? _cfg["Email:Username"] ?? _cfg["Email:From"];
            var fromName = _cfg["Email:FromName"] ?? "CollabZ";

            if (string.IsNullOrWhiteSpace(host))
                throw new InvalidOperationException("Email:SmtpHost missing.");
            if (!int.TryParse(portStr, out var port))
                throw new InvalidOperationException("Email:Port missing/invalid.");
            if (string.IsNullOrWhiteSpace(username))
                throw new InvalidOperationException("Email:Username missing.");
            if (string.IsNullOrWhiteSpace(password))
                throw new InvalidOperationException("Email:Password missing.");
            if (string.IsNullOrWhiteSpace(fromEmail))
                throw new InvalidOperationException("Email:FromEmail missing.");

            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(fromName, fromEmail));
            message.To.Add(MailboxAddress.Parse(to));
            message.Subject = subject;

            var bodyBuilder = new BodyBuilder { HtmlBody = htmlBody };
            message.Body = bodyBuilder.ToMessageBody();

            using var client = new SmtpClient();

            // Gmail: STARTTLS on 587
            await client.ConnectAsync(host, port, SecureSocketOptions.StartTls, ct);

            await client.AuthenticateAsync(username, password, ct);

            await client.SendAsync(message, ct);

            await client.DisconnectAsync(true, ct);
        }

        // ---- Keep your Brevo method exactly as you already have it ----
        private async Task SendWithBrevoAsync(string to, string subject, string htmlBody, CancellationToken ct)
        {
            var apiKey = _cfg["Brevo:ApiKey"];
            var fromRaw = _cfg["Email:From"];

            if (string.IsNullOrWhiteSpace(apiKey))
                throw new InvalidOperationException("Brevo API key missing. Set Brevo:ApiKey.");

            if (string.IsNullOrWhiteSpace(fromRaw))
                throw new InvalidOperationException("Email:From missing.");

            var (fromEmail, fromName) = ParseFrom(fromRaw);

            var payload = new
            {
                sender = new { email = fromEmail, name = string.IsNullOrWhiteSpace(fromName) ? fromEmail : fromName },
                to = new[] { new { email = to } },
                subject = subject,
                htmlContent = htmlBody
            };

            var client = _httpFactory.CreateClient("emails");
            using var req = new System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Post, "v3/smtp/email");
            req.Headers.TryAddWithoutValidation("api-key", apiKey);
            req.Content = new System.Net.Http.StringContent(
                System.Text.Json.JsonSerializer.Serialize(payload),
                System.Text.Encoding.UTF8,
                "application/json"
            );

            using var res = await client.SendAsync(req, ct);
            var body = await res.Content.ReadAsStringAsync(ct);

            if (!res.IsSuccessStatusCode)
                throw new InvalidOperationException($"Brevo error {(int)res.StatusCode} {res.ReasonPhrase}: {body}");
        }

        private static (string email, string name) ParseFrom(string from)
        {
            var lt = from.IndexOf('<');
            var gt = from.IndexOf('>');
            if (lt >= 0 && gt > lt)
            {
                var name = from.Substring(0, lt).Trim().Trim('"');
                var email = from.Substring(lt + 1, gt - lt - 1).Trim();
                return (email, name);
            }
            return (from.Trim(), "");
        }
    }
}