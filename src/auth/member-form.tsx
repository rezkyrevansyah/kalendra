import { ActionForm } from "@/ui/action-form";
import { addMember } from "./member-actions";
import { roleLabels } from "./roles";

export function MemberForm({ unit }: { unit: string }) {
  return <ActionForm action={addMember.bind(null, unit)} label="Simpan anggota" className="form-stack focused-form" cancelTo={`/unit/${unit}/pengaturan`}>
    <section className="panel form-stack"><h2>Akses unit</h2>
    <label>Email kerja<input type="email" name="email" required /></label>
    <label>Peran<select name="role" defaultValue="anggota">{Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select></label>
    </section>
  </ActionForm>;
}
