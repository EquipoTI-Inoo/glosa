import { getStore } from "@/lib/db";
import { DUMMY_PASSWORD_HASH, MAX_PASSWORD_LENGTH, verifyPasswordAsync } from "@/lib/auth/password";

export async function authenticate(email: string, password: string) {
  if (!password || password.length > MAX_PASSWORD_LENGTH) return null;
  const user = await getStore().findUserByEmail(email.trim());
  if (!user || user.active === false) {
    await verifyPasswordAsync(password, DUMMY_PASSWORD_HASH);
    return null;
  }
  const valid = await verifyPasswordAsync(password, user.passwordHash);
  return valid ? user : null;
}
