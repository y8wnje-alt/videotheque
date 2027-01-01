/* Affichage et actions. Règles : logique.js ; accès extérieurs : services.js. */
{
const VERSION = "1.3";
// Une ligne par version : affichée à la première ouverture après la mise à jour, jusqu'à « J'ai compris ».
const NOTES = [
  ["1.3", ["Un bouton « Lire sur la TV » dans la fiche des titres que vous avez : le film démarre sur la TV, si l'application y est ouverte.", "Pour une série, vous choisissez l'épisode.", "La télécommande (pause, avance, arrêt) s'ouvre depuis la même fiche."]],
  ["1.2", ["Un bouton « Retirer » sur chaque titre de la liste « À ajouter », avec la possibilité d'annuler.", "Les numéros de disque dur ont disparu : un film en fichier est simplement indiqué « Fichier ».", "« Lire un disque dur » s'appelle « Lire un dossier de films » et ne demande plus de numéro."]],
  ["1.1", ["La collection s'ouvre sur les derniers ajouts.", "Le classement et les filtres tiennent sur une ligne : touchez-la pour les déplier.", "« À acheter » s'appelle maintenant « À ajouter »."]],
  ["1.0", ["Première version."]]
];
const SUP = ["DVD", "Blu-ray", "4K", "Fichier", "Achat en ligne"], LOT = 40;
const { norm, manque } = Logique, $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt() + ";");
let B = {}, att = {}, offres = {}, depuis = 0, X = {}; // titres, à envoyer, streaming (propre à l'appareil), horloge du partage, résultats internet
let E = { o: "col", type: "tout", par: "n", val: "", filtre: "", outils: false, q: "", soir: { d: 0, g: "", nv: 1, id: null }, lot: null, dest: "p" };
let W = { q: "", L: [], msg: "" }, cur = null, seq = 0;

/* --- Données --- */
const tous = () => Object.values(B).filter(f => !f.suppr && f.etat), pos = () => tous().filter(f => f.etat === "p"), ach = () => tous().filter(f => f.etat === "a");
const get = id => B[id] && !B[id].suppr ? B[id] : X[id] ? X[id] : B[id];
const garder = () => Memoire.ecrire("base", { B, att, depuis, offres }).catch(() => message("! L'enregistrement a échoué : la mémoire de l'appareil est peut-être pleine."));
function modif(f, ch) {
  const l = B[f.id], n = { ...f, ...ch, maj: Math.max(Date.now(), ((l && l.maj) || 0) + 1) };
  delete n.pop; if (!("suppr" in ch)) delete n.suppr;
  B[f.id] = n; att[f.id] = 1; garder(); planifier(); return n;
}
function placer(f, e, ch = {}) {
  const base = { sup: f.sup || "Blu-ray", ok: f.ok || [], par: f.par || Config.c.prenom || "", ajout: !f.suppr && f.etat === e && f.ajout || Date.now(), etat: e, ...ch };
  if (e === "p") { base.fort = 0; if (f.type === "serie" && f.s === 1) base.ok = [1]; }
  return modif(f, base);
}
async function completer(f) { return f.infoMaj || f.id.startsWith("libre-") ? f : { ...f, ...Logique.fiche(f.type, await Tmdb.detail(f.type, f.id)) }; }

/* --- Partage en famille --- */
let minuteur, enCours = false, encore = false;
const etat = t => { $("#etat").textContent = t; };
const planifier = () => { clearTimeout(minuteur); minuteur = setTimeout(synchro, 1200); };
async function synchro() {
  if (!Config.c.url) return etat("");
  if (enCours) { encore = true; return; }
  enCours = true; etat("Partage…");
  try {
    let n = 0;
    do {
      encore = false;
      const lot = Object.keys(att).filter(id => B[id]).slice(0, 100), env = {}; lot.forEach(id => env[id] = B[id].maj);
      const r = await Partage.envoyer(lot.map(id => B[id]), depuis);
      n += Logique.fusion(B, att, env, r.titres || []); depuis = r.horloge || depuis;
      for (const id in att) if (!B[id]) delete att[id];
      await garder();
    } while (Object.keys(att).length || encore);
    etat("✓ À jour");
    if (n && E.o !== "reg" && !($("#lot") && $("#lot").value) && !$("#dlg").open && !["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement.tagName)) dessine();
  } catch (e) { etat("! " + e.message); return false; } finally { enCours = false; }
  return true;
}

/* --- Entretien : informations et streaming --- */
const JOUR = 864e5, auj = () => new Date().toLocaleDateString("fr-CA");
async function entretien() {
  if (!Config.c.tmdb || !navigator.onLine) return;
  const vieux = tous().filter(f => f.infoMaj && Date.now() - f.infoMaj > (f.cours ? 30 : 150) * JOUR).slice(0, 10);
  for (const f of vieux) try { const n = Logique.fiche(f.type, await Tmdb.detail(f.type, f.id)); if (f.affP) n.aff = B[f.id].aff; modif(B[f.id], n); } catch (e) { return; }
}
let veille = false;
async function verifierOffres() {
  if (veille || !Config.c.tmdb || !navigator.onLine) return;
  veille = true;
  try {
    for (const f of ach().filter(f => !f.id.startsWith("libre-") && (offres[f.id] || {}).j !== auj()).slice(0, 60)) {
      const n = Logique.streaming(await Tmdb.offres(f)), v = offres[f.id];
      offres[f.id] = { j: auj(), n, neuf: n.length && v && !v.n.length ? auj() : v && v.neuf && n.length ? v.neuf : "" };
      const z = document.querySelector(`[data-offre="${f.id}"]`); if (z) z.innerHTML = offre(f);
    }
    garder();
  } catch (e) { /* nouvel essai à la prochaine ouverture */ } finally { veille = false; }
}
const offre = f => { const o = offres[f.id]; return !o ? "" : o.n.length ? `<span class="ok">${o.neuf && Date.now() - new Date(o.neuf) < 14 * JOUR ? "★ Nouveau : d" : "✓ D"}isponible en streaming sur ${esc(o.n.slice(0, 4).join(", "))}</span>` : '<span class="doux">Pas en streaming inclus en France</span>'; };

/* --- Éléments d'affichage --- */
const T = { "Science-Fiction": ["#123a63", "#35b4c9"], Horreur: ["#3d0f1e", "#d9573f"], Action: ["#6b2412", "#f29a38"], Aventure: ["#14513f", "#e6c15a"], "Comédie": ["#a8481c", "#ffd46b"], Drame: ["#2e2a57", "#9b8ce0"], Animation: ["#1d5a8a", "#ff9fb5"], Policier: ["#2b3a33", "#a7c957"], Romance: ["#7a1f45", "#ffb3c7"], Fantastique: ["#3a1f5c", "#c99bff"], Thriller: ["#2a2f38", "#e4ddc8"] };
const art = f => {
  const [c, a] = T[(f.g || []).find(g => T[g])] || T.Drame, h = [...f.id].reduce((s, x) => (s * 31 + x.charCodeAt()) >>> 0, 7), x = 50 + h % 101, y = 90 + h % 60;
  const s = [`<circle cx="${x}" cy="${y}" r="52" fill="${a}"/>`, [0, 1, 2, 3, 4].map(i => `<circle cx="${x}" cy="${y}" r="${20 + i * 26}" fill="none" stroke="${a}" stroke-width="9" opacity="${1 - i * .15}"/>`).join(""), `<path d="M0 230L${x} 80L190 230z" fill="${a}"/>`, `<path d="M0 0H200L0 ${200 + y}z" fill="${a}"/>`][h % 4];
  return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="300" fill="${c}"/>${s}</svg>`;
};
const image = (f, w = 342) => f.aff ? `<img src="https://image.tmdb.org/t/p/w${w}${f.aff}" alt="" loading="lazy">` : "";
const possede = f => f && !f.suppr && f.etat === "p";
const jaq = f => `<button class="jaq" data-f="${f.id}" aria-label="${esc(f.t)}${f.a ? ", " + f.a : ""}">${art(f)}${image(f)}${possede(f) ? `<span class="b">${f.pret ? "Prêté" : esc(f.sup)}</span>${f.vu ? '<span class="b d" title="Vu">✓</span>' : ""}` : ""}<span class="t">${esc(f.t)}</span></button>`;
const duree = f => f.type === "serie" ? f.s ? f.s + (f.s > 1 ? " saisons" : " saison") : "" : f.d ? Math.floor(f.d / 60) + " h " + String(f.d % 60).padStart(2, "0") : "";
const meta = f => [f.type === "serie" ? "Série" : "Film", f.a, duree(f)].filter(Boolean).join(" · ");
const ou = f => f.sup === "Fichier" ? "" : f.lieu || "";
const plein = (L, d) => L && L.length ? L : [d];
const dec = a => a ? (a - a % 10) + " – " + (a - a % 10 + 9) : "Date inconnue";
const cle = { g: f => plein(f.g, "Sans thème"), a: f => [dec(f.a)], r: f => f.r || [], c: f => f.c || [], s: f => [f.sup], l: f => [f.sup === "Fichier" ? "Fichier" : ou(f) || "Non rangé"] };
const compte = (L, k) => { const m = new Map(); L.forEach(f => cle[k](f).forEach(v => m.has(v) ? m.get(v).push(f) : m.set(v, [f]))); return [...m].sort((x, y) => k === "a" ? y[0].localeCompare(x[0]) : k === "l" ? x[0].localeCompare(y[0], "fr", { numeric: true }) : y[1].length - x[1].length || x[0].localeCompare(y[0], "fr")); };
const alpha = L => [...L].sort((a, b) => a.t.localeCompare(b.t, "fr", { numeric: true }));
const GRILLE = [["n", "Derniers ajouts"], ["t", "Titre (A à Z)"]], RAYONS = [["g", "Thème"], ["a", "Date de sortie"], ["c", "Acteur"], ["r", "Réalisateur"], ["s", "Support"], ["l", "Lieu"]];
const puce = (k, v, t, on) => `<button class="puce" data-${k}="${esc(v)}" aria-pressed="${!!on}">${esc(t)}</button>`;
const opt = (L, v) => L.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? " selected" : ""}>${esc(b)}</option>`).join("");
const attention = t => `<p class="attention">! ${esc(t)}</p>`;
const message = t => { $("#note").innerHTML = `<div class="message"><p>${esc(t)}</p><button class="bouton" data-ok="1">OK</button></div>`; };

const CLE_V = "videotheque_version", noterVersion = () => { try { localStorage.setItem(CLE_V, VERSION); } catch (e) { } };
function nouveautes() {
  let v; try { v = localStorage.getItem(CLE_V); } catch (e) { return; }
  if (!v) return noterVersion(); // première installation : rien à annoncer
  const i = NOTES.findIndex(n => n[0] === v), L = NOTES.slice(0, i < 0 ? 1 : i); if (!L.length) return;
  $("#note").innerHTML = `<section class="carte" role="status"><h2>Mise à jour : version ${VERSION}</h2><ul class="nouveautes">${L.flatMap(n => n[1]).map(t => `<li>${esc(t)}</li>`).join("")}</ul><button class="bouton principal" data-maj="1">J'ai compris</button></section>`;
}

const V = {
  col() {
    if (!pos().length) return `<section class="carte"><h2>Votre vidéothèque est vide</h2><p>Tapez un titre dans la recherche, ou ajoutez-en beaucoup d'un coup.</p><div class="puces"><button class="bouton principal" data-o="ach">Ajouter plusieurs titres</button>${Config.c.tmdb ? "" : '<button class="bouton" data-o="reg">Régler la connexion d\'abord</button>'}</div></section>`;
    const F = { nv: f => !f.vu, pr: f => f.pret, inc: f => manque(f).length }, N = pos().filter(f => E.type === "tout" || f.type === E.type), L = N.filter(f => !E.filtre || F[E.filtre](f));
    const G = E.par === "t" || E.par === "n" ? [] : compte(L, E.par), val = G.some(x => x[0] === E.val) ? E.val : "", gr = L => `<div class="grille">${L.map(jaq).join("")}</div>`;
    const M = val ? `<section class="carte"><div class="titre"><h2>${esc(val)}</h2></div>${gr(alpha(L.filter(f => cle[E.par](f).includes(val))))}</section>`
      : !L.length ? '<div class="message">Aucun titre avec ces filtres.</div>'
      : "gasl".includes(E.par) ? G.map(([n, l]) => `<section class="carte"><div class="titre"><h2>${esc(n)}</h2><span class="doux">${l.length}</span></div><div class="rayon">${alpha(l).slice(0, 30).map(jaq).join("")}</div>${l.length > 30 ? `<button class="bouton" data-val="${esc(n)}">Voir les ${l.length} titres</button>` : ""}</section>`).join("")
      : `<section class="carte">${gr(E.par === "n" ? [...L].sort((a, b) => (b.ajout || 0) - (a.ajout || 0)) : alpha(L))}</section>`;
    const TY = [["tout", "Tout"], ["film", "Films"], ["serie", "Séries"]], FI = [["nv", "Pas encore vus"], ["pr", "Prêtés"], ["inc", "Séries incomplètes"]], nom = (L, k) => L.find(x => x[0] === k)[1], n = val ? L.filter(f => cle[E.par](f).includes(val)).length : L.length;
    const actif = [E.type !== "tout" && nom(TY, E.type), E.filtre && nom(FI, E.filtre)].filter(Boolean), ordre = val || nom([...GRILLE, ...RAYONS], E.par);
    return `<section class="carte classement"><div class="barreau"><button id="classer" aria-expanded="${E.outils}" aria-controls="outils"><span class="resume"><b>${esc(ordre)}</b>${actif.map(t => " · " + esc(t)).join("")}</span><span class="doux">${n} titre${n > 1 ? "s" : ""}</span><span class="fleche" aria-hidden="true">▾</span></button>${actif.length || val ? '<button class="bouton" id="toutvoir" aria-label="Retirer les filtres" title="Retirer les filtres">×</button>' : ""}</div>
      ${E.outils ? `<div class="outils" id="outils"><div class="segment" role="group" aria-label="Type">${TY.map(([v, t]) => `<button data-type="${v}" aria-pressed="${E.type === v}">${t}</button>`).join("")}</div>
      <label class="doux">Classer par<select class="champ" id="par"><optgroup label="Tous les titres à la suite">${opt(GRILLE, E.par)}</optgroup><optgroup label="Regroupés">${opt(RAYONS, E.par)}</optgroup></select></label>
      ${G.length ? `<label class="doux">${nom(RAYONS, E.par)}<select class="champ" id="val">${opt([["", "Tous"], ...G.filter((x, i) => i < 200 || x[0] === val).map(([n, l]) => [n, n + " (" + l.length + ")"])], val)}</select></label>` : ""}
      <div class="puces">${FI.map(([k, t]) => { const c = N.filter(F[k]).length; return c || E.filtre === k ? puce("filtre", k, t + " · " + c, E.filtre === k) : ""; }).join("")}</div>
      ${G.length > 200 ? '<div class="doux">Les 200 premiers noms. Pour les autres, tapez le nom dans la recherche.</div>' : ""}</div>` : ""}</section>${M}`;
  },
  ach() {
    const L = ach().sort((a, b) => (b.fort || 0) - (a.fort || 0) || (b.ajout || 0) - (a.ajout || 0)), I = pos().filter(f => manque(f).length);
    return `<div class="cols"><section class="carte"><div class="titre"><h2>À ajouter</h2><span class="doux">${L.length} titre${L.length > 1 ? "s" : ""}</span></div>
      ${L.map(f => `<div class="res">${jaq(f)}<div><strong>${esc(f.t)}</strong><br><span class="doux">${meta(f)} · en ${esc(f.sup)}${f.par ? " · demandé par " + esc(f.par) : ""}</span>${f.fort ? '<br><span class="attention">! Priorité</span>' : ""}<div data-offre="${f.id}">${offre(f)}</div></div><div class="act"><button class="bouton principal" data-achete="${f.id}">✓ Ajouté</button><button class="bouton" data-fort="${f.id}">${f.fort ? "Enlever la priorité" : "Prioritaire"}</button><button class="bouton retrait" data-oter="${f.id}" aria-label="Retirer ${esc(f.t)} de la liste">Retirer</button></div></div>`).join("") || '<p class="doux">La liste est vide. Cherchez un titre en haut pour l\'ajouter.</p>'}
      ${L.length ? '<p class="doux">Disponibilité en streaming : données <a href="https://www.justwatch.com/fr">JustWatch</a>.</p>' : ""}</section>
      <div class="vue">${I.length ? `<section class="carte"><h2>Saisons manquantes</h2>${I.map(f => `<div class="res">${jaq(f)}<div><strong>${esc(f.t)}</strong><br><span class="attention">! Il manque ${manque(f).length > 1 ? "les saisons" : "la saison"} ${manque(f).join(", ")}</span></div><div class="act"><button class="bouton" data-f="${f.id}">Cocher les saisons</button></div></div>`).join("")}</section>` : ""}
      <section class="carte" id="lotzone">${lotVue()}</section></div></div>`;
  },
  soir() {
    const s = E.soir, G = compte(pos(), "g").map(x => x[0]), f = B[s.id];
    return `<section class="carte vue"><h2>Que regarder ce soir ?</h2><div class="outils"><label class="doux">Temps disponible<select class="champ" id="sd">${opt([[0, "Peu importe"], [105, "Moins de 1 h 45"], [130, "Moins de 2 h 10"]], s.d)}</select></label><label class="doux">Thème<select class="champ" id="sg">${opt([["", "Tous"], ...G.map(g => [g, g])], s.g)}</select></label>${puce("nv", "1", "Pas encore vus", s.nv)}<button class="bouton principal" id="tirer">Tirer au sort</button></div></section>
      ${f && !f.suppr ? `<section class="carte soir">${jaq(f)}<div><h2>${esc(f.t)}</h2><p class="doux">${meta(f)} · ${esc((f.g || []).join(", "))}</p><p>${esc(f.res)}</p><p><b>${esc(cle.l(f)[0])}</b>${f.sup === "Fichier" ? "" : " · " + esc(f.sup)}</p></div></section>` : s.vide ? '<div class="message attention">! Aucun titre ne correspond. Élargissez les critères.</div>' : ""}`;
  },
  bil() {
    const L = pos(), fi = L.filter(f => f.type === "film"), h = fi.reduce((s, f) => s + (f.d || 0), 0), pr = L.filter(f => f.pret);
    const c = (n, t) => `<section class="carte"><div class="chiffre">${n}</div><div class="doux">${t}</div></section>`;
    const bar = (t, k, n) => { const G = compte(L, k).slice(0, n), m = Math.max(1, ...G.map(x => x[1].length)); return `<section class="carte"><h2>${t}</h2>${G.map(([a, l]) => `<div class="lb"><span>${esc(a)}</span><span class="barre"><i style="width:${l.length / m * 100}%;background:var(--accent)"></i></span><b>${l.length}</b></div>`).join("") || '<p class="doux">Rien à afficher.</p>'}</section>`; };
    return `<div class="chiffres">${c(fi.length, "films")}${c(L.length - fi.length, "séries")}${c(L.filter(f => !f.vu).length, "pas encore vus")}${c(Math.round(h / 60) + " h", "de films")}</div><div class="cols">${bar("Par thème", "g", 8)}${bar("Par décennie", "a", 10)}${bar("Réalisateurs les plus présents", "r", 6)}${bar("Par lieu", "l", 10)}<section class="carte"><h2>Prêtés</h2>${pr.map(f => `<div class="ligne"><span>${esc(f.t)}<br><span class="doux">chez ${esc(f.pret)}</span></span><button class="bouton" data-rendu="${f.id}">✓ Rendu</button></div>`).join("") || '<p class="doux">Aucun titre prêté.</p>'}</section></div>`;
  },
  reg() {
    const c = Config.c;
    return `<div class="cols"><section class="carte"><h2>Cet appareil</h2><div class="champs"><label class="doux">Prénom (affiché sur les titres demandés)<input class="champ" id="r-prenom" value="${esc(c.prenom)}" autocomplete="off"></label><label class="doux">Affichage<select class="affichage" id="r-aff" style="width:100%">${opt([["tableau", "Tableau"], ["clair", "Paysage"], ["sombre", "Paysage nuit"]], Affichage.lire())}</select></label></div></section>
      <section class="carte"><h2>Rejoindre la liste familiale</h2><p class="doux">Collez l'invitation reçue : tout se règle seul.</p><label class="doux">Invitation<input class="champ" id="r-inv" autocomplete="off"></label><button class="bouton principal" id="rejoindre" style="margin-top:8px">Rejoindre</button><div id="r-invmsg" role="status"></div></section>
      <section class="carte"><h2>Connexions</h2><div class="champs"><label class="doux">Clé TMDB (films, jaquettes)<input class="champ" id="r-tmdb" type="password" value="${esc(c.tmdb)}" autocomplete="off"></label><label class="doux">Adresse du partage Google<input class="champ" id="r-url" value="${esc(c.url)}" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label><label class="doux">Code de partage<input class="champ" id="r-code" type="password" value="${esc(c.code)}" autocomplete="off"></label><button class="bouton principal" id="tester">Enregistrer et tester</button><div id="r-test" role="status"></div></div></section>
      <section class="carte"><h2>Inviter la famille</h2><p class="doux">L'invitation contient la clé et le code. Envoyez-la seulement à vos proches : elle permet de lire et de modifier la liste.</p><button class="bouton" id="inviter"${c.url && c.code ? "" : " disabled"}>Copier l'invitation</button><div id="r-invit" role="status"></div></section>
      <section class="carte"><h2>Sauvegarde</h2><p class="doux">${tous().length} titres sur cet appareil.</p><div class="puces"><button class="bouton" id="exporter">Enregistrer une copie</button><button class="bouton" id="importer">Restaurer une copie</button></div></section>
      <section class="carte"><h2>À propos</h2><p>Version ${VERSION}</p><p><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width="110"></p><p class="doux">Informations et jaquettes : <a href="https://www.themoviedb.org">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB. Disponibilité en streaming : JustWatch.</p></section></div>`;
  }
};

/* --- Recherche --- */
const ligne = f => { const l = B[f.id], v = l && !l.suppr ? l : f; return `<div class="res">${jaq(v)}<div><strong>${esc(v.t)}</strong><br><span class="doux">${meta(v)}${(v.r || []).length ? " · " + esc(v.r.join(", ")) : ""}</span></div><div class="act">${possede(v) ? `<span class="ok">✓ Je l'ai · ${esc(v.sup)}${ou(v) ? " · " + esc(ou(v)) : ""}</span>` : v.etat === "a" && !v.suppr ? '<span class="attention">! Déjà dans la liste à ajouter</span>' : `<button class="bouton principal" data-plus="p" data-id="${f.id}">+ Je l'ai</button><button class="bouton" data-plus="a" data-id="${f.id}">+ À ajouter</button>`}</div></div>`; };
function cherche() {
  const q = norm(E.q), M = q ? tous().filter(f => norm([f.t, f.to, ...(f.r || []), ...(f.c || [])].join(" ")).includes(q)) : [], ids = new Set(M.map(f => f.id));
  const I = W.q === E.q.trim() ? W.L.filter(f => !ids.has(f.id)) : [];
  return `<div class="cols"><section class="carte"><div class="source"><h2>Dans ma vidéothèque</h2><span class="doux">${M.length}</span></div>${alpha(M).slice(0, 60).map(ligne).join("") || '<p class="doux">Aucun titre enregistré.</p>'}</section>
    <section class="carte"><div class="source"><h2>Sur internet</h2><span class="doux">Base TMDB</span></div>${W.msg ? attention(W.msg) : W.q !== E.q.trim() ? '<p class="doux">Recherche…</p>' : I.map(ligne).join("") || '<p class="doux">Aucun autre résultat.</p>'}
    <p class="doux">Introuvable ? <button class="lien" data-libre="film">Ajouter comme film sans fiche</button><button class="lien" data-libre="serie">comme série</button></p></section></div>`;
}
let attenteQ;
function lancerRecherche() {
  clearTimeout(attenteQ); const q = E.q.trim(), n = ++seq; W.msg = "";
  if (q.length < 2) { W = { q, L: [], msg: "" }; return; }
  attenteQ = setTimeout(async () => {
    let L = [], msg = ""; try { L = await Tmdb.chercher(q); } catch (e) { msg = e.message; }
    if (n !== seq) return; L.forEach(f => X[f.id] = f); W = { q, L, msg }; if (E.q.trim()) dessine();
  }, 350);
}

/* --- Ajout par lot : liste collée ou dossier de films --- */
function lotVue() {
  const l = E.lot;
  if (!l) return `<h2>Ajouter plusieurs titres</h2><div class="champs"><label class="doux">Un titre par ligne<textarea class="champ" id="lot"></textarea></label><div class="puces"><button class="bouton principal" data-lot="p">Rechercher : je les ai</button><button class="bouton" data-lot="a">Rechercher : à ajouter</button></div></div>
    <h2 style="margin-top:16px">Lire un dossier de films</h2><p class="doux">Sur PC, avec Chrome ou Edge. Seuls les noms des fichiers sont lus : aucune vidéo n'est ouverte ni envoyée.</p><div class="outils"><button class="bouton principal" id="lire">Choisir le dossier</button></div><div id="lotmsg" role="status">${l === null || !E.lotmsg ? "" : esc(E.lotmsg)}</div>`;
  const P = l.L.slice(0, LOT), n = P.filter(x => x.ok && x.res && x.res.length).length;
  return `<div class="titre"><h2>${l.fichiers ? "Dossier lu" : l.dest === "p" ? "Je les ai" : "À ajouter"} : ${l.L.length} à valider</h2></div>${l.msg ? attention(l.msg) : ""}
    ${P.map((x, i) => { const f = x.res && x.res[x.k], dj = f && B[f.id] && !B[f.id].suppr ? B[f.id] : null; return `<div class="res">${f ? jaq(f) : `<span></span>`}<div class="nom"><strong>${f ? esc(f.t) + (f.a ? " (" + f.a + ")" : "") : esc(x.t)}</strong><br><span class="doux">${esc(x.nom)}${x.sais.length ? " · saison" + (x.sais.length > 1 ? "s " : " ") + x.sais.join(", ") : ""}</span>${!x.res ? '<br><span class="doux">Recherche…</span>' : !f ? '<br><span class="attention">! Non trouvé : corrigez le titre</span>' : !x.sur ? '<br><span class="attention">! À vérifier</span>' : ""}${dj ? `<br><span class="ok">✓ Déjà ${dj.etat === "p" ? "dans la collection" : "dans la liste à ajouter"}</span>` : ""}</div>
      <div class="act">${f ? puce("lk", i, x.ok ? "✓ Retenu" : "Écarté", x.ok) : ""}${x.res && x.res.length > 1 ? `<select class="champ" data-lc="${i}" aria-label="Autre titre proposé" style="width:auto;max-width:100%">${opt(x.res.map((r, k) => [k, r.t + (r.a ? " (" + r.a + ")" : "")]), x.k)}</select>` : ""}${x.res && !x.sur ? `<input class="champ" data-lt="${i}" value="${esc(x.t)}" aria-label="Corriger le titre">` : ""}</div></div>`; }).join("")}
    <div class="puces" style="margin-top:10px"><button class="bouton principal" id="lotok"${n && !l.occ ? "" : " disabled"}>${l.occ ? "Ajout en cours…" : `Ajouter ${n} titre${n > 1 ? "s" : ""}${l.L.length > LOT ? " et continuer" : ""}`}</button><button class="bouton" id="lotfin">Arrêter</button></div><p class="doux">Les titres écartés ne sont pas ajoutés.</p>`;
}
const lotDessine = () => { const z = $("#lotzone"); if (z) z.innerHTML = lotVue(); };
async function enParallele(L, n, f) { const F = [...L]; await Promise.all(Array.from({ length: n }, async () => { while (F.length) await f(F.shift()); })); }
async function lotChercher() {
  const l = E.lot, P = l.L.slice(0, LOT).filter(x => !x.res); l.msg = ""; lotDessine(); let err = "";
  await enParallele(P, 4, async x => { if (err) return; try { const R = await Tmdb.trouver(x.t, x.a, x.type); x.res = R; x.k = 0; x.sur = !!R[0] && Logique.sur(x, R[0]); x.ok = x.sur; R.forEach(f => X[f.id] = X[f.id] || f); } catch (e) { err = e.message; } });
  if (E.lot !== l) return; if (err) l.msg = err; lotDessine();
}
function lotDemarrer(L, o) { if (!L.length) { E.lotmsg = ""; const z = $("#lotmsg"); if (z) z.innerHTML = attention(o.fichiers ? "Aucune vidéo trouvée dans ce dossier." : "Écrivez au moins un titre."); return; } E.lot = { L, ...o }; lotChercher(); }
async function lotAjouter() {
  const l = E.lot, P = l.L.slice(0, LOT), R = P.filter(x => x.ok && x.res && x.res.length); l.occ = 1; l.msg = ""; lotDessine(); let err = "";
  await enParallele(R, 1, async x => {
    if (err) return; const c = x.res[x.k];
    try {
      let f = B[c.id] && !B[c.id].suppr ? B[c.id] : await completer(c);
      if (l.dest === "a") { if (!f.etat || f.suppr) placer(f, "a"); }
      else {
        const u = {}; if (l.fichiers) u.sup = f.etat === "p" ? f.sup : "Fichier";
        if (f.type === "serie") u.ok = [...new Set([...(f.ok || []), ...x.sais.filter(n => n >= 1)])].sort((a, b) => a - b);
        const n = placer(f, "p", u); if (f.type === "serie" && u.ok.length && f.s === 1) modif(n, { ok: u.ok });
      }
      x.fait = 1;
    } catch (e) { err = e.message; }
  });
  l.occ = 0; l.L = err ? l.L.filter(x => !x.fait) : l.L.slice(P.length); if (err) { l.msg = err; return dessine(); }
  if (l.L.length) { dessine(); lotChercher(); } else { E.lot = null; dessine(); message("✓ " + R.length + " titre" + (R.length > 1 ? "s ajoutés" : " ajouté")); }
}
async function lireDossier() {
  if (!window.showDirectoryPicker) return $("#dossier").click();
  let d; try { d = await showDirectoryPicker({ id: "videotheque", mode: "read" }); } catch (e) { return; }
  const N = [], z = $("#lotmsg");
  const suivre = async (dos, ch, p) => { try { for await (const [n, h] of dos.entries()) { if (h.kind === "file") { if (Logique.VIDEO.test(n)) N.push(ch + n); } else if (p < 6 && !/^(\$|System Volume)/i.test(n)) { if (z) z.textContent = "Lecture… " + N.length + " vidéos trouvées"; await suivre(h, ch + n + "/", p + 1); } } } catch (e) { /* dossier protégé : ignoré */ } };
  await suivre(d, d.name.length > 1 ? d.name + "/" : "", 0); lotDemarrer(Logique.lireFichiers(N), { dest: "p", fichiers: 1 });
}

/* --- Fiche --- */
const D = $("#dlg");
function fiche(f) {
  cur = f.id; const l = B[f.id], v = l && !l.suppr ? l : { ...f, etat: "" }, p = v.etat === "p", noms = L => (L || []).map(n => `<button class="lien" data-qui="${esc(n)}">${esc(n)}</button>`).join("") || '<span class="doux">Non renseigné</span>', haut = D.scrollTop;
  D.innerHTML = `<div class="fiche"><div>${jaq(v).replace("data-f=", "disabled data-x=")}</div><div><h2>${esc(v.t)}</h2><p class="doux">${meta(v)}<br>${esc((v.g || []).join(", "))}</p><p>${esc(v.res)}</p>${v.par ? `<p class="doux">Ajouté par ${esc(v.par)}</p>` : ""}</div>
    <div class="large2"><div class="duo"><div><span class="doux">${v.type === "serie" ? "Création" : "Réalisation"}</span><br>${noms(v.r)}</div><div><span class="doux">Avec</span><br>${noms(v.c)}</div></div>
    <div class="segment" role="group" aria-label="État"><button data-etat="p" aria-pressed="${p}">Je l'ai</button><button data-etat="a" aria-pressed="${v.etat === "a"}">À ajouter</button></div>
    ${v.etat ? `<div class="duo"><label class="doux">${p ? "Support" : "Support souhaité"}<select class="champ" data-ch="sup">${opt(SUP.map(s => [s, s]), v.sup)}</select></label>${p ? `${v.sup === "Fichier" ? "" : `<label class="doux">Emplacement<input class="champ" data-ch="lieu" value="${esc(v.lieu)}" placeholder="Étagère, pièce…"></label>`}<label class="doux">Prêté à<input class="champ" data-ch="pret" value="${esc(v.pret)}" placeholder="Personne"></label>` : ""}</div>` : ""}
    ${p && v.type === "serie" ? `<div><span class="doux">Saisons possédées : ${(v.ok || []).filter(n => n <= v.s).length} sur ${v.s}</span><div class="saisons" style="margin-top:6px">${Array.from({ length: v.s }, (_, i) => puce("saison", i + 1, ((v.ok || []).includes(i + 1) ? "✓ " : "") + "S" + (i + 1), (v.ok || []).includes(i + 1))).join("")}</div></div>` : ""}
    ${p ? `<div class="outils" style="align-items:center">${puce("vu", "1", v.vu ? "✓ Vu" : "Marquer comme vu", v.vu)}<span class="notes" role="group" aria-label="Note">${[1, 2, 3, 4, 5].map(n => `<button data-note="${n}" aria-label="${n} sur 5">${n <= (v.note || 0) ? "★" : "☆"}</button>`).join("")}</span></div>` : ""}
    ${p && Config.c.url ? `<div id="tvz"><button class="bouton principal" data-tv="1">▶ Lire sur la TV</button></div>` : ""}
    <div id="affz"></div><div class="outils">${v.etat ? `<button class="bouton retrait" data-retirer="1">Retirer</button>${v.id.startsWith("libre-") ? "" : '<button class="bouton" data-affiches="1">Autre jaquette</button>'}` : ""}<button class="bouton principal" data-fermer="1" style="margin-left:auto">Fermer</button></div></div></div>`;
  if (!D.open) D.showModal(); D.scrollTop = haut;
}
async function ouvrir(id) {
  let f = get(id); if (!f) return; fiche(f);
  if (!f.infoMaj && !id.startsWith("libre-")) try { f = X[id] = await completer(f); if (D.open && cur === id && !(B[id] && !B[id].suppr)) fiche(f); } catch (e) { }
}
/* --- Lecture sur la TV : le titre est cherché parmi les fichiers que la TV a annoncés --- */
const TELECOMMANDE = '<a class="bouton" href="tv.html" style="display:inline-flex;align-items:center;text-decoration:none">Ouvrir la télécommande</a>';
async function surTv(f) {
  const id = f.id, z = () => cur === id ? $("#tvz") : null, dire = h => { const e = z(); if (e) e.innerHTML = h; }, encore = '<button class="bouton" data-tv="1">Réessayer</button>';
  dire('<p class="doux" role="status">Connexion à la TV…</p>');
  try {
    const r = await Tele({ catalogue: 1 }), e = r.etat;
    if (!e || r.maintenant - e.vu > 40000) return dire(attention("TV non connectée : ouvrez Ma vidéothèque sur la TV.") + encore);
    const t = norm(f.t), L = (r.films || []).filter(x => x[2] ? x[2] === id : norm(x[1].replace(/ (\(\d{4}\)|· ).*$/, "")) === t);
    if (!L.length) return dire(attention(e.etat === "analyse" ? "La TV lit encore le disque. Réessayez dans un instant." : "Ce titre n'est pas sur le disque de la TV, ou il y porte un autre nom.") + encore + " " + TELECOMMANDE);
    if (L.length === 1) return lancerTv(L[0][0], L[0][1]);
    dire(`<span class="doux">${f.type === "serie" ? "Quel épisode ?" : "Quel fichier ?"}</span><div class="puces" style="margin-top:6px">${L.map(x => `<button class="puce" data-tvl="${+x[0]}" data-nom="${esc(x[1])}">${esc(x[1].split(" · ").slice(1).join(" · ") || x[1])}</button>`).join("")}</div>`);
  } catch (e) { dire(attention(e.message) + encore); }
}
async function lancerTv(i, nom) {
  const z = $("#tvz"), id = cur; if (z) z.innerHTML = '<p class="doux" role="status">Envoi à la TV…</p>'; let h;
  try { await Tele({ ordre: { action: "lire", i, nom } }); h = `<p class="ok" role="status">✓ Envoyé : « ${esc(nom)} » démarre sur la TV dans quelques secondes.</p>` + TELECOMMANDE; } catch (e) { h = attention(e.message) + '<button class="bouton" data-tv="1">Réessayer</button>'; }
  if (cur === id && $("#tvz")) $("#tvz").innerHTML = h;
}
async function ajouter(id, e, bouton) {
  if (bouton) { bouton.disabled = true; bouton.textContent = "Ajout…"; }
  let f = get(id); try { f = await completer(f); } catch (err) { message("! " + err.message + " Le titre est ajouté sans ses détails."); }
  const n = placer({ ...f, etat: "" }, e); return n;
}

/* --- Dessin et actions --- */
function dessine() {
  const q = E.q.trim();
  $("#nav").innerHTML = [["col", "Collection"], ["ach", "À ajouter"], ["soir", "Ce soir"], ["bil", "Bilan"]].map(([k, t]) => `<button data-o="${k}"${E.o === k && !q ? ' aria-current="page"' : ""}>${t}</button>`).join("");
  const foyer = document.activeElement && document.activeElement.id === "classer";
  try { $("#vue").innerHTML = q ? cherche() : V[E.o](); } catch (e) { console.error(e); $("#vue").innerHTML = `<div class="message attention">! Cet écran n'a pas pu s'afficher (${esc(e.message)}). Les autres restent utilisables.</div>`; }
  if (foyer && $("#classer")) $("#classer").focus({ preventScroll: true }); $("#vider").hidden = !E.q;
  if (E.o === "ach" && !q) verifierOffres();
}
const chercherPour = q => { E.q = $("#q").value = q; lancerRecherche(); dessine(); scrollTo(0, 0); };
const aller = o => { E.o = o; E.outils = false; E.q = $("#q").value = ""; dessine(); scrollTo(0, 0); };
async function copier(t, z) { try { await navigator.clipboard.writeText(t); z.innerHTML = '<p class="ok">✓ Invitation copiée. Collez-la dans un message.</p>'; } catch (e) { z.innerHTML = '<label class="doux">Copiez ce texte<textarea class="champ" readonly></textarea></label>'; z.querySelector("textarea").value = t; } }
const b64 = { e: o => "VIDEO1-" + btoa(unescape(encodeURIComponent(JSON.stringify(o)))), d: t => { const m = /VIDEO1-([A-Za-z0-9+/=]+)/.exec(t.replace(/\s+/g, "")); return JSON.parse(decodeURIComponent(escape(atob(m[1])))); } };
const urlOk = u => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u);
async function connecter(x, z) {
  const change = x.url !== Config.c.url;
  if (x.url && !urlOk(x.url)) { z.innerHTML = attention("L'adresse doit commencer par https://script.google.com/macros/s/ et finir par /exec."); return; }
  Config.poser(x); if (change) { depuis = 0; tous().forEach(f => att[f.id] = 1); }
  z.innerHTML = '<p class="doux">Vérification…</p>'; let h = "";
  try { await Tmdb.tester(); h += '<p class="ok">✓ Base de films connectée</p>'; } catch (e) { h += attention(e.message); }
  if (x.url) h += await synchro() ? '<p class="ok">✓ Liste familiale connectée</p>' : attention($("#etat").textContent.replace(/^! /, "") || "Partage en cours, réessayez."); else h += '<p class="doux">Pas de partage : la liste reste sur cet appareil.</p>';
  z.innerHTML = h; const i = $("#inviter"); if (i) i.disabled = !(x.url && x.code);
}

document.addEventListener("click", async ev => {
  if (ev.target === D) return D.close();
  const b = ev.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
  if (D.contains(b)) {
    const l = B[cur], f = l && !l.suppr ? l : get(cur);
    if (d.fermer) return D.close();
    if (d.qui) { D.close(); return chercherPour(d.qui); }
    if (d.tv) return surTv(f);
    if (d.tvl) return lancerTv(+d.tvl, d.nom);
    if (d.affiches) { const z = $("#affz"); z.innerHTML = '<p class="doux">Chargement…</p>'; try { const L = await Tmdb.affiches(f); z.innerHTML = L.length ? `<div class="affiches">${L.map(p => `<button data-aff="${p}" aria-label="Choisir cette jaquette"><img src="https://image.tmdb.org/t/p/w185${p}" alt="" loading="lazy"></button>`).join("")}</div>` : '<p class="doux">Aucune autre jaquette.</p>'; } catch (e) { z.innerHTML = attention(e.message); } return; }
    if (d.aff) modif(f, { aff: d.aff, affP: 1 });
    if (d.retirer) { modif(f, { suppr: 1 }); delete X[cur]; D.close(); return dessine(); }
    if (d.etat) l && !l.suppr ? placer(f, d.etat) : await ajouter(cur, d.etat);
    const bas = (L, n) => L.includes(n) ? L.filter(x => x !== n) : [...L, n].sort((a, b) => a - b);
    if (d.saison) modif(f, { ok: bas(f.ok || [], +d.saison) });
    if (d.vu) modif(f, { vu: f.vu ? 0 : 1 });
    if (d.note) modif(f, { note: f.note === +d.note ? 0 : +d.note });
    if (B[cur]) fiche(B[cur]); return dessine();
  }
  if (d.f) return ouvrir(d.f);
  if (d.o) return aller(d.o);
  if (d.maj) { noterVersion(); $("#note").innerHTML = ""; return; }
  if (d.ok) { $("#note").innerHTML = ""; return; }
  if (d.plus) { await ajouter(d.id, d.plus, b); return dessine(); }
  if (d.libre) { const f = modif({ id: "libre-" + Date.now().toString(36), type: d.libre, t: E.q.trim(), to: "", a: 0, r: [], c: [], g: [], d: 0, s: d.libre === "serie" ? 1 : 0, res: "", aff: "" }, {}); placer(f, "p"); dessine(); return fiche(B[f.id]); }
  if (d.achete) { const f = placer(B[d.achete], "p"); dessine(); return fiche(f); }
  if (d.oter) { const f = modif(B[d.oter], { suppr: 1 }); delete X[f.id]; dessine(); $("#note").innerHTML = `<div class="message flotte" role="status"><p>« ${esc(f.t)} » est retiré de la liste.</p><button class="bouton" data-remettre="${f.id}">Annuler</button><button class="bouton" data-ok="1">OK</button></div>`; return; }
  if (d.remettre) { modif(B[d.remettre], {}); $("#note").innerHTML = ""; return dessine(); }
  if (d.fort) { modif(B[d.fort], { fort: B[d.fort].fort ? 0 : 1 }); return dessine(); }
  if (d.rendu) { modif(B[d.rendu], { pret: "" }); return dessine(); }
  if (d.lot) return lotDemarrer(Logique.lireListe($("#lot").value), { dest: d.lot });
  if (d.lk) { const x = E.lot.L[d.lk]; x.ok = !x.ok; return lotDessine(); }
  if (d.type) E.type = d.type; else if (d.filtre) E.filtre = E.filtre === d.filtre ? "" : d.filtre; else if (d.val != null) E.val = d.val; else if (d.nv) E.soir.nv = !E.soir.nv;
  else switch (b.id) {
    case "vider": E.q = $("#q").value = ""; seq++; dessine(); return $("#q").focus();
    case "classer": E.outils = !E.outils; break;
    case "toutvoir": E.type = "tout"; E.filtre = E.val = ""; break;
    case "tirer": { const s = E.soir, L = pos().filter(f => !f.pret && (!s.d || (f.type === "film" && f.d && f.d < s.d)) && (!s.g || cle.g(f).includes(s.g)) && (!s.nv || !f.vu)), M = L.filter(f => f.id !== s.id), R = M.length ? M : L; s.vide = !L.length; s.id = L.length ? R[Math.floor(Math.random() * R.length)].id : null; break; }
    case "lire": return lireDossier();
    case "lotok": return lotAjouter();
    case "lotfin": E.lot = null; return lotDessine();
    case "tester": return connecter({ tmdb: $("#r-tmdb").value.trim(), url: $("#r-url").value.trim(), code: $("#r-code").value.trim() }, $("#r-test"));
    case "rejoindre": { const z = $("#r-invmsg"); let x; try { x = b64.d($("#r-inv").value); if (!x.url || !x.code || !urlOk(x.url)) throw 0; } catch (e) { z.innerHTML = attention("Invitation illisible : copiez-la en entier."); return; } await connecter({ tmdb: String(x.tmdb || ""), url: x.url, code: String(x.code) }, z); $("#r-inv").value = ""; return; }
    case "inviter": { const { tmdb, url, code } = Config.c; return copier(b64.e({ tmdb, url, code }), $("#r-invit")); }
    case "exporter": { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ application: "videotheque", titres: Object.values(B) })], { type: "application/json" })); a.download = "videotheque_" + auj() + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
    case "importer": return $("#fichierjson").click();
    default: return;
  }
  dessine();
});
document.addEventListener("change", async ev => {
  const t = ev.target, d = t.dataset;
  if (d.ch) { modif(B[cur], { [d.ch]: t.value.trim() }); if (d.ch === "sup") fiche(B[cur]); return dessine(); }
  if (d.lc) { const x = E.lot.L[d.lc]; x.k = +t.value; x.ok = true; return lotDessine(); }
  if (d.lt) { const x = E.lot.L[d.lt], n = Logique.decouper(t.value.trim()); if (!n.t) return; x.t = n.t; x.a = n.a; x.res = null; return lotChercher(); }
  switch (t.id) {
    case "par": E.par = t.value; E.val = ""; return dessine();
    case "val": E.val = t.value; return dessine();
    case "sd": E.soir.d = +t.value; return; case "sg": E.soir.g = t.value; return;
    case "r-prenom": Config.poser({ prenom: t.value.trim().slice(0, 30) }); return;
    case "r-aff": Affichage.choisir(t.value); return;
    case "dossier": { const N = [...t.files].map(f => f.webkitRelativePath); t.value = ""; return lotDemarrer(Logique.lireFichiers(N), { dest: "p", fichiers: 1 }); }
    case "fichierjson": try {
      const x = JSON.parse(await t.files[0].text()); t.value = ""; if (x.application !== "videotheque" || !Array.isArray(x.titres)) throw 0; let n = 0;
      for (const f of x.titres) if (f && /^(film|serie|libre)-\w+$/.test(f.id) && typeof f.t === "string" && f.etat && !f.suppr && (!B[f.id] || B[f.id].suppr)) { f.aff = Logique.affiche(f.aff); modif(f, {}); n++; }
      dessine(); message("✓ " + n + " titres restaurés. Les titres déjà présents n'ont pas été modifiés.");
    } catch (e) { message("! Ce fichier n'est pas une copie de la vidéothèque."); } return;
  }
});
$("#q").addEventListener("input", e => { E.q = e.target.value; lancerRecherche(); dessine(); });
document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.remove(); }, true);
document.addEventListener("visibilitychange", () => { if (!document.hidden) synchro(); });
addEventListener("online", synchro); setInterval(() => { if (!document.hidden) synchro(); }, 120000);

(async () => {
  try { const x = await Memoire.lire("base"); if (x) { B = x.B || {}; att = x.att || {}; depuis = x.depuis || 0; offres = x.offres || {}; } } catch (e) { message("! La mémoire de l'appareil est inaccessible : la navigation privée empêche l'enregistrement."); }
  dessine();
  nouveautes();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => { });
  await synchro(); entretien();
})();
}
