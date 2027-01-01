/* Accès extérieurs : mémoire de l'appareil, TMDB, feuille Google partagée. */
const Memoire = (() => {
  const ouvrir = new Promise((ok, ko) => { const r = indexedDB.open("videotheque", 1); r.onupgradeneeded = () => r.result.createObjectStore("v"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const acte = (mode, f) => ouvrir.then(b => new Promise((ok, ko) => { const t = b.transaction("v", mode), q = f(t.objectStore("v")); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => ko(t.error); }));
  return { lire: k => acte("readonly", s => s.get(k)), ecrire: (k, v) => acte("readwrite", s => s.put(v, k)) };
})();

const Config = (() => {
  const K = "videotheque_config"; let c = {};
  try { c = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { }
  return { get c() { return c; }, poser(x) { c = { ...c, ...x }; localStorage.setItem(K, JSON.stringify(c)); } };
})();

const Tmdb = (() => {
  async function appel(chemin, p = {}) {
    const cle = Config.c.tmdb;
    if (!cle) throw new Error("La clé TMDB manque : ajoutez-la dans Réglages.");
    const u = new URL("https://api.themoviedb.org/3" + chemin);
    for (const k in p) if (p[k] !== "" && p[k] != null) u.searchParams.set(k, p[k]);
    const court = cle.length < 60; if (court) u.searchParams.set("api_key", cle);
    let r;
    for (let i = 0; i < 3; i++) {
      try { r = await fetch(u, court ? {} : { headers: { Authorization: "Bearer " + cle } }); } catch (e) { throw new Error("Pas de connexion à la base de films. Vérifiez internet."); }
      if (r.status !== 429) break;
      await new Promise(s => setTimeout(s, 1500 * (i + 1)));
    }
    if (r.status === 401) throw new Error("La clé TMDB est refusée : vérifiez-la dans Réglages.");
    if (!r.ok) throw new Error("La base de films ne répond pas (code " + r.status + "). Réessayez plus tard.");
    return r.json();
  }
  const FR = { language: "fr-FR" }, voie = t => t === "serie" ? "/tv/" : "/movie/", num = id => id.split("-")[1];
  const uniques = L => [...new Map(L.map(f => [f.id, f])).values()];
  return {
    async chercher(q) {
      const x = await appel("/search/multi", { ...FR, query: q, include_adult: false });
      return uniques((x.results || []).flatMap(r => r.media_type === "person" ? (r.known_for || []) : [r]).filter(r => r.media_type === "movie" || r.media_type === "tv").map(Logique.apercu)).slice(0, 20);
    },
    async trouver(t, a, type) {
      const un = async an => {
        if (!type) return (await appel("/search/multi", { ...FR, query: t, include_adult: false })).results.filter(r => /^(movie|tv)$/.test(r.media_type));
        const s = type === "serie";
        return (await appel(s ? "/search/tv" : "/search/movie", { ...FR, query: t, include_adult: false, [s ? "first_air_date_year" : "year"]: s ? "" : an })).results.map(r => ({ ...r, media_type: s ? "tv" : "movie" }));
      };
      let L = await un(a); if (!L.length && a) L = await un("");
      const x = { t, a }; L = L.map(Logique.apercu);
      return [...L.filter(f => Logique.sur(x, f)), ...L.filter(f => !Logique.sur(x, f))].slice(0, 6);
    },
    detail: (type, id) => appel(voie(type) + num(id), { ...FR, append_to_response: (type === "serie" ? "aggregate_credits" : "credits") + ",watch/providers" }),
    offres: f => appel(voie(f.type) + num(f.id) + "/watch/providers"),
    affiches: async f => ((await appel(voie(f.type) + num(f.id) + "/images", { include_image_language: "fr,en,null" })).posters || []).sort((a, b) => (b.iso_639_1 === "fr") - (a.iso_639_1 === "fr")).map(p => Logique.affiche(p.file_path)).filter(Boolean).slice(0, 24),
    tester: () => appel("/configuration")
  };
})();

const Partage = {
  async envoyer(titres, depuis) {
    const { url, code } = Config.c;
    let r;
    // text/plain évite la requête préalable que Google Apps Script n'accepte pas.
    try { r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code, titres, depuis }) }); }
    catch (e) { throw new Error("Liste partagée injoignable"); }
    let x; try { x = await r.json(); } catch (e) { throw new Error("Réponse inattendue de Google : vérifiez l'adresse et le déploiement"); }
    if (!x.ok) throw new Error(x.erreur || "Partage refusé");
    return x;
  }
};

/* Télécommande de la TV : messages temporaires, rien n'est écrit dans la feuille. */
async function Tele(tele) {
  const { url, code } = Config.c; let x;
  try { x = await (await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code, tele: { qui: "tel", ...tele } }) })).json(); }
  catch (e) { throw new Error("TV injoignable : vérifiez internet."); }
  if (!x.ok) throw new Error(x.erreur || "Demande refusée");
  if (x.titres) throw new Error("La feuille Google utilise encore l'ancien Code.gs.");
  return x;
}
