/* Règles de l'application, sans affichage ni réseau. Testé par tests/tester.js. */
(function (racine) {
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, " ").trim();
  const VIDEO = /\.(mkv|mp4|avi|m4v|mov|wmv|mpe?g|ts|m2ts|webm|divx|flv|iso|vob)$/i;
  const MARQUE = /^(\d{3,4}[pi]|4k|uhd|hdr\d*|x26[45]|h ?26[45]|26[45]|hevc|avc|xvid|divx|blu ?ray|bdrip|brrip|dvdrip|dvd|webrip|web|webdl|hdtv|hdrip|hdlight|remux|french|truefrench|multi|vff|vfq|vfi|vf|vo|vost|vostfr|stfr|subfrench|10bit|8bit|ac3|dts|aac|e?ac3|atmos|truehd|ddp?5|proper|repack|unrated|extended|remastered|integrale|bluray|1080|720|2160)$/i;
  const ANNEE_MAX = new Date().getFullYear() + 1;

  function decouper(brut) {
    const s = brut.replace(/[\[\](){}]/g, " | ").replace(/[._]/g, " ").replace(/\bblu-ray\b/gi, "bluray").replace(/\bweb-dl\b/gi, "webdl").replace(/\s+-\s+/g, " - ").replace(/\s+/g, " ").trim();
    let mots = s.split(" "), a = null, fin = mots.length, vu = 0;
    for (let i = 0; i < mots.length; i++) {
      const m = mots[i].replace(/-.*$/, "");
      if (vu && MARQUE.test(m)) { fin = i; break; }
      if (/[a-z0-9]/i.test(m)) vu++;
    }
    // La dernière année après le premier mot est la date de sortie ; une année seule en tête fait partie du titre (1917, 2012).
    for (let i = fin - 1, premier = mots.findIndex(m => /[\p{L}\p{N}]/u.test(m)); i > premier; i--) {
      const m = /^(19\d\d|20\d\d)$/.exec(mots[i]);
      if (m && +m[1] <= ANNEE_MAX) { a = +m[1]; fin = i; break; }
    }
    const t = mots.slice(0, fin).join(" ").replace(/\|/g, " ").replace(/\s+/g, " ").replace(/^[\s\-–,]+|[\s\-–,]+$/g, "");
    return { t, a };
  }
  /* Un nom de fichier -> film, ou série avec sa saison. chemin : « dossier/sous-dossier/fichier.mkv » */
  function lireNom(chemin) {
    const p = chemin.split(/[\\/]/).filter(Boolean), nom = p.pop().replace(VIDEO, "");
    if (/^(sample|trailer|bande[ ._-]annonce)\b/i.test(nom)) return null;
    let m = /^(.*?)[ ._\-\[(]*\bs(\d{1,2})[ ._-]*e(\d{1,3})/i.exec(nom) || /^(.*?)[ ._\-\[(]+(\d{1,2})x(\d{2})\b/i.exec(nom);
    const SAISON = /^(.*?)[ ._\-\[(]*\b(?:saison|season|livre|s)[ ._-]*(\d{1,2})\b/i;
    let sais = m ? +m[2] : null, base = m ? m[1] : "";
    const i = p.length - 1, d = i >= 0 ? SAISON.exec(p[i]) : null;
    if (d) { if (sais == null) sais = +d[2]; if (!decouper(base).t) base = decouper(d[1]).t ? d[1] : (p[i - 1] || ""); }
    else if (m && !decouper(base).t) base = p[i] || "";
    if (sais != null) { const x = decouper(base); return x.t ? { ...x, type: "serie", sais, nom } : null; }
    if (/^(vts_|video_ts)/i.test(nom)) { const dos = p.filter(x => !/^video_ts$/i.test(x)).pop(); return dos ? { ...decouper(dos), type: "film", nom: dos } : null; }
    const x = decouper(nom);
    return x.t ? { ...x, type: "film", nom } : null;
  }
  /* Liste de chemins -> liste de titres sans doublon, saisons regroupées */
  function lireFichiers(chemins) {
    const m = new Map();
    for (const c of chemins) {
      if (!VIDEO.test(c)) continue;
      const x = lireNom(c); if (!x) continue;
      const k = x.type + "|" + norm(x.t) + "|" + (x.type === "film" ? x.a || "" : "");
      const e = m.get(k) || { t: x.t, a: x.a, type: x.type, sais: [], nom: x.nom, n: 0 };
      e.n++; if (x.sais && !e.sais.includes(x.sais)) e.sais.push(x.sais);
      e.sais.sort((a, b) => a - b); m.set(k, e);
    }
    return [...m.values()].sort((a, b) => a.t.localeCompare(b.t, "fr"));
  }
  const lireListe = txt => txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => ({ ...decouper(l), type: "", sais: [], nom: l, n: 1 })).filter(x => x.t);

  const GENRES = { "Action & Adventure": ["Action", "Aventure"], "Science-Fiction & Fantastique": ["Science-Fiction", "Fantastique"], "Sci-Fi & Fantasy": ["Science-Fiction", "Fantastique"], "War & Politics": ["Guerre"], "Kids": ["Familial"], "Crime": ["Policier"] };
  const genres = L => [...new Set((L || []).flatMap(g => GENRES[g.name] || [g.name]))];
  const affiche = p => /^\/[\w.-]+$/.test(p || "") ? p : "";
  /* Réponse TMDB -> informations d'une fiche */
  function fiche(type, x) {
    const serie = type === "serie", equipe = (x.credits && x.credits.crew) || [], jeu = ((x.aggregate_credits || x.credits || {}).cast || []);
    return {
      id: type + "-" + x.id, type, t: (serie ? x.name : x.title) || "Sans titre", to: (serie ? x.original_name : x.original_title) || "",
      a: +((serie ? x.first_air_date : x.release_date) || "").slice(0, 4) || 0,
      r: (serie ? (x.created_by || []) : equipe.filter(p => p.job === "Director")).map(p => p.name).slice(0, 4),
      c: jeu.slice(0, 8).map(p => p.name), g: genres(x.genres), d: serie ? 0 : x.runtime || 0, s: serie ? x.number_of_seasons || 1 : 0,
      res: (x.overview || "").slice(0, 700), aff: affiche(x.poster_path), cours: serie && x.status === "Returning Series" ? 1 : 0, infoMaj: Date.now()
    };
  }
  const apercu = x => {
    const serie = x.media_type === "tv";
    return { id: (serie ? "serie-" : "film-") + x.id, type: serie ? "serie" : "film", t: x.title || x.name || "Sans titre", to: x.original_title || x.original_name || "", a: +(x.release_date || x.first_air_date || "").slice(0, 4) || 0, r: [], c: [], g: [], d: 0, s: 0, res: x.overview || "", aff: affiche(x.poster_path), pop: x.popularity || 0 };
  };
  const streaming = x => { const f = (((x["watch/providers"] || x).results) || {}).FR || {}; return [...new Set([...(f.flatrate || []), ...(f.free || []), ...(f.ads || [])].map(p => p.provider_name))]; };
  /* Le résultat correspond-il sans doute possible au nom lu ? */
  const sur = (x, f) => [f.t, f.to].some(t => norm(t) === norm(x.t)) && (!x.a || Math.abs(x.a - f.a) <= 1);

  const manque = f => f.type === "serie" && f.etat === "p" ? Array.from({ length: f.s }, (_, i) => i + 1).filter(n => !(f.ok || []).includes(n)) : [];
  /* Partage : applique les titres reçus sans perdre une modification faite ici entre-temps.
     envoyes : { id: maj au moment de l'envoi } ; attente : { id: 1 } */
  function fusion(base, attente, envoyes, recus) {
    let n = 0;
    for (const r of recus) {
      if (!r || typeof r.id !== "string") continue;
      const l = base[r.id];
      if (l && attente[r.id] && l.maj !== envoyes[r.id]) continue;
      if (!l || JSON.stringify(l) !== JSON.stringify(r)) { base[r.id] = r; n++; }
    }
    for (const id in envoyes) if (base[id] && (base[id].maj === envoyes[id] || !attente[id] || recus.some(r => r.id === id && r.maj === base[id].maj))) delete attente[id];
    return n;
  }
  const L = { norm, VIDEO, decouper, lireNom, lireFichiers, lireListe, fiche, apercu, streaming, sur, manque, fusion, affiche };
  if (typeof module !== "undefined") module.exports = L; else racine.Logique = L;
})(typeof self !== "undefined" ? self : this);
