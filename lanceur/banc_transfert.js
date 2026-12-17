"use strict";
/* Banc de transfert.js : deux fenêtres simulées (une par outil, chacune son contexte vm), la
   poignée de main « websuite-pret » / « websuite-fichier », et les refus.
       node lanceur/banc_transfert.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const { File } = require("buffer");
const CODE = fs.readFileSync(path.join(__dirname, "transfert.js"), "utf8");

function fenetre(href, opener) {
  const u = new URL(href), auditeurs = new Set(), dits = [];
  const g = {
    URL, File, setTimeout, clearTimeout, ArrayBuffer, Promise,
    location: { href: u.href, protocol: u.protocol, host: u.host, hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash },
    document: { title: "source" }, opener: opener || null, origine: u.origin, dits,
    history: { replaceState(_a, _b, url) { g.location.hash = ""; g.remplace = url; } },
    addEventListener: (t, f) => t === "message" && auditeurs.add(f),
    removeEventListener: (t, f) => auditeurs.delete(f),
    alert: t => dits.push(t),
    recevoirMessage: e => setTimeout(() => auditeurs.forEach(f => f(e)), 0),
  };
  g.window = g;
  vm.createContext(g);
  vm.runInContext(CODE, g);
  return g;
}
/* Ce que `de` voit de `vers` : un objet par paire, comme un vrai WindowProxy. */
function vue(de, vers) {
  const v = { postMessage(data, cible) {
    if (cible !== "*" && cible !== vers.origine) return;          // le navigateur ne livre pas
    vers.recevoirMessage({ data, origin: de.origine, source: vue.de(vers, de) });
  }, close() { vers.ferme = true; } };
  return v;
}
const vues = new Map();
vue.de = (de, vers) => { const k = [de, vers]; for (const [a, b] of vues) if (a[0] === de && a[1] === vers) return b;
  const v = vue(de, vers); vues.set(k, v); return v; };

/* La source ouvre la cible ; la cible charge, et appelle recevoir. */
function paire(hrefSource, traiter, autreHote) {
  const S = fenetre(hrefSource);
  S.open = url => {
    const T = fenetre(autreHote ? url.replace(S.location.hostname, autreHote) : url, null);
    T.opener = vue.de(T, S);
    S.cible = T;
    setTimeout(() => { T.recevoir = T.WebSuiteTransfert.recevoir((f, info) => traiter(f, info, T)); }, 5);
    return vue.de(S, T);
  };
  return S;
}
const attendre = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  /* adresses : port du catalogue, ou chemin /o/<id>/ derrière le relais */
  const S0 = fenetre("https://192.168.1.5:8000/editeur-pcb/editeur-pcb.html");
  assert.strictEqual(S0.WebSuiteTransfert.adresse("3d", S0.location), "https://192.168.1.5:8139/conception.html#websuite-recevoir");
  const R0 = fenetre("https://poste.ts.net/o/web_cao/editeur-pcb/editeur-pcb.html");
  assert.strictEqual(R0.WebSuiteTransfert.adresse("antenna", R0.location), "https://poste.ts.net/o/web_antenna/#websuite-recevoir");

  /* sans l'ancre, ou sans ouvreur : pas de réception */
  assert.strictEqual(fenetre("http://h:8139/conception.html").WebSuiteTransfert.recevoir(() => {}), false);
  assert.strictEqual(fenetre("http://h:8139/conception.html#websuite-recevoir").WebSuiteTransfert.recevoir(() => {}), false);

  /* le chemin nominal : texte, puis binaire */
  const recus = [];
  let S = paire("http://h:8000/editeur-pcb/editeur-pcb.html", async (f, info, T) => recus.push([f.name, await f.text(), info.role, T.remplace]));
  let ok = await S.WebSuiteTransfert.envoyer("3d", () => attendre(20).then(() => ({ nom: "../carte?.step", contenu: "ISO-10303-21;", role: "carte" })), t => S.dits.push(t));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, [[".._carte_.step", "ISO-10303-21;", "carte", "/conception.html"]]);
  assert.match(S.dits[0], /envoyé à WEB_3D/);

  recus.length = 0;
  S = paire("http://h:8139/conception.html", async (f, info) => recus.push([f.name, new Uint8Array(await f.arrayBuffer())[1], info.role]));
  ok = await S.WebSuiteTransfert.envoyer("antenna", () => ({ nom: "p.stp", contenu: new Uint8Array([7, 9]).buffer, role: "antenne" }));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, [["p.stp", 9, "antenne"]]);
  assert.strictEqual(S.cible.location.pathname, "/");

  /* un seul fichier par onglet : un second message est ignoré */
  const T = S.cible;
  vue.de(S, T).postMessage({ t: "websuite-fichier", nom: "x.stp", contenu: "y" }, T.origine);
  await attendre(20);
  assert.strictEqual(recus.length, 1);

  /* rien à envoyer : l'onglet se referme, rien n'est livré */
  recus.length = 0;
  S = paire("http://h:8000/x.html", async f => recus.push(f.name));
  ok = await S.WebSuiteTransfert.envoyer("pcb", () => null);
  assert.strictEqual(ok, false);
  assert.strictEqual(S.cible.ferme, true);

  /* une fabrication qui échoue : dite, onglet refermé */
  S = paire("http://h:8000/x.html", async f => recus.push(f.name));
  ok = await S.WebSuiteTransfert.envoyer("pcb", () => { throw new Error("carte vide"); }, t => S.dits.push(t));
  assert.strictEqual(ok, false);
  assert.match(S.dits[0], /impossible : carte vide/);

  /* une cible sur un autre hôte : son « prêt » n'est pas attendu de là, rien n'est livré */
  S = paire("http://h:8000/x.html", async f => recus.push(f.name), "ailleurs");
  S.WebSuiteTransfert.envoyer("pcb", () => ({ nom: "a.json", contenu: "{}" }));
  await attendre(30);
  assert.deepStrictEqual(recus, []);

  /* la cible refuse un fichier venu d'un autre hôte que le sien, même de son ouvreur */
  const C = fenetre("http://h:8000/x.html#websuite-recevoir");
  const E = fenetre("http://evil:8000/");
  C.opener = vue.de(C, E);
  C.WebSuiteTransfert.recevoir(f => recus.push(f.name));
  vue.de(E, C).postMessage({ t: "websuite-fichier", nom: "z.json", contenu: "{}" }, "*");
  await attendre(20);
  assert.deepStrictEqual(recus, []);

  console.log("banc_transfert : ok");
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
