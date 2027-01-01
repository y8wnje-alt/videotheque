// Lancer : node tests/tester.js
const a = require("assert"), L = require("../logique.js"), G = (() => { const m = { exports: {} }; new Function("module", require("fs").readFileSync(__dirname + "/../google/Code.gs", "utf8"))(m); return m.exports; })();
const f = (c, t, an, type = "film", s) => { const x = L.lireNom(c); a.deepStrictEqual([x.t, x.a, x.type, x.sais], [t, an, type, s], c); };
f("Inception.2010.MULTi.1080p.BluRay.x264.mkv", "Inception", 2010);
f("Films/Blade Runner 2049 (2017).mkv", "Blade Runner 2049", 2017);
f("1917.2019.FRENCH.mkv", "1917", 2019); f("1917.mkv", "1917", null); f("2012.mkv", "2012", null);
f("2001 l'odyssée de l'espace (1968).avi", "2001 l'odyssée de l'espace", 1968);
f("Le Dîner de cons.avi", "Le Dîner de cons", null);
f("[Site] Matrix [1999] VFF.mkv", "Site Matrix", 1999);
f("Spider-Man.2002.mkv", "Spider-Man", 2002);
f("Kaamelott/Livre 1/01 - Heat.avi", "Kaamelott", null, "serie", 1);
f("Séries/Breaking Bad/Saison 03/Breaking.Bad.S03E05.FRENCH.mkv", "Breaking Bad", null, "serie", 3);
f("Breaking Bad S01/S01E01.mkv", "Breaking Bad", null, "serie", 1);
f("Friends 2x05.avi", "Friends", null, "serie", 2);
f("Gladiator/VIDEO_TS/VTS_01_1.VOB", "Gladiator", null);
a.strictEqual(L.lireNom("sample.mkv"), null);
const R = L.lireFichiers(["K/Kaamelott/Saison 1/a.avi", "K/Kaamelott/Saison 2/b.avi", "K/Kaamelott/Saison 2/c.avi", "x/notes.txt", "Dune.2021.mkv", "Dune.1984.mkv"]);
a.deepStrictEqual(R.map(x => [x.t, x.a, x.sais, x.n]), [["Dune", 2021, [], 1], ["Dune", 1984, [], 1], ["Kaamelott", null, [1, 2], 3]]);
a.deepStrictEqual(L.lireFichiers([]), []); a.deepStrictEqual(L.lireListe("\n  \nDune 2021\n").map(x => [x.t, x.a]), [["Dune", 2021]]);
// fiches
const s = L.fiche("serie", { id: 5, name: "X", first_air_date: "", number_of_seasons: 3, genres: [{ name: "Action & Adventure" }, { name: "Crime" }], poster_path: "/a.jpg\" onerror=x", created_by: [] });
a.deepStrictEqual([s.id, s.a, s.s, s.g, s.aff], ["serie-5", 0, 3, ["Action", "Aventure", "Policier"], ""]);
a.deepStrictEqual(L.streaming({ results: { FR: { flatrate: [{ provider_name: "N" }], ads: [{ provider_name: "N" }] } } }), ["N"]); a.deepStrictEqual(L.streaming({}), []);
a.deepStrictEqual(L.manque({ type: "serie", etat: "p", s: 4, ok: [1, 3] }), [2, 4]);
// partage : une modification faite pendant l'envoi n'est pas écrasée
let B = { "film-1": { id: "film-1", maj: 20 } }, at = { "film-1": 1 };
L.fusion(B, at, { "film-1": 10 }, [{ id: "film-1", maj: 10 }]); a.strictEqual(B["film-1"].maj, 20); a.ok(at["film-1"]);
L.fusion(B, at, { "film-1": 20 }, [{ id: "film-1", maj: 30, x: 1 }]); a.strictEqual(B["film-1"].maj, 30); a.ok(!at["film-1"]);
// feuille Google simulée
const feuille = () => { const T = [Array(14).fill("t")]; return { T, getLastRow: () => T.length, getRange: (r, c, h = 1, w = 1) => ({ getValues: () => T.slice(r - 1, r - 1 + h).map(l => l.slice(c - 1, c - 1 + w)), setNumberFormat() { return this; }, setValue(v) { T[r - 1][c - 1] = v; }, setValues(V) { V.forEach((l, i) => T[r - 1 + i] = [...l]); } }) }; };
const F = feuille(), t = (id, maj, o = {}) => ({ id, maj, t: "T" + id, type: "film", etat: "a", ...o });
let r = G.traiter_(F, [], 0, 1); a.deepStrictEqual(r.titres, []);
r = G.traiter_(F, [t("film-1", 5), t("film-2", 5, { t: "=1+1" })], 0, 100); a.strictEqual(r.titres.length, 2); a.strictEqual(F.T[2][0], " =1+1");
r = G.traiter_(F, [t("film-3", 6)], 101, 200); a.deepStrictEqual(r.titres.map(x => x.id), ["film-3"]); a.strictEqual(F.T.length, 4);
r = G.traiter_(F, [t("film-1", 3)], 201, 300); a.strictEqual(r.titres[0].maj, 5, "la version ancienne ne remplace pas la récente");
r = G.traiter_(F, [t("film-1", 9, { suppr: 1 })], 301, 400); a.strictEqual(r.titres[0].suppr, 1); a.strictEqual(F.T.length, 4); a.strictEqual(F.T[1][5], "Retiré");
r = G.traiter_(F, [{ id: "mauvais" }, null], 401, 500); a.strictEqual(F.T.length, 4);
// télécommande : ordre remis une seule fois, ordre ancien ignoré, catalogue en plusieurs lots
const M = {}, C = { get: k => M[k] || null, put: (k, v) => { M[k] = v; }, remove: k => { delete M[k]; } };
a.deepStrictEqual(G.tele_(C, { qui: "tel", catalogue: 1 }, 1).liste, "");
G.tele_(C, { qui: "tv", etat: { etat: "liste" }, lot: { id: "9", no: 0, sur: 2, films: [[0, "A"]] } }, 10); G.tele_(C, { qui: "tv", lot: { id: "9", no: 1, sur: 2, films: [[1, "B"]] } }, 11);
r = G.tele_(C, { qui: "tel", catalogue: 1, ordre: { action: "lire", i: 1, nom: "B" } }, 20); a.deepStrictEqual(r.films, [[0, "A"], [1, "B"]]); a.strictEqual(r.etat.vu, 11);
a.strictEqual(G.tele_(C, { qui: "tv" }, 30).ordre.nom, "B"); a.strictEqual(G.tele_(C, { qui: "tv" }, 31).ordre, null);
G.tele_(C, { qui: "tel", ordre: { action: "stop" } }, 40); a.strictEqual(G.tele_(C, { qui: "tv" }, 70000).ordre, null);
console.log("Tous les tests passent.");
