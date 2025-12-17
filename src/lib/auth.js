import GoogleProvider from "next-auth/providers/google";
import { initAdmin } from "@/lib/firebase-admin";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  pages: {
    signIn: "/auth/login",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user?.email) return false;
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
