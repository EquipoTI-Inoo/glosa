import type { Metadata } from "next";
import { LoginView } from "@/components/login/LoginView";
import { AuthProvider } from "@/lib/auth/AuthProvider";

export const metadata: Metadata = {
  title: "Ingresar | LexIA",
  description: "Acceso a la plataforma LexIA para estudios jurídicos.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function LoginPage() {
  return (
    <AuthProvider>
      <LoginView />
    </AuthProvider>
  );
}
