"use client";

import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {AtSign, Key, UserRound } from "lucide-react";
import { useNotification } from "../components/NotificationContext";
//import { registerUser } from "@/actions/auth"; // Adjust to "../../actions/auth" if needed

export default function AuthPage() {
  const { showNotification } = useNotification();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

 

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Note: Your auth.ts checks users.username, so we pass username (or email input value)
    const result = await signIn("credentials", {
      username: username ,
      password,
      redirect: false,
    });

    if (result?.error) {
      setLoading(false);
      setError("Check credentials and try again");
      return;
    }

    // Fetch updated session to read user.role for role-based routing
    const session = await getSession();
    setLoading(false);
    showNotification("User has logged in successfully", "success");

    switch (session?.user?.role) {
      case "gate_keeper":
        router.push("/visitors");
        break;
      case "reception":
        router.push("/inmates");
        break;
      case "do":
      case "hr":
      case "admin":
        router.push("/officers");
        break;
      default:
        router.push("/");
        break;
    }

    router.refresh();
  };

  return (
    <>
        <div className="flex flex-col mx-auto h-dvh">
          <form onSubmit={handleLogin} className="m-auto flex flex-col">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-primary bg-base-100 shrink-0 flex items-center justify-center p-1">
                <Image
                  src="/zcs.png"
                  alt="Zambia Correctional Service Crest"
                  width={56}
                  height={56}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-semibold tracking-wider uppercase">
                Republic of Zambia • Ministry of Home Affairs and Internal Security
              </div>
            </div>

            <h1 className="flex justify-center font-bold my-2">LOGIN</h1>

            <div className="input input-bordered flex items-center mx-auto my-2">
              <UserRound className="w-5 h-5 opacity-70" />
              <input
                className="mx-2 grow"
                placeholder="username"
                onChange={(e) => setUsername(e.target.value)}
                value={username}
                required
              />
            </div>

            <div className="input input-bordered flex items-center mx-auto">
              <Key className="w-5 h-5 opacity-70" />
              <input
                className="mx-2 grow"
                placeholder="password"
                type="password"
                onChange={(e) => setPassword(e.target.value)}
                value={password}
                required
              />
            </div>

            {error && (
              <div data-testid="error-message" className="text-error text-sm mx-auto py-2">
                {error}
              </div>
            )}

    
            <button
              data-testid="login-button"
              type="submit"
              className="btn btn-primary w-2xs mx-auto my-10"
              disabled={loading}
            >
              {loading && <span className="loading loading-spinner loading-sm"></span>}
              LOGIN
            </button>
          </form>
        </div>
    </>
  );
}
