import NextAuth from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      username: string
      email?: string | null
      firstName?: string
      lastName?: string
      role?: "ADMIN" | "USER"
    }
  }

  interface User {
    id: string
    username: string
    email: string
    firstName?: string
    lastName?: string
    role?: "ADMIN" | "USER"
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    username: string
    firstName?: string
    lastName?: string
    role?: "ADMIN" | "USER"
  }
}