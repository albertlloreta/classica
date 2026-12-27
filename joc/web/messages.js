// The codes of web/shared/errors.js and web/call.js, as text
export function message(t, error) {
  const texts = {
    room_not_found: t('No hi ha cap partida amb aquest codi.'),
    room_ended: t(
      "La partida s'ha acabat, o el servidor s'ha reiniciat. A l'ordinador hi trobaràs un codi nou.",
    ),
    wrong_key: t('Ja no ets en aquesta partida.'),
    room_full: t('Aquesta partida ja és plena.'),
    too_many_tries: t('Massa intents. Espera un minut i torna-ho a provar.'),
    too_many_rooms: t('Ara mateix hi ha massa partides. Torna-ho a provar més tard.'),
    no_connection: t("No s'ha pogut connectar amb el servidor."),
  };
  return texts[error] ?? t('Alguna cosa ha anat malament.');
}
