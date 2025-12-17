"use client";
import { Button } from "@/app/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";
import { useState } from "react";

export default function LoginPage() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    await login();
    setLoading(false);
  };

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
        <div className="mt-8">
            <Button onClick={handleLogin} disabled={loading} className="w-full" size="lg">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sign in with Google
            </Button>
        </div>
      </div>
    </div>
  );
}
