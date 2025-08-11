// lib/auth.ts
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { connectMongoDB } from "@/lib/mongodb";

const CI = { locale: "en", strength: 2 } as const;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        identifier: { label: "Email of username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) return null;
        const { identifier, password } = credentials;

        const client = await connectMongoDB;
        const db = client.db();

        // Case-insensitive filter (werkt voor email of username)
        const isEmail = identifier.includes("@");
        const filter = isEmail
          ? { email: { $regex: `^${identifier}$`, $options: "i" } }
          : { username: { $regex: `^${identifier}$`, $options: "i" } };

        const user = await db.collection("users").findOne(filter, { collation: CI });
        if (!user) throw new Error("Gebruiker niet gevonden");
        if (user.isActive === false) throw new Error("Account gedeactiveerd");

        // ✅ let op: gebruik passwordHash
        const ok = await bcrypt.compare(password, user.passwordHash ?? "");
        if (!ok) throw new Error("Ongeldig wachtwoord");

        return {
          id: user._id.toString(),
          email: user.email,
          username: user.username,
          image: user.image ?? null,
          firstName: user.firstName ?? "",
          lastName: user.lastName ?? "",
          role: user.role ?? "USER",
        };
      },
    }),
  ],

  session: { strategy: "jwt" },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.username = (user as any).username;
        token.image = (user as any).image ?? null;
        token.firstName = (user as any).firstName || "";
        token.lastName = (user as any).lastName || "";
        token.role = ((user as any).role as "ADMIN" | "USER") || "USER";
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.firstName = (token.firstName as string) || "";
        session.user.lastName = (token.lastName as string) || "";
        session.user.role = (token.role as "ADMIN" | "USER") || "USER";
      }
      return session;
    },
  },

  pages: { signIn: "/login" },
};
