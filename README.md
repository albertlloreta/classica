# Cecília · Arxiu sonor de la música clàssica

Un arxiu per escoltar, situar i comparar la música clàssica, de l'edat mitjana fins avui, a partir de discos publicats pels segells.

https://cecilia.allr.cat

Web estàtica en HTML, CSS i JavaScript, sense dependències.

## Provar-la en local

Hi ha dues maneres:

- **Només la versió catalana:** `python3 -m http.server 8797` i obrir http://localhost:8797. No cal instal·lar res.
- **Català i anglès, com a producció:** `./desenvolupa.sh` (o `./desenvolupa.sh 8797` per triar el port) i obrir http://localhost:8797 o http://localhost:8797/en/. Cal tenir Node.js; la primera vegada `npx` baixa Wrangler.

Per què calen dues? La versió anglesa viu a `/en/…`, però no hi ha cap carpeta `en/`: a producció, el Worker de Cloudflare ([src/worker.js](src/worker.js)) treu el prefix, serveix els mateixos fitxers i reescriu el títol i les metadades de l'HTML; [i18n.js](i18n.js) tria l'idioma pel camí. Un servidor de fitxers com `http.server` no coneix aquesta regla i a `/en/` respon 404 (l'enllaç «English» no funciona). `desenvolupa.sh` executa el mateix Worker en local amb `wrangler dev`, davant dels fitxers del repositori, de manera que els canvis es veuen en recarregar sense cap pas de construcció. El fitxer [.assetsignore](.assetsignore) diu a Wrangler quines carpetes no ha de servir (`.git`, `scripts`…); el desplegament ([desplega.sh](desplega.sh)) no el fa servir.

Amb `http.server`, també es pot veure l'anglès afegint `?lang=en` a l'adreça, però els enllaços entre pàgines tornen al català.

## Llicència

El codi és programari lliure sota la llicència [GNU AGPL-3.0](LICENSE): el pots usar, estudiar, modificar i compartir, sempre que qualsevol versió derivada, també si s'ofereix com a web, es publiqui amb la mateixa llicència i amb el codi obert.

Els enregistraments són dels seus titulars: la web no n'allotja cap, i sonen des de YouTube (pistes publicades pels segells) o des d'Internet Archive (enregistraments lliures de drets). Les biografies i descripcions provenen de la Viquipèdia (CC BY-SA). Els retrats i les imatges d'època són de Wikimedia Commons, de domini públic, excepte la fotografia de Jordi Savall (G. Garitan, CC BY-SA 4.0). Les dades de compositors i obres parteixen d'Open Opus i Wikidata.

# English

## Cecília · Sound Archive of Classical Music

An archive for listening to, contextualizing, and comparing classical music—from the Middle Ages to the present day—based on recordings released by record labels.

https://cecilia.allr.cat

A static website built with HTML, CSS, and JavaScript, with no external dependencies.

## Running it locally

There are two ways:

- **Catalan version only:** `python3 -m http.server 8797` and open http://localhost:8797. Nothing to install.
- **Catalan and English, as in production:** `./desenvolupa.sh` (or `./desenvolupa.sh 8797` to choose the port) and open http://localhost:8797 or http://localhost:8797/en/. Requires Node.js; the first run downloads Wrangler via `npx`.

Why two? The English version lives at `/en/…`, but there is no `en/` folder: in production, the Cloudflare Worker ([src/worker.js](src/worker.js)) strips the prefix, serves the same files and rewrites the HTML title and metadata; [i18n.js](i18n.js) picks the language from the path. A plain file server such as `http.server` knows nothing of this rule and answers 404 at `/en/` (the "English" link does not work). `desenvolupa.sh` runs that same Worker locally with `wrangler dev`, in front of the repository files, so edits show up on reload with no build step. The [.assetsignore](.assetsignore) file tells Wrangler which folders not to serve (`.git`, `scripts`…); deployment ([desplega.sh](desplega.sh)) does not use it.

With `http.server`, English can also be viewed by adding `?lang=en` to the address, but links between pages fall back to Catalan.

## License

The code is free software licensed under the GNU AGPL-3.0. You are free to use, study, modify, and share it, provided that any derivative version—including those offered as a web service—is published under the same license and with its source code made available.

The recordings belong to their respective rights holders; the website does not host any files itself. Audio is streamed from YouTube (tracks published by record labels) or the Internet Archive (public domain/royalty-free recordings). Biographies and descriptions are sourced from Wikipedia (CC BY-SA). Portraits and historical images are from Wikimedia Commons and are in the public domain, with the exception of the photograph of Jordi Savall (by G. Garitan, CC BY-SA 4.0). Data regarding composers and musical works is drawn from Open Opus and Wikidata.
