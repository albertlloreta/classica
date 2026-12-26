/* Fet per construeix.sh: compositors amb retrat a img/ */
const RETRATS=new Set("albeniz bach bartok beethoven brahms bruckner chopin debussy dvorak falla granados handel haydn liszt mahler mendelssohn mompou monteverdi mozart mussorgski prokofiev rakhmaninov ravel schubert schumann sibelius stravinski txaikovski verdi vivaldi wagner xostakovitx".split(" "));
const retrat=(id,atributs)=>RETRATS.has(id)?`<img src="img/${id}.jpg" ${atributs}>`:'';
