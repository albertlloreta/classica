// Web oberta i indexable (2026-12-25). La versió amb autenticació bàsica (secret CLAU) és a l'historial del repositori.
export default {
  async fetch(req, env) {
    return env.ASSETS.fetch(req);
  }
};
