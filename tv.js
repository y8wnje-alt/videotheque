/* Télécommande de la TV : réutilise l'adresse et le code déjà enregistrés dans Ma vidéothèque. */
(() => {
  const $ = i => document.getElementById(i), MAX = 80;
  let c = {}, films = [], liste = "", occupe = false, attente = null, message = "", jusque = 0, minuteur;
  try { c = JSON.parse(localStorage.getItem("videotheque_config")) || {}; } catch (e) { /* réglages absents */ }
  const t = ms => { const s = Math.floor((ms || 0) / 1000), d = n => String(n).padStart(2, "0"); return Math.floor(s / 3600) + ":" + d(Math.floor(s / 60) % 60) + ":" + d(s % 60); };
  const simple = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
  function dire(m, ms = 6000) { message = m; jusque = Date.now() + ms; $("etat").textContent = m; }
  function dessiner() {
    const q = simple($("q").value).trim().split(" ").filter(Boolean), L = films.filter(f => f[1] && q.every(m => simple(f[1]).includes(m)));
    $("liste").replaceChildren(...L.slice(0, MAX).map(f => { const b = document.createElement("button"); b.textContent = f[1]; b.onclick = () => envoyer({ action: "lire", i: f[0], nom: f[1] }); return b; }));
    if (L.length > MAX) { const p = document.createElement("p"); p.textContent = (L.length - MAX) + " autres titres : précisez la recherche."; $("liste").append(p); }
  }
  function montrer(r) {
    const e = r.etat, la = e && r.maintenant - e.vu < 40000;
    if (Date.now() > jusque) $("etat").textContent = !la ? "TV non connectée : ouvrez l'application sur la TV." : e.etat === "analyse" ? "TV connectée, analyse du disque en cours…" : "TV connectée · " + films.length + " vidéos";
    $("film").textContent = la && e.film ? e.film + " · " + (e.etat === "ouverture" ? "ouverture…" : t(e.pos) + " / " + t(e.dur)) : la && /^ÉCHEC|introuvable/.test(e.message) ? e.message : "Aucun film en cours";
    document.querySelector("[data-a=pause]").textContent = la && e.etat === "pause" ? "Reprendre" : "Pause";
  }
  async function tour() {
    clearTimeout(minuteur); if (occupe) return; occupe = true;
    const ordre = attente; attente = null;
    try {
      const r = await (await fetch(c.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ code: c.code, tele: { qui: "tel", ordre, catalogue: !films.length } }) })).json();
      if (!r.ok) throw new Error(r.erreur);
      if (r.titres) throw new Error("La feuille Google utilise encore l'ancien Code.gs : publiez la nouvelle version.");
      if (ordre) dire(ordre.action === "lire" ? "Demande envoyée à la TV…" : "Envoyé");
      if (r.films) { films = r.films; liste = r.liste; dessiner(); } else if (r.liste && r.liste !== liste) films = [];
      montrer(r);
    } catch (e) { dire(e instanceof TypeError || e instanceof SyntaxError ? "Feuille Google injoignable. Vérifiez internet et le déploiement." : e.message, 15000); }
    occupe = false; if (!document.hidden) minuteur = setTimeout(tour, attente ? 0 : 3000);
  }
  function envoyer(o) { attente = o; dire("Envoi…"); tour(); }
  $("q").oninput = dessiner;
  document.querySelectorAll("[data-a]").forEach(b => b.onclick = () => envoyer({ action: b.dataset.a }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tour(); });
  if (!c.url || !c.code) { jusque = Infinity; $("etat").textContent = "Ouvrez d'abord Ma vidéothèque sur cet appareil et remplissez les Réglages."; } else tour();
})();
