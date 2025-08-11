import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcrypt"
import { connectMongoDB } from "@/lib/mongodb"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        identifier: { label: "Email of username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) return null

        const { identifier, password } = credentials

        const client = await connectMongoDB
        const db = client.db()

        const query = identifier.includes("@")
          ? { email: identifier.toLowerCase() }
          : { username: identifier }

        const user = await db.collection("users").findOne(query)

        if (!user || !user.password) throw new Error("Gebruiker niet gevonden of ongeldig.")

        const isValid = await bcrypt.compare(password, user.password)
        if (!isValid) throw new Error("Ongeldig wachtwoord")

        return {
          id: user._id.toString(),
          email: user.email,
          username: user.username,
          image: user.image,
          firstName: user.firstName,
          lastName: user.lastName,  
          role: user.role,
        }
      },
    }),
  ],

  session: { strategy: "jwt" },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.username = (user as any).username
        token.image = user.image
        token.firstName = (user as any).firstName || ""
        token.lastName = (user as any).lastName || ""
        token.role = (user as any).role || "USER"
      }
      return token
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.username = token.username as string
        session.user.image = token.image as string
        session.user.firstName = token.firstName as string
        session.user.lastName = token.lastName as string
        session.user.role = token.role as "ADMIN" | "USER"
      }
      return session
    },
  },

  pages: {
    signIn: "/login",
  },
}