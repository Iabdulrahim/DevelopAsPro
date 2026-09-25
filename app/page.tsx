import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  await connection(); // always dynamic (reads the session cookie)
  let signedIn = false;
  try {
    signedIn = Boolean(await getCurrentUser());
  } catch (err) {
    console.error("[home] could not check session", err);
  }
  redirect(signedIn ? "/dashboard" : "/login");
}
