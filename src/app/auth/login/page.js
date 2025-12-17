"use client";
import { Button } from "@/app/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";
import { useState } from "react";

export default function LoginPage() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");

  const handleLogin = async (provider = "google") => {
    setLoading(true);
    try {
        if (provider === "credentials") {
            await login("credentials", { email });
        } else {
            await login("google");
        }
    } catch (error) {
        console.error("Login failed", error);
    } finally {
        setLoading(false);
    }
  };

  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-10 shadow-lg text-center">
        <div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">
            Investment Tracker
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sign in to manage your investments
          </p>
        </div>
        <div className="mt-8 space-y-4">
            <Button onClick={() => handleLogin("google")} disabled={loading} className="w-full" size="lg">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sign in with Google
            </Button>
            
            {isDev && (
                <div className="pt-4 border-t mt-4">
                    <p className="text-xs text-muted-foreground mb-2 uppercase font-semibold">Dev Login (Phone Testing)</p>
                    <div className="flex gap-2">
                        <input 
                            type="email" 
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            placeholder="Enter allowed email..."
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <Button 
                            onClick={() => handleLogin("credentials")} 
                            disabled={loading || !email} 
                            variant="secondary"
                        >
                             Dev Login
                        </Button>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
