"use client";
import { createContext, useContext, useEffect } from "react";
import { SessionProvider, useSession, signIn, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";

const AuthContext = createContext({});

function AuthWrapper({ children }) {
  const { data: session, status } = useSession();
  const loading = status === "loading";
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!session && pathname !== "/auth/login") {
        router.push("/auth/login");
      }
      if (session && pathname === "/auth/login") {
        router.push("/");
      }
    }
  }, [session, status, router, pathname, loading]);

  const login = async (provider = "google", options = {}) => {
    await signIn(provider, { callbackUrl: "/", ...options });
  };

  const logout = async () => {
    await signOut({ callbackUrl: "/auth/login" });
  };

  if (loading) {
     return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  // Prevent flash of protected content
  if (!session && pathname !== "/auth/login") {
    return null;
  }

  return (
    <AuthContext.Provider value={{ user: session?.user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }) {
  return (
    <SessionProvider>
      <AuthWrapper>{children}</AuthWrapper>
    </SessionProvider>
  );
}

export const useAuth = () => useContext(AuthContext);
