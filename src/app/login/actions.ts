"use server";

import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { redirect } from "next/navigation";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!username || !password) return { error: "Username and password are required." };

  let user;
  try {
    user = await prisma.user.findUnique({ where: { username } });
  } catch (e) {
    console.error("loginAction: database error", e);
    return { error: "We couldn't reach the server. Please try again in a moment." };
  }

  if (!user) return { error: "Invalid credentials." };

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return { error: "Invalid credentials." };

  try {
    await createSession(user.id);
  } catch (e) {
    console.error("loginAction: could not start session", e);
    return { error: "We couldn't start your session. Please try again." };
  }

  redirect("/");
}
