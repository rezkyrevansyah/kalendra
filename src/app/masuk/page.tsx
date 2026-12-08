import { redirect } from "next/navigation";
import { SignIn } from "@/auth/controls";
import { session } from "@/auth/server";
import { returnPath } from "@/auth/return-path";
import { BaznasLogo, KalendraLogo } from "@/ui/brand";

export const metadata = { title: "Masuk" };

export default async function Login({ searchParams }: PageProps<"/masuk">) {
  const returnTo = returnPath((await searchParams).kembali) ?? "/agenda";
  if (await session()) redirect(returnTo);
  return <main className="login">
    <section className="login-brand" aria-label="Kalendra">
      <div className="login-product">
        <div className="login-mark"><KalendraLogo size={104} /></div>
        <p className="wordmark">Kalendra</p>
        <p className="brand-description">Kanal Elektronik Jadwal dan Rencana</p>
        <div className="brand-partner"><BaznasLogo width={48} height={36} />Oleh BAZNAS RI</div>
      </div>
      <p className="brand-footer">Agenda dan tindak lanjut internal BAZNAS</p>
    </section>
    <section className="login-main"><div className="login-card">
      <div className="mobile-login-brand">
        <div className="brand"><KalendraLogo size={55} />Kalendra</div>
        <div className="brand-partner"><BaznasLogo width={38} height={29} />Oleh BAZNAS RI</div>
        <p className="brand-description">Kanal Elektronik Jadwal dan Rencana</p>
      </div>
      <h1>Masuk ke Kalendra</h1>
      <p className="login-description">Gunakan email kerja BAZNAS.</p>
      <SignIn returnTo={returnTo} />
      <small>Belum punya akses? Hubungi admin unit Anda.</small>
    </div></section>
  </main>;
}
