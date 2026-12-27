// Edge Function: administración de usuarios. Solo puede invocarla un administrador activo.
// Usa la clave de servicio, que nunca debe estar en el navegador.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*", // en producción: reemplazar por el dominio del sitio
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: caller } = await admin.auth.getUser(token);
    if (!caller?.user) return json({ error: "No autenticado." }, 401);
    const { data: me } = await admin.from("profiles").select("role,active").eq("id", caller.user.id).single();
    if (!me || me.role !== "admin" || !me.active) return json({ error: "Sin permiso." }, 403);

    const b = await req.json();
    const domain = Deno.env.get("EMAIL_DOMAIN") ?? "alumnos.escueladeconductoresclaudio.com";

    if (b.action === "create") {
      const username = String(b.username ?? "").trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: "Usuario inválido: 3 a 30 letras, números, punto o guion." }, 400);
      if (String(b.password ?? "").length < 8) return json({ error: "La contraseña debe tener al menos 8 caracteres." }, 400);
      const { error } = await admin.auth.admin.createUser({
        email: `${username}@${domain}`,
        password: b.password,
        email_confirm: true,
        user_metadata: { username, full_name: b.full_name ?? "", course: b.course ?? "", phone: b.phone ?? "", municipality: b.municipality === "campana" ? "campana" : "zarate" },
      });
      if (error) return json({ error: error.message.includes("already") ? "Ese usuario ya existe." : error.message }, 400);
      return json({ ok: true });
    }
    if (b.action === "reset_password") {
      if (String(b.password ?? "").length < 8) return json({ error: "La contraseña debe tener al menos 8 caracteres." }, 400);
      const { error } = await admin.auth.admin.updateUserById(b.id, { password: b.password });
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    if (b.action === "set_active") {
      await admin.from("profiles").update({ active: !!b.active }).eq("id", b.id);
      const { error } = await admin.auth.admin.updateUserById(b.id, { ban_duration: b.active ? "none" : "876000h" });
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    if (b.action === "delete") {
      if (b.id === caller.user.id) return json({ error: "No podés eliminar tu propia cuenta." }, 400);
      const { error } = await admin.auth.admin.deleteUser(b.id);
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    return json({ error: "Acción desconocida." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
