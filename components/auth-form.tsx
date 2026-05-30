"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AUTH_USER_QUERY_KEY } from "@/hooks/use-auth-user";
import { AuthUser } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface AuthFormProps {
  mode: "login" | "signup";
}

type AuthResponse = {
  user: AuthUser;
};

export function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const authMutation = useMutation({
    mutationFn: async () => {
      const payload = isSignup
        ? { name, email, password }
        : { email, password };

      const response = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      return data as AuthResponse;
    },
    onSuccess: ({ user }) => {
      queryClient.removeQueries({ queryKey: AUTH_USER_QUERY_KEY });
      queryClient.removeQueries({ queryKey: ["progress"] });
      queryClient.removeQueries({ queryKey: ["stats"] });
      queryClient.setQueryData(AUTH_USER_QUERY_KEY, user);
      router.push("/dashboard");
      router.refresh();
    },
    onError: (error: Error) => {
      toast({
        title: isSignup ? "Signup failed" : "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSignup) {
      if (!name.trim()) {
        toast({
          title: "Name required",
          description: "Please enter your name to continue.",
          variant: "destructive",
        });
        return;
      }

      if (password !== confirmPassword) {
        toast({
          title: "Passwords do not match",
          description: "Please make sure both password fields match.",
          variant: "destructive",
        });
        return;
      }
    }

    authMutation.mutate();
  };

  return (
    <Card className="w-full rounded-3xl border-border/60 shadow-xl shadow-black/5">
      <CardHeader className="space-y-3 text-center">
        <CardTitle className="text-3xl">
          {isSignup ? "Create your account" : "Welcome back"}
        </CardTitle>
        <CardDescription className="text-base">
          {isSignup
            ? "Save your progress, notes, and bookmarks with your own account."
            : "Sign in to continue tracking your DSA progress."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form className="space-y-5" onSubmit={handleSubmit}>
          {isSignup && (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="name">
                Name
              </label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                autoComplete="name"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="email">
              Email
            </label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="password">
              Password
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete={isSignup ? "new-password" : "current-password"}
            />
          </div>

          {isSignup && (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="confirm-password">
                Confirm Password
              </label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your password"
                autoComplete="new-password"
              />
            </div>
          )}

          <Button className="w-full" disabled={authMutation.isPending} type="submit">
            {authMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : isSignup ? (
              <UserPlus className="mr-2 h-4 w-4" />
            ) : (
              <LogIn className="mr-2 h-4 w-4" />
            )}
            {isSignup ? "Create Account" : "Login"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isSignup ? "Already have an account?" : "Need an account?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-medium text-primary hover:underline"
          >
            {isSignup ? "Login" : "Sign up"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
