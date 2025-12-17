import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { initAdmin } from "@/lib/firebase-admin";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    // Dev Login Provider (Only in Development)
    ...(process.env.NODE_ENV === "development" ? [
      CredentialsProvider({
        name: "Dev Login",
        credentials: {
          email: { label: "Email", type: "email", placeholder: "dev@example.com" }
        },
        async authorize(credentials) {
           // In dev, we just pass the email through. 
           // The global signIn callback will still verify it exists in DB.
           if (!credentials?.email) return null;
           return { id: "dev-user", name: "Dev User", email: credentials.email };
        }
      })
    ] : [])
  ],
  pages: {
    signIn: "/auth/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!user?.email) return false;
      
      // Allow Dev login to proceed to DB check
      // For Google, account.provider is 'google'
      // For Credentials, account.provider is 'credentials'
      
      const { db } = initAdmin();
      
      try {
        const snapshot = await db.collection("users")
          .where("email", "==", user.email)
          .limit(1)
          .get();
          
        return !snapshot.empty; // Allow if user exists
      } catch (error) {
        console.error("SignIn Error:", error);
        return false; // Deny on error
      }
    },
    async session({ session }) {
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
