import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { env, googleAuthEnabled } from "@/lib/env";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { verifyCredentials } from "@/lib/auth/credentials";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { loginSchema } from "@/lib/validation/auth";
import { UserModel } from "@backend/models/User";
import { LoyaltyAccountModel } from "@backend/models/LoyaltyAccount";

/**
 * Auth strategy (see DECISIONS.md): NextAuth v4, JWT session cookies (required
 * for the Credentials provider), no database adapter — our own UserModel is
 * the single source of truth for identity and roles. Google OAuth users are
 * upserted into Users on first sign-in via the jwt callback.
 */

function buildProviders(): NextAuthOptions["providers"] {
  const providers: NextAuthOptions["providers"] = [
    CredentialsProvider({
      name: "Email & password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Brute-force protection: 10 attempts / 10 minutes per IP+email.
        const ip = clientIpFrom(new Headers((req?.headers as Record<string, string>) ?? {}));
        const limited = rateLimit(`login:${ip}:${parsed.data.email}`, 10, 10 * 60 * 1000);
        if (!limited.ok) {
          logger.warn({ email: parsed.data.email, ip }, "login rate limit hit");
          return null;
        }

        return verifyCredentials(parsed.data.email, parsed.data.password);
      },
    }),
  ];

  if (googleAuthEnabled()) {
    const e = env();
    providers.push(
      GoogleProvider({
        clientId: e.GOOGLE_CLIENT_ID as string,
        clientSecret: e.GOOGLE_CLIENT_SECRET as string,
      }),
    );
  }

  return providers;
}

export const authOptions: NextAuthOptions = {
  providers: buildProviders(),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/account/login",
  },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      // Credentials sign-in: user comes from verifyCredentials.
      if (user && account?.provider === "credentials") {
        token.id = user.id;
        token.role = user.role;
        return token;
      }

      // Google sign-in: upsert into our Users collection (role: client).
      if (account?.provider === "google" && profile?.email) {
        await connectDb();
        const dbUser = await UserModel.findOneAndUpdate(
          { email: profile.email.toLowerCase() },
          {
            $setOnInsert: {
              name: profile.name ?? profile.email.split("@")[0],
              email: profile.email.toLowerCase(),
              role: "client",
            },
            $set: {
              emailVerifiedAt: new Date(),
              ...(profile.image ? { image: profile.image } : {}),
            },
          },
          { new: true, upsert: true },
        );
        await LoyaltyAccountModel.updateOne(
          { user: dbUser._id },
          { $setOnInsert: { user: dbUser._id } },
          { upsert: true },
        );
        token.id = dbUser._id.toString();
        token.role = dbUser.role;
        return token;
      }

      return token;
    },
    async session({ session, token }) {
      if (token.id) {
        // JWT sessions outlive the database: a user deleted (seed:reset,
        // admin removal) or deactivated after sign-in would otherwise keep a
        // fully working session and write orders/loyalty records against a
        // ghost id. Re-check the DB on every session read and sign them out.
        try {
          await connectDb();
          const dbUser = await UserModel.findById(token.id).select("name email role active").lean();
          if (!dbUser || dbUser.active === false) {
            return { ...session, user: undefined } as unknown as typeof session;
          }
          session.user.id = token.id;
          // Role and profile fields come from the DB, not the token — demotions
          // and self-service name changes apply immediately, not just at next login.
          session.user.role = dbUser.role;
          session.user.name = dbUser.name;
          session.user.email = dbUser.email;
        } catch (err) {
          logger.error({ err }, "session user re-validation failed");
          return { ...session, user: undefined } as unknown as typeof session;
        }
      }
      return session;
    },
  },
  secret: env().NEXTAUTH_SECRET,
};
