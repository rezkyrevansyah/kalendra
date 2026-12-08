import { redirect } from "next/navigation";
import { SignOut } from "@/auth/controls";
import { session } from "@/auth/server";

export default async function NoAccess() {
  if (!(await session())) redirect("/masuk");
  return <main className="center-page"><section className="panel">
    <h1>Belum punya akses unit</h1>
    <p>Hubungi admin agar akun Anda ditambahkan ke unit yang sesuai.</p>
    <SignOut />
  </section></main>;
}
