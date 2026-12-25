import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: string;
    facility?: number | null;
  }

  interface Session {
    user: {
      id: string;
      role?: string;
      facility?: number | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: string;
    facility?: number | null;
  }
}
