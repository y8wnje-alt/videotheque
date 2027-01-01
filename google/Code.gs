/* Ma vidéothèque - liste partagée dans cette feuille Google.
   1. Extensions > Apps Script, coller ce fichier, enregistrer.
   2. Exécuter la fonction « installer » une fois et accepter l'autorisation.
   3. Déployer > Nouveau déploiement > Application Web : exécuter en tant que « Moi », accès « Tout le monde ».
   4. Dans la feuille : menu Vidéothèque > Afficher le code. */
var ONGLET = 'Vidéothèque';
var ENTETES = ['Titre', 'Type', 'Année', 'Réalisation', 'Thèmes', 'État', 'Support', 'Où', 'Prêté à', 'Vu', 'Ajouté par', 'Identifiant', 'Reçu', 'Données (ne pas modifier)'];
var ID = 11, RECU = 12, JSONCOL = 13;

function onOpen() { SpreadsheetApp.getUi().createMenu('Vidéothèque').addItem('Afficher le code', 'afficherCode').addItem('Changer le code', 'changerCode').addToUi(); }

function installer() {
  var p = PropertiesService.getScriptProperties();
  p.setProperty('classeur', SpreadsheetApp.getActiveSpreadsheet().getId());
  if (!p.getProperty('code')) p.setProperty('code', nouveauCode_());
  feuille_();
}
function nouveauCode_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }
function afficherCode() { SpreadsheetApp.getUi().alert('Code de la vidéothèque', PropertiesService.getScriptProperties().getProperty('code') || 'Exécutez d\'abord la fonction « installer ».', SpreadsheetApp.getUi().ButtonSet.OK); }
function changerCode() { PropertiesService.getScriptProperties().setProperty('code', nouveauCode_()); afficherCode(); }

function feuille_() {
  var c = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('classeur'));
  var f = c.getSheetByName(ONGLET);
  if (!f) { f = c.insertSheet(ONGLET); f.getRange(1, 1, 1, ENTETES.length).setValues([ENTETES]).setFontWeight('bold'); f.setFrozenRows(1); }
  return f;
}
function reponse_(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return reponse_({ ok: false, erreur: 'Cette adresse sert uniquement à l\'application.' }); }

function doPost(e) {
  var verrou = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents), code = PropertiesService.getScriptProperties().getProperty('code');
    if (!code || q.code !== code) return reponse_({ ok: false, erreur: 'Code de partage refusé' });
    if (q.tele) return reponse_(tele_(CacheService.getScriptCache(), q.tele, Date.now()));
    if (!verrou.tryLock(20000)) return reponse_({ ok: false, erreur: 'Liste occupée, nouvel essai dans un instant' });
    return reponse_(traiter_(feuille_(), q.titres || [], Number(q.depuis) || 0, Date.now()));
  } catch (err) {
    return reponse_({ ok: false, erreur: 'Erreur de la feuille : ' + err.message });
  } finally { verrou.releaseLock(); }
}

/* Télécommande : messages temporaires entre le téléphone et l'application de la TV. Rien n'est écrit dans la feuille. */
function tele_(c, q, maintenant) {
  var lire = function (k) { var v = c.get('tele_' + k); return v ? JSON.parse(v) : null; }, poser = function (k, v, s) { c.put('tele_' + k, JSON.stringify(v), s); };
  if (q.qui === 'tv') {
    if (q.lot) { poser('lot_' + q.lot.id + '_' + q.lot.no, q.lot.films, 21600); if (q.lot.no === q.lot.sur - 1) poser('lots', { id: q.lot.id, sur: q.lot.sur }, 21600); }
    var s = q.etat || {}, o = lire('ordre'); s.vu = maintenant; poser('etat', s, 120);
    if (o) c.remove('tele_ordre');
    return { ok: true, ordre: o && maintenant - o.le < 60000 ? o : null };
  }
  if (q.ordre) poser('ordre', { action: String(q.ordre.action), i: Number(q.ordre.i) || 0, nom: String(q.ordre.nom || ''), le: maintenant }, 60);
  var l = lire('lots'), r = { ok: true, maintenant: maintenant, etat: lire('etat'), liste: l ? l.id : '' };
  if (q.catalogue && l) { r.films = []; for (var i = 0; i < l.sur; i++) r.films = r.films.concat(lire('lot_' + l.id + '_' + i) || []); }
  return r;
}

/* Garde la version la plus récente de chaque titre, puis renvoie tout ce qui a changé depuis « depuis ». */
function traiter_(f, titres, depuis, maintenant) {
  var n = f.getLastRow() - 1, L = n > 0 ? f.getRange(2, 1, n, ENTETES.length).getValues() : [], rang = {}, ajouts = [];
  L.forEach(function (l, i) { rang[l[ID]] = i; });
  titres.forEach(function (t) {
    if (!t || !/^(film|serie|libre)-[\w]+$/.test(t.id)) return;
    var j = JSON.stringify(t); if (j.length > 45000) return;
    var i = rang[t.id];
    if (i !== undefined && JSON.parse(L[i][JSONCOL]).maj > t.maj) { L[i][RECU] = String(maintenant); f.getRange(i + 2, RECU + 1).setValue(String(maintenant)); return; }
    var l = ligne_(t, maintenant, j);
    if (i === undefined) { rang[t.id] = L.length; L.push(l); ajouts.push(t.id); }
    else { L[i] = l; if (i < n) ecrire_(f, i + 2, [l]); }
  });
  if (ajouts.length) ecrire_(f, Math.max(n, 0) + 2, L.slice(Math.max(n, 0)));
  return { ok: true, horloge: maintenant, titres: L.filter(function (l) { return Number(l[RECU]) >= depuis; }).map(function (l) { return JSON.parse(l[JSONCOL]); }) };
}
function ecrire_(f, rangee, L) { f.getRange(rangee, 1, L.length, ENTETES.length).setNumberFormat('@').setValues(L); }
function ligne_(t, recu, j) {
  var ou = t.sup === 'Fichier' ? (t.dd || []).map(function (n) { return 'Disque dur ' + n; }).join(' + ') : t.lieu || '';
  return [t.t, t.type === 'serie' ? 'Série' : 'Film', t.a || '', (t.r || []).join(', '), (t.g || []).join(', '), t.suppr ? 'Retiré' : t.etat === 'p' ? 'Possédé' : 'À acheter', t.sup || '', ou, t.pret || '', t.vu ? 'Oui' : '', t.par || '', t.id, recu, j]
    .map(function (v) { v = String(v == null ? '' : v); return /^[=+@]/.test(v) ? ' ' + v : v; });
}
if (typeof module !== 'undefined') module.exports = { traiter_: traiter_, tele_: tele_, ligne_: ligne_ };
