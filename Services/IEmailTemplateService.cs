namespace Microproject.Services;

public interface IEmailTemplateService
{
    (string Subject, string Html) Welcome(string displayName);
    (string Subject, string Html) PasswordReset(string displayName, string resetLink);
    (string Subject, string Html) RoleChanged(string displayName, string newRole);
    (string Subject, string Html) PostApproved(string displayName, string postTitle, string? postLink = null);
    (string Subject, string Html) PostRejected(string displayName, string postTitle, string? reason);
}