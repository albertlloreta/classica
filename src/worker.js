// Adreça principal: cecilia.allr.cat. classica.allr.cat hi redirigeix (301) conservant camí i paràmetres; el navegador conserva el #hash.
// La versió amb autenticació bàsica (secret CLAU) és a l'historial del repositori.
// Versió anglesa: /en/... serveix els mateixos fitxers sense el prefix (l'idioma el tria i18n.js pel camí).
// A les pàgines HTML de /en/ es reescriuen lang, títol i metadades perquè cercadors i xarxes vegin l'anglès.
const META = {
  '/': ['Cecília · Classical music sound archive', 'An archive for listening to, comparing and placing classical music in context, from the Middle Ages to the present day, drawing on albums released by record labels.'],
  '/radio/': ['Radio · Cecília', 'Classical music radio around the clock, plus a custom station: choose periods, instruments and composers.'],
};
class Attr { constructor(a, v) { this.a = a; this.v = v; } element(e) { e.setAttribute(this.a, this.v); } }
class Text { constructor(v) { this.v = v; } element(e) { e.setInnerContent(this.v); } }

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname === 'classica.allr.cat') { u.hostname = 'cecilia.allr.cat'; return Response.redirect(u.toString(), 301); }
    if (u.pathname === '/en') return Response.redirect(u.origin + '/en/' + u.search, 301);
    if (!u.pathname.startsWith('/en/')) return env.ASSETS.fetch(req);

    let p = u.pathname.slice(3);
    if (p === '/legal.html') p = '/legal-en.html';
    const a = new URL(req.url); a.pathname = p;
    const r = await env.ASSETS.fetch(new Request(a, req));
    const m = META[p] || META[p.replace(/index\.html$/, '')];
    if (!m || !(r.headers.get('content-type') || '').includes('text/html')) return r;
    const url = 'https://cecilia.allr.cat' + u.pathname;
    return new HTMLRewriter()
      .on('html', new Attr('lang', 'en'))
      .on('title', new Text(m[0]))
      .on('meta[name="description"]', new Attr('content', m[1]))
      .on('meta[property="og:title"]', new Attr('content', m[0]))
      .on('meta[property="og:description"]', new Attr('content', m[1]))
      .on('meta[property="og:image:alt"]', new Attr('content', m[0]))
      .on('meta[property="og:image"]', new Attr('content', 'https://cecilia.allr.cat/img/og-en.jpg?2'))
      .on('meta[property="og:url"]', new Attr('content', url))
      .on('meta[property="og:locale"]', new Attr('content', 'en_GB'))
      .on('link[rel="canonical"]', new Attr('href', url))
      .transform(r);
  }
};
