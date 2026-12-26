import { createClient } from "@/lib/supabase/server";

export async function HouseholdChip() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: members } = await supabase.from("household_members").select("id, display_name").order("created_at");
  if (!members?.length) return null;
  const names = members.map((member) => String(member.display_name ?? "").split(/\s+/)[0]).filter(Boolean);

  return (
    <div className="mb-2 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-white">
      <div className="flex" aria-hidden="true">
        {names.slice(0, 2).map((name, index) => (
          <span key={`${name}-${index}`} className={`flex size-9 items-center justify-center rounded-full text-sm font-extrabold text-ink ${index ? "-ml-2.5 border-2 border-ink bg-lime-soft" : "bg-lime"}`}>{name[0]?.toLocaleUpperCase("pt-BR")}</span>
        ))}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold">{names.slice(0, 2).join(" e ")}</p>
        <p className="text-xs text-white/75">Casa dos dois</p>
      </div>
    </div>
  );
}
