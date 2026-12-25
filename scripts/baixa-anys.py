"""Baixa les llistes d'obres de la Viquipèdia anglesa (número de catàleg i any) a brut/llistes/. D'una en una."""
import json,time,urllib.request,urllib.parse,urllib.error,pathlib,sys
A=pathlib.Path(__file__).parent; B=A/"brut/llistes"; B.mkdir(exist_ok=True)
T={"monteverdi":["List of compositions by Claudio Monteverdi","List of operas by Claudio Monteverdi"],"vivaldi":["List of compositions by Antonio Vivaldi","List of operas by Antonio Vivaldi"],"bach":["List of compositions by Johann Sebastian Bach","List of Bach cantatas","Bach-Werke-Verzeichnis"],"handel":["List of compositions by George Frideric Handel","List of operas by George Frideric Handel","List of cantatas by George Frideric Handel"],
"haydn":["List of compositions by Joseph Haydn","List of symphonies by Joseph Haydn","List of string quartets by Joseph Haydn","List of piano sonatas by Joseph Haydn","List of piano trios by Joseph Haydn","List of concertos by Joseph Haydn","List of masses by Joseph Haydn","List of operas by Joseph Haydn","Hoboken catalogue"],"mozart":["Köchel catalogue","List of compositions by Wolfgang Amadeus Mozart"],"beethoven":["List of compositions by Ludwig van Beethoven"],"schubert":["List of compositions by Franz Schubert","List of compositions by Franz Schubert by genre","Schubert Thematic Catalogue"],"mendelssohn":["List of compositions by Felix Mendelssohn"],"chopin":["List of compositions by Frédéric Chopin","List of compositions by Frédéric Chopin by genre","List of compositions by Frédéric Chopin by opus number"],"schumann":["List of compositions by Robert Schumann"],"liszt":["List of compositions by Franz Liszt"],"wagner":["List of compositions by Richard Wagner"],"verdi":["List of compositions by Giuseppe Verdi"],"bruckner":["List of compositions by Anton Bruckner"],"brahms":["List of compositions by Johannes Brahms","List of compositions by Johannes Brahms by opus number"],"mussorgski":["List of compositions by Modest Mussorgsky"],"txaikovski":["List of compositions by Pyotr Ilyich Tchaikovsky"],"dvorak":["List of compositions by Antonín Dvořák"],"mahler":["List of compositions by Gustav Mahler"],"albeniz":["List of compositions by Isaac Albéniz"],"debussy":["List of compositions by Claude Debussy"],"sibelius":["List of compositions by Jean Sibelius"],"granados":["List of compositions by Enrique Granados"],"rakhmaninov":["List of compositions by Sergei Rachmaninoff"],"ravel":["List of compositions by Maurice Ravel"],"falla":["List of compositions by Manuel de Falla"],"bartok":["List of compositions by Béla Bartók"],"stravinski":["List of compositions by Igor Stravinsky"],"prokofiev":["List of compositions by Sergei Prokofiev"],"mompou":["List of compositions by Federico Mompou","Federico Mompou"],"xostakovitx":["List of compositions by Dmitri Shostakovich"]}
for c,ts in T.items():
    for i,t in enumerate(ts):
        f=B/f"{c}-{i}.html"
        if f.exists(): continue
        for k in range(4):
            try:
                r=urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode(dict(action="parse",page=t,prop="text",redirects=1,format="json",formatversion=2)),headers={"User-Agent":"classica-local/0.1"}),timeout=90)
                j=json.load(r)
                if "parse" in j: f.write_text(j["parse"]["text"]); print(c,i,j["parse"]["title"],len(j["parse"]["text"]),flush=True)
                else: print("NO",c,t,flush=True)
                break
            except urllib.error.HTTPError as e: time.sleep(int(e.headers.get("retry-after") or 30))
            except Exception as e: print("ERR",t,e,flush=True); time.sleep(10)
        time.sleep(2)
