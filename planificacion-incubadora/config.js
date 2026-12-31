/* Planificación semanal incubación · Lago Sofía
   Copiar estos dos datos desde Supabase (Project Settings > API Keys / Data API).
   Ambos son públicos por diseño: lo que protege el plan es la clave del equipo,
   que valida la base de datos (ver supabase.sql).
   NUNCA pegar aquí una clave "secret" o "service_role".
   Mientras estén vacíos, la página sigue funcionando con el enlace del equipo, como hasta ahora. */
window.SB_CONFIG = {
  url: "",        // https://xxxxxxxx.supabase.co
  key: "",        // sb_publishable_...  (o la antigua "anon public")
  segundos: 10    // cada cuánto se buscan los cambios de otras personas
};
