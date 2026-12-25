// Adreça principal: cecilia.allr.cat. classica.allr.cat hi redirigeix (301) conservant camí i paràmetres; el navegador conserva el #hash.
// La versió amb autenticació bàsica (secret CLAU) és a l'historial del repositori.
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname === 'classica.allr.cat') { u.hostname = 'cecilia.allr.cat'; return Response.redirect(u.toString(), 301); }
    return env.ASSETS.fetch(req);
  }
};
