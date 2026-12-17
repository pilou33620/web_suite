"use strict";
/* Banc de transfert.js : des fenêtres simulées (une par page, chacune son contexte vm), la
   poignée de main « websuite-ici » / « websuite-pret » / « websuite-fichier », la recherche
   du port quand le lanceur a dû en prendre un autre, et les refus.
       node lanceur/banc_transfert.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const { File } = require("buffer");
const CODE = fs.readFileSync(path.join(__dirname, "transfert.js"), "utf8");
const OUTIL_DU_CHEMIN = p => /conception\.html/.test(p) ? "3d" : /editeur-pcb/.test(p) ? "pcb" : "antenna";

/* Une page. `script` : la page charge transfert.js (un autre serveur sur le port, non). */
function fenetre(href, { opener = null, script = true, fetch } = {}) {
  const u = new URL(href), auditeurs = new Set(), dits = [];
  const g = {
    URL, File, setTimeout, clearTimeout, ArrayBuffer, Promise, AbortController,
    location: { href: u.href, protocol: u.protocol, host: u.host, hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash },
    document: { title: "source", currentScript: { dataset: { outil: OUTIL_DU_CHEMIN(u.pathname) } } },
    opener, origine: u.origin, dits,
    fetch: fetch || (() => Promise.reject(new Error("fermé"))),
    history: { replaceState(_a, _b, url) { g.location.hash = ""; g.remplace = url; } },
    addEventListener: (t, f) => t === "message" && auditeurs.add(f),
    removeEventListener: (t, f) => auditeurs.delete(f),
    alert: t => dits.push(t),
    recevoirMessage: e => setTimeout(() => auditeurs.forEach(f => f(e)), 0),
  };
  g.window = g;
  vm.createContext(g);
  if (script) vm.runInContext(CODE, g);
  return g;
}

/* La source S ouvre un onglet ; `charge(url)` dit ce que le serveur du port y sert :
   l'outil (sa page appelle recevoir après `delai` ms) ou autre chose. */
function source(hrefSource, traiter, { charge = () => true, ecoutants = [], delai = 5 } = {}) {
  const S = fenetre(hrefSource, {
    fetch: url => ecoutants.includes(+new URL(url).port) ? Promise.resolve({}) : Promise.reject(new Error("fermé")),
  });
  S.ouverts = [];
  S.open = url => {
    const P = { cur: null, ferme: false,
      postMessage(data, cible) {
        const T = P.cur;
        if (T && (cible === "*" || cible === T.origine)) T.recevoirMessage({ data, origin: S.origine, source: T.opener });
      },
      close() { P.ferme = true; },
      location: { set href(u) { P.aller(u); } },
    };
    P.aller = u => {
      const vers = { postMessage(data, cible) {      // postMessage est asynchrone : T existe à la livraison
        setTimeout(() => { if (P.cur === T && (cible === "*" || cible === S.origine)) S.recevoirMessage({ data, origin: T.origine, source: P }); }, 0);
      } };
      const outil = charge(u);
      const T = fenetre(u, { opener: vers, script: outil });
      P.cur = T; S.cible = T; S.ouverts.push(u);
      if (outil) setTimeout(() => { if (P.cur === T) T.WebSuiteTransfert.recevoir((f, info) => traiter(f, info, T)); }, delai);
    };
    P.aller(url);
    S.onglet = P;
    return P;
  };
  return S;
}
const attendre = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  /* adresses : port du catalogue (ou un autre), ou chemin /o/<id>/ derrière le relais */
  const S0 = fenetre("https://192.168.1.5:8000/editeur-pcb/editeur-pcb.html");
  assert.strictEqual(S0.WebSuiteTransfert.adresse("3d", S0.location), "https://192.168.1.5:8139/conception.html#websuite-recevoir");
  assert.strictEqual(S0.WebSuiteTransfert.adresse("3d", S0.location, 8141), "https://192.168.1.5:8141/conception.html#websuite-recevoir");
  const R0 = fenetre("https://poste.ts.net/o/web_cao/editeur-pcb/editeur-pcb.html");
  assert.strictEqual(R0.WebSuiteTransfert.adresse("antenna", R0.location), "https://poste.ts.net/o/web_antenna/?mode=expert#websuite-recevoir");
  assert.strictEqual(R0.WebSuiteTransfert.adresse("antenna-client", R0.location), "https://poste.ts.net/o/web_antenna/?mode=client#websuite-recevoir");
  assert.strictEqual(S0.WebSuiteTransfert.adresse("antenna-client", S0.location), "https://192.168.1.5:8732/?mode=client#websuite-recevoir");

  /* icônes : celle de l'outil de destination, la personne en plus pour le mode client */
  const ic = S0.WebSuiteTransfert.icone;
  assert.match(ic("pcb", "#c9ced6"), /^<svg [^>]*stroke="#c9ced6"/);
  assert.ok(!/"C"/.test(ic("3d", "currentColor")));
  assert.ok(ic("antenna-client", "red").length > ic("antenna", "red").length);
  assert.strictEqual(ic("inconnu", "red"), "");

  /* sans l'ancre, ou sans ouvreur : pas de réception */
  assert.strictEqual(fenetre("http://h:8139/conception.html").WebSuiteTransfert.recevoir(() => {}), false);
  assert.strictEqual(fenetre("http://h:8139/conception.html#websuite-recevoir").WebSuiteTransfert.recevoir(() => {}), false);

  /* le chemin nominal : texte, puis binaire */
  const recus = [];
  let S = source("http://h:8000/editeur-pcb/editeur-pcb.html", async (f, info, T) => recus.push([f.name, await f.text(), info.role, T.remplace]));
  let ok = await S.WebSuiteTransfert.envoyer("3d", () => attendre(20).then(() => ({ nom: "../carte?.step", contenu: "ISO-10303-21;", role: "carte" })), t => S.dits.push(t));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, [[".._carte_.step", "ISO-10303-21;", "carte", "/conception.html"]]);
  assert.match(S.dits[0], /envoyé à WEB_3D/);

  recus.length = 0;
  S = source("http://h:8139/conception.html", async (f, info) => recus.push([f.name, new Uint8Array(await f.arrayBuffer())[1], info.role]));
  ok = await S.WebSuiteTransfert.envoyer("antenna", () => ({ nom: "p.stp", contenu: new Uint8Array([7, 9]).buffer, role: "antenne" }));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, [["p.stp", 9, "antenne"]]);
  assert.strictEqual(S.cible.location.pathname, "/");

  /* WEB_ANTENNA en mode client : la page s'annonce "antenna", l'adresse garde ?mode=client */
  recus.length = 0;
  S = source("http://h:8000/editeur-pcb/editeur-pcb.html", async (f, info, T) => recus.push([f.name, T.remplace]));
  ok = await S.WebSuiteTransfert.envoyer("antenna-client", () => ({ nom: "c.xml", contenu: "<IPC-2581/>", role: "carte" }));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, [["c.xml", "/?mode=client"]]);

  /* un seul fichier par onglet : un second message est ignoré */
  S.onglet.postMessage({ t: "websuite-fichier", nom: "x.stp", contenu: "y" }, S.cible.origine);
  await attendre(20);
  assert.strictEqual(recus.length, 1);

  /* l'outil cible a dû prendre un autre port : 8139 sert autre chose, 8140 est fermé, 8141 sert un
     autre serveur, 8142 est le bon. L'onglet y est conduit, port après port. */
  recus.length = 0;
  S = source("http://h:8000/editeur-pcb/editeur-pcb.html", async f => recus.push(f.name),
             { charge: u => /:8142\//.test(u), ecoutants: [8141, 8142] });
  ok = await S.WebSuiteTransfert.envoyer("3d", () => ({ nom: "c.step", contenu: "X" }));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, ["c.step"]);
  assert.deepStrictEqual(S.ouverts.map(u => new URL(u).port), ["8139", "8141", "8142"]);

  /* une page longue à démarrer (noyau 3D) : annoncée tout de suite, elle n'est pas quittée */
  recus.length = 0;
  S = source("http://h:8000/x.html", async f => recus.push(f.name), { delai: 9000, ecoutants: [8140] });
  ok = await S.WebSuiteTransfert.envoyer("3d", () => ({ nom: "lent.step", contenu: "X" }));
  await attendre(20);
  assert.strictEqual(ok, true);
  assert.deepStrictEqual(recus, ["lent.step"]);
  assert.strictEqual(S.ouverts.length, 1);

  /* rien à envoyer : l'onglet se referme, rien n'est livré */
  recus.length = 0;
  S = source("http://h:8000/x.html", async f => recus.push(f.name));
  ok = await S.WebSuiteTransfert.envoyer("pcb", () => null);
  assert.strictEqual(ok, false);
  assert.strictEqual(S.onglet.ferme, true);

  /* une fabrication qui échoue : dite, onglet refermé */
  S = source("http://h:8000/x.html", async f => recus.push(f.name));
  ok = await S.WebSuiteTransfert.envoyer("pcb", () => { throw new Error("carte vide"); }, t => S.dits.push(t));
  assert.strictEqual(ok, false);
  assert.match(S.dits[0], /impossible : carte vide/);

  /* la cible refuse un fichier venu d'un autre hôte que le sien, même de son ouvreur */
  recus.length = 0;
  const E = fenetre("http://evil:8000/");
  const C = fenetre("http://h:8000/editeur-pcb/editeur-pcb.html#websuite-recevoir", { opener: { postMessage() {} } });
  C.WebSuiteTransfert.recevoir(f => recus.push(f.name));
  C.recevoirMessage({ data: { t: "websuite-fichier", nom: "z.json", contenu: "{}" }, origin: E.origine, source: C.opener });
  await attendre(20);
  assert.deepStrictEqual(recus, []);

  console.log("banc_transfert : ok");
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
