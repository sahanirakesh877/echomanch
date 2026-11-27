/**
 * Shared NextAuth session cookie naming — keep proxy `getToken` and authOptions in sync.
 * Keep this file free of Prisma/bcrypt so proxy.ts can import it safely.
 */

export function nextAuthUseSecureCookies() {
  return (
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VERCEL) ||
    (process.env.NEXTAUTH_URL ?? "").startsWith("https://")
  );
}

export function nextAuthSessionCookieName() {
  return nextAuthUseSecureCookies()
    ? "__Secure-next-auth.session-token"
    : "next-auth.session-token";
}
