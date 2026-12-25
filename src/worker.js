// Porta tancada mentre la web és en proves: autenticació bàsica amb el secret CLAU (qualsevol nom d'usuari).
const NEGA = () => new Response('Web en proves.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="classica", charset="UTF-8"', 'X-Robots-Tag': 'noindex' } });
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
export default {
  async fetch(req, env) {
    if (!env.CLAU) return NEGA();
    const h = req.headers.get('Authorization') || '';
    let pass = '';
    try { if (h.startsWith('Basic ')) pass = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), c => c.charCodeAt(0))).split(':').slice(1).join(':') } catch {}
    if (!igual(pass, env.CLAU)) return NEGA();
    const r = await env.ASSETS.fetch(req), res = new Response(r.body, r);
    res.headers.set('X-Robots-Tag', 'noindex');
    return res;
  }
};
