import { getStore } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";

export async function authenticate(email: string, password: string) {
  const user = await getStore().findUserByEmail(email.trim());
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  return user;
}
