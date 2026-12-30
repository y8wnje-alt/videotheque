/* À charger dans <head>, avant le premier rendu, sans defer ni async.
   Donner à chaque application sa propre clé : <script src="affichage.js" data-cle="comptes_affichage"></script>
   La clé ne doit plus changer ensuite, sinon le choix enregistré est perdu. */
(function () {
  var CHOIX = [["tableau", "Tableau"], ["clair", "Paysage"], ["sombre", "Paysage nuit"]];
  var BARRE = { tableau: "#080e21", clair: "#8fb4e8", sombre: "#101c50" };
  var cle = (document.currentScript && document.currentScript.dataset.cle) || "affichage";
  function valide(v) { return CHOIX.some(function (c) { return c[0] === v; }) ? v : "tableau"; }
  function lire() { try { return valide(localStorage.getItem(cle)); } catch (e) { return "tableau"; } }
  function appliquer(v) {
    document.documentElement.dataset.affichage = v;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = BARRE[v];
  }
  function choisir(v) { v = valide(v); appliquer(v); try { localStorage.setItem(cle, v); } catch (e) {} }
  appliquer(lire());
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("select.affichage").forEach(function (s) {
      CHOIX.forEach(function (c) { s.add(new Option(c[1], c[0])); });
      s.value = document.documentElement.dataset.affichage;
      s.addEventListener("change", function () { choisir(s.value); });
    });
  });
  window.Affichage = { choisir: choisir, lire: lire };
})();
