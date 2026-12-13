
/* =========================================================
   LERNTRAINER – ELTERNZENTRALE
   VERSION 1.5.2

   INHALTSVERZEICHNIS

   01 – Konstanten und Programmzustände
   02 – Einstellungsdefinitionen
   03 – Hilfsfunktionen
   04 – Lokaler Speicher
   05 – Erscheinungsbild
   06 – Backend-Kommunikation
   07 – Anmeldung und Sicherheit
   08 – Navigation
   09 – Dashboard und Datenaktualisierung
   10 – Zeitraumauswahl
   11 – Statistikbalken
   12 – Zeitdashboard
   13 – Schulfachübersicht
   14 – Leistungsstatistik
   15 – Schwächenanalyse
   16 – Fachbezogene Einstellungen
   17 – Allgemeine Verwaltung
   18 – Zeiterfassungseinstellungen
   19 – Speicherung und Performance
   20 – Browserereignisse
   21 – Initialisierung\n   
   22 – Historische Backend-Kommunikation\n   
   23 – Backend-Kompatibilitätstests
   28 – Zeitübersicht – Klappfunktionstests
   29 – Heutiger Fortschritt – Lernzeittests
   30 – Heutiger Fortschritt – Farbtests

   ========================================================= */

"use strict";


/* =========================================================
   01 – KONSTANTEN UND PROGRAMMZUSTÄNDE
   ========================================================= */

const ELTERN_API =
  "https://script.google.com/macros/s/AKfycbx6F3oZPn5pFdMUbZvpFOuTuvMVMVS3vMbRLn0aKB-14H-r84Iw1GNd3iaMJr-p3_IE/exec";

const ELTERN_VERSION = "1.5.2";

const ELTERN_SERVER_VERSIONEN = [
  "1.5",
  "1.5.1",
  "1.5.2"
];

const STORAGE = {
  zugang: "lerntrainer_eltern_zugang",
  design: "lerntrainer_eltern_design"
};

const Eltern = {

  schluessel: "",
  daten: null,

  zeitraum: "heute",
  seite: "startseite",
  fach: "mathematik",
  fachansicht: "statistik",

  design: "dark",

  beschaeftigt: false,
  geaendert: false,

  verwaltungsregler: new Map()

};

const $ = id => document.getElementById(id);

let elternLernzeitzielRegler = null;


/* =========================================================
   02 – EINSTELLUNGSDEFINITIONEN
   ========================================================= */

const EINSTELLUNGEN = [

  {
    gruppe: "Tagestraining",
    key: "Tagesziel",
    name: "Aufgaben pro Tag",
    typ: "zahl",
    einheit: "Aufgaben"
  },
  {
    gruppe: "Tagestraining",
    key: "Schwaechenanteil",
    name: "Schwächenanteil",
    typ: "regler",
    einheit: "%",
    info: "Anteil gezielter Schwächenaufgaben im Tagestraining."
  },
  {
    gruppe: "Ueben",
    key: "Schwaechenanteil_Ueben",
    name: "Schwächenanteil",
    typ: "regler",
    einheit: "%",
    info: "Anteil gezielter Schwächenaufgaben beim freien Üben."
  },
  {
    gruppe: "Ueben",
    key: "Uebungsbonus_Aufgaben",
    name: "Aufgaben bis zum Bonus",
    typ: "zahl"
  },
  {
    gruppe: "Ueben",
    key: "Uebungsbonus_Gold",
    name: "Gold pro Übungsbonus",
    typ: "zahl"
  },

  {
    gruppe: "Rechenarten",
    key: "Addition",
    name: "Addition",
    typ: "schalter"
  },
  {
    gruppe: "Rechenarten",
    key: "Subtraktion",
    name: "Subtraktion",
    typ: "schalter"
  },
  {
    gruppe: "Rechenarten",
    key: "Multiplikation",
    name: "Multiplikation",
    typ: "schalter"
  },
  {
    gruppe: "Rechenarten",
    key: "Division",
    name: "Division",
    typ: "schalter"
  },
  {
    gruppe: "Rechenarten",
    key: "Division_mit_Rest",
    name: "Division mit Rest",
    typ: "schalter"
  },

  {
    gruppe: "Zahlenraeume",
    key: "Zahlenraum_Addition",
    name: "Zahlenraum Addition",
    typ: "zahl"
  },
  {
    gruppe: "Zahlenraeume",
    key: "Zahlenraum_Subtraktion",
    name: "Zahlenraum Subtraktion",
    typ: "zahl"
  },
  {
    gruppe: "Zahlenraeume",
    key: "Einmaleins_Min",
    name: "Einmaleins – Minimum",
    typ: "zahl"
  },
  {
    gruppe: "Zahlenraeume",
    key: "Einmaleins_Max",
    name: "Einmaleins – Maximum",
    typ: "zahl"
  },
  {
    gruppe: "Zahlenraeume",
    key: "Division_Max",
    name: "Division – maximaler Dividend",
    typ: "zahl"
  },
  {
    gruppe: "Zahlenraeume",
    key: "Divisor_Max",
    name: "Division – maximaler Divisor",
    typ: "zahl"
  },

  {
    gruppe: "Gold",
    key: "Gold_Versuch1",
    name: "Erster Versuch richtig",
    typ: "zahl"
  },
  {
    gruppe: "Gold",
    key: "Gold_Versuch2",
    name: "Zweiter Versuch richtig",
    typ: "zahl"
  },
  {
    gruppe: "Gold",
    key: "Gold_Versuch3",
    name: "Dritter Versuch richtig",
    typ: "zahl"
  },
  {
    gruppe: "Gold",
    key: "Gold_Hilfe",
    name: "Mit Lösungshilfe",
    typ: "zahl"
  },
  {
    gruppe: "Gold",
    key: "Gold_Tagesziel",
    name: "Tagesziel abgeschlossen",
    typ: "zahl"
  },

  {
    gruppe: "Gewichtung",
    key: "Gewicht_Fehlerquote",
    name: "Fehlerquote",
    typ: "regler",
    einheit: "%"
  },
  {
    gruppe: "Gewichtung",
    key: "Gewicht_Versuche",
    name: "Benötigte Versuche",
    typ: "regler",
    einheit: "%"
  },
  {
    gruppe: "Gewichtung",
    key: "Gewicht_Rechenzeit",
    name: "Rechenzeit",
    typ: "regler",
    einheit: "%"
  },
  {
    gruppe: "Gewichtung",
    key: "Gewicht_RichtigInFolge",
    name: "Richtige Antworten in Folge",
    typ: "regler",
    einheit: "%"
  }

];

const EINSTELLUNGSGRUPPEN = [

  "Tagestraining",
  "Ueben",
  "Rechenarten",
  "Zahlenraeume",
  "Gold",
  "Gewichtung"

];

const GEWICHTUNGSKEYS = [

  "Gewicht_Fehlerquote",
  "Gewicht_Versuche",
  "Gewicht_Rechenzeit",
  "Gewicht_RichtigInFolge"

];


/* =========================================================
   03 – HILFSFUNKTIONEN
   ========================================================= */

function zahl(wert) {

  const n = Number(wert);

  return Number.isFinite(n) ? n : 0;

}

function zahlText(wert) {

  return zahl(wert).toLocaleString("de-DE");

}

function prozent(wert) {

  return Math.max(
    0,
    Math.min(100, zahl(wert))
  );

}

function prozentText(wert) {

  return Math.round(prozent(wert)) + " %";

}

function anteil(teil, gesamt) {

  return gesamt > 0
    ? teil / gesamt * 100
    : 0;

}

function zeitText(sekunden) {

  const s = Math.max(
    0,
    Math.floor(zahl(sekunden))
  );

  const stunden = Math.floor(s / 3600);
  const minuten = Math.floor(s % 3600 / 60);
  const rest = s % 60;

  if (stunden > 0) {

    return stunden + " Std. " +
      minuten + " Min.";

  }

  if (minuten > 0) {

    return minuten + " Min. " +
      rest + " Sek.";

  }

  return rest + " Sek.";

}

function datumText(wert) {

  if (!wert) return "–";

  const teile = String(wert).split("-");

  if (teile.length !== 3) {

    return String(wert);

  }

  return teile[2] + "." +
    teile[1] + "." +
    teile[0];

}

function nameText(wert) {

  return String(wert || "")
    .replace(/_/g, " ");

}

function textSetzen(id, text) {

  const element = $(id);

  if (element) {

    element.textContent = text;

  }

}

function balkenSetzen(id, wert) {

  const element = $(id);

  if (element) {

    element.style.width =
      prozent(wert) + "%";

  }

}

function elementErstellen(
  typ,
  klasse,
  text
) {

  const element =
    document.createElement(typ);

  if (klasse) {

    element.className = klasse;

  }

  if (text !== undefined) {

    element.textContent = text;

  }

  return element;

}

function leertext(container, text) {

  container.appendChild(
    elementErstellen(
      "p",
      "leertext",
      text
    )
  );

}

function meldung(id, text, typ = "") {

  const element = $(id);

  if (!element) return;

  element.textContent = text;

  element.className =
    "meldung" + (typ ? " " + typ : "");

  element.hidden = !text;

}

function beschaeftigtSetzen(wert) {

    Eltern.beschaeftigt = Boolean(wert);

  elternLernzeitzielSperrungAktualisieren();

  verwaltungsreglerAktualisieren();

  if ($("aktualisierenButton")) {

    $("aktualisierenButton").disabled =
      Eltern.beschaeftigt;

  }

  if ($("gewichtungSumme")) {

    gewichtungAktualisieren();

  }

}


/* =========================================================
   04 – LOKALER SPEICHER
   ========================================================= */

function speicherLesen(key) {

  try {

    return localStorage.getItem(key);

  } catch {

    return null;

  }

}

function speicherSchreiben(key, wert) {

  try {

    localStorage.setItem(key, wert);

    return true;

  } catch {

    return false;

  }

}

function speicherLoeschen(key) {

  try {

    localStorage.removeItem(key);

  } catch {

    // Browser erlaubt keinen lokalen Speicher.

  }

}


/* =========================================================
   05 – ERSCHEINUNGSBILD
   ========================================================= */

function designSetzen(
  design,
  speichern = true
) {

  Eltern.design =
    design === "light"
      ? "light"
      : "dark";

  document.documentElement.dataset.theme =
    Eltern.design;

  const meta = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (meta) {

    meta.content =
      Eltern.design === "dark"
        ? "#111827"
        : "#14243c";

  }

  document.querySelectorAll(
    "[data-design]"
  ).forEach(button => {

    const aktiv =
      button.dataset.design === Eltern.design;

    button.classList.toggle(
      "aktiv",
      aktiv
    );

    button.setAttribute(
      "aria-pressed",
      String(aktiv)
    );

  });

  if (speichern) {

    const ok = speicherSchreiben(
      STORAGE.design,
      Eltern.design
    );

    textSetzen(
      "designHinweis",
      ok
        ? "Die Auswahl wird nur auf diesem Gerät und in diesem Browser gespeichert."
        : "Der Browser erlaubt keine dauerhafte Speicherung. Die Auswahl gilt bis zum Schließen der Seite."
    );

  }

}

function designEinrichten() {

  const karte = elementErstellen(
    "article",
    "karte"
  );

  karte.appendChild(
    elementErstellen(
      "h2",
      "",
      "Erscheinungsbild"
    )
  );

  const auswahl = elementErstellen(
    "div",
    "design-auswahl"
  );

  [
    ["dark", "Dunkel"],
    ["light", "Hell"]
  ].forEach(([wert, name]) => {

    const button = elementErstellen(
      "button",
      "",
      name
    );

    button.type = "button";
    button.dataset.design = wert;

    button.addEventListener(
      "click",
      () => designSetzen(wert)
    );

    auswahl.appendChild(button);

  });

  karte.appendChild(auswahl);

  const hinweis = elementErstellen(
    "p",
    "design-hinweis",
    "Die Auswahl gilt nur für dieses Gerät und diesen Browser."
  );

  hinweis.id = "designHinweis";

  karte.appendChild(hinweis);

   const verwaltung = $("verwaltungEinstellungen");

  verwaltung.appendChild(karte);

  designSetzen(
    speicherLesen(STORAGE.design) || "dark",
    false
  );

  return karte;

}


/* =========================================================
   06 – BACKEND-KOMMUNIKATION
   ========================================================= */

async function apiAnfrage(
  aktion,
  methode = "GET",
  daten = null
) {

  const parameter = new URLSearchParams();

  parameter.set("aktion", aktion);

  parameter.set(
    "schluessel",
    Eltern.schluessel
  );

  let url = ELTERN_API;

  const optionen = {

    method: methode,
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "follow"

  };

  if (methode === "GET") {

    parameter.set(
      "zeitraum",
      daten?.zeitraumOverride || Eltern.zeitraum
    );

    if (
      aktion === "eltern_historie" &&
      daten &&
      daten.datum
    ) {

      parameter.set(
        "datum",
        daten.datum
      );

    }

    parameter.set(
      "_",
      String(Date.now())
    );

    url += "?" + parameter.toString();

  } else {

    parameter.set(
      "daten",
      JSON.stringify(daten || {})
    );

    optionen.body = parameter;

  }

  const controller = new AbortController();

  optionen.signal = controller.signal;

  const timeout = setTimeout(
    () => controller.abort(),
    45000
  );

  try {

    const antwort = await fetch(
      url,
      optionen
    );

    if (!antwort.ok) {

      throw new Error(
        "Server nicht erreichbar."
      );

    }

    const ergebnis = await antwort.json();

    if (ergebnis.status === "VERWEIGERT") {

      const fehler = new Error(
        "Der Eltern-Zugangsschlüssel ist ungültig."
      );

      fehler.zugangVerweigert = true;

      throw fehler;

    }

    if (ergebnis.status !== "OK") {

      throw new Error(
        ergebnis.meldung ||
        "Die Anfrage konnte nicht verarbeitet werden."
      );

    }

    return ergebnis;

  } catch (fehler) {

    if (fehler.name === "AbortError") {

      throw new Error(
        "Zeitüberschreitung. Bitte erneut versuchen."
      );

    }

    throw fehler;

  } finally {

    clearTimeout(timeout);

  }

}

function zugangsfehlerBehandeln(fehler) {

  if (!fehler.zugangVerweigert) {

    return false;

  }

  abmelden(true);

  meldung(
    "loginMeldung",
    fehler.message,
    "fehler"
  );

  return true;

}


/* =========================================================
   07 – ANMELDUNG UND SICHERHEIT
   ========================================================= */

async function anmelden(
  schluessel,
  merken = false
) {

  if (Eltern.beschaeftigt) return;

  beschaeftigtSetzen(true);

  Eltern.schluessel =
    String(schluessel || "").trim();

  $("loginButton").disabled = true;

  textSetzen(
    "loginButton",
    "Anmeldung läuft ..."
  );

  meldung("loginMeldung", "");

  try {

    if (!Eltern.schluessel) {

      throw new Error(
        "Bitte Zugangsschlüssel eingeben."
      );

    }

    Eltern.zeitraum = "heute";
    if (typeof ElternHistorie !== "undefined") ElternHistorie.datum = ElternHistorie.heute();
    await dashboardAbrufen();

    let gespeichert = true;

    if (merken) {

      gespeichert = speicherSchreiben(
        STORAGE.zugang,
        Eltern.schluessel
      );

    } else {

      speicherLoeschen(STORAGE.zugang);

    }

    $("elternSchluessel").value = "";

    $("anmeldung").hidden = true;
    $("elternApp").hidden = false;

    Eltern.geaendert = false;

    seiteAnzeigen("startseite", true);

    allesAnzeigen();

    if (!gespeichert) {

      meldung(
        "appMeldung",
        "Die Anmeldung konnte nicht dauerhaft gespeichert werden.",
        "hinweis"
      );

    }

  } catch (fehler) {

    Eltern.schluessel = "";
    Eltern.daten = null;
  Eltern.tagesdaten = null;

    $("elternApp").hidden = true;
    $("anmeldung").hidden = false;

    if (fehler.zugangVerweigert) {

      speicherLoeschen(STORAGE.zugang);

    }

    meldung(
      "loginMeldung",
      fehler.message,
      "fehler"
    );

    } finally {

    beschaeftigtSetzen(false);

    elternHistorieAnzeigeAktualisieren();

    $("loginButton").disabled = false;

    textSetzen(
      "loginButton",
      "Anmelden"
    );

  }

}

async function abmelden(erzwungen = false) {
  if (
    !erzwungen &&
    !(await aenderungenVerwerfen())
  ) return;

  fachVerwaltungEntwurf=null; fachVerwaltungGespeichert=null;
  document.getElementById("fachVerwaltungListe").replaceChildren();
  document.getElementById("fachVerwaltungSpeichern").disabled=true;

  speicherLoeschen(STORAGE.zugang);

  Eltern.schluessel = "";
  Eltern.daten = null;
  Eltern.tagesdaten = null;
  Eltern.geaendert = false;
  Eltern.zeitraum = "heute";
  Eltern.fachansicht = "statistik";
  Eltern.fach = "mathematik";

  $("elternApp").hidden = true;
  $("anmeldung").hidden = false;

  $("elternSchluessel").value = "";
  $("zugangMerken").checked = false;

  meldung("loginMeldung", "");
  meldung("appMeldung", "");
  meldung("speicherMeldung", "");

    verwaltungsreglerZuruecksetzen();

  elternLernzeitzielZuruecksetzen();

    elternHistorieAnzeigeAktualisieren();

  // Zeitübersicht bei Abmeldung einklappen.

  const zeituebersicht =
    $("startseite").querySelector("details");

  if (zeituebersicht) {

    zeituebersicht.open = false;

  }

  // Das Erscheinungsbild bleibt erhalten.

}


/* =========================================================
   08 – NAVIGATION
   ========================================================= */

function aenderungenVorhanden() {

  if (Eltern.geaendert) {

    return true;

  }

  return [...Eltern.verwaltungsregler.values()]

    .some(regler => regler.geaendert());

}

function aenderungenZuruecksetzen() {
  Eltern.geaendert = false;
  einstellungenAnzeigen();
  verwaltungsreglerVerwerfen();
  gewichtungAktualisieren();
  meldung("speicherMeldung", "");
}

async function aenderungenVerwerfen() {
  if (!aenderungenVorhanden()) return true;
  if (Eltern.beschaeftigt) return false;
  const dialog = $("aenderungenDialog");
  if (dialog.open) return false;
  const wahl = await new Promise(resolve => {
    dialog.returnValue = "cancel";
    dialog.addEventListener("close", () => resolve(dialog.returnValue), {once:true});
    dialog.showModal();
  });
  if (wahl === "discard") {
    aenderungenZuruecksetzen();
    return true;
  }
  if (wahl !== "save") return false;
  if (Eltern.geaendert && !(await einstellungenSpeichern())) return false;
  for (const regler of Eltern.verwaltungsregler.values()) {
    if (regler.geaendert()) await regler.speichern();
  }
  return !aenderungenVorhanden();
}

function fachSpeicherleisteAktualisieren() {
  $("fachSpeicherleiste").hidden = !(Eltern.seite === "fachseite" && Eltern.fachansicht === "einstellungen");
}

async function seiteAnzeigen(
  seite,
  erzwungen = false
) {

  if (
    !erzwungen &&
    !(await aenderungenVerwerfen())
  ) return;

  Eltern.seite = seite;
  fachSpeicherleisteAktualisieren();
  elternBereicheSchliessen();

  [
    "startseite",
    "fachseite",
    "verwaltungsseite",
    "platzhalterseite"
  ].forEach(id => {

    $(id).hidden = id !== seite;

  });

  $("zurueckButton").hidden =
    seite === "startseite";

  $("verwaltungButton").hidden =
    seite === "verwaltungsseite";

  if (seite === "startseite") {

    textSetzen(
      "seitenTitel",
      "Lerntrainer"
    );

  } else if (seite === "fachseite") {

    const fach = aktuellesFach();

    textSetzen(
      "seitenTitel",
      fach ? fach.name : "Schulfach"
    );

  } else if (seite === "platzhalterseite") {
    textSetzen("seitenTitel", Eltern.platzhalterName);
  } else {

    textSetzen(
      "seitenTitel",
      "Verwaltung"
    );

    verwaltungAnzeigen();

  }

  window.scrollTo(0, 0);

}

function aktuellesFach() {

  return Eltern.daten?.faecher.find(
    fach => fach.id === Eltern.fach
  );

}

async function fachOeffnen(id) {

  if (Eltern.beschaeftigt) return;

  if (!(await aenderungenVerwerfen())) return;

  const platzhalter = ELTERN_PLATZHALTER.find(f => f.id === id);
  if (platzhalter && !Eltern.daten.faecher.some(f => f.id === id)) {
    Eltern.platzhalterName = platzhalter.name;
    seiteAnzeigen("platzhalterseite", true);
    return;
  }
  Eltern.fach = id;

  fachAnzeigen();

  fachansichtAnzeigen(
    "statistik",
    true
  );

  seiteAnzeigen(
    "fachseite",
    true
  );

}

async function fachansichtAnzeigen(
  ansicht,
  erzwungen = false
) {

  if (
    !erzwungen &&
    !(await aenderungenVerwerfen())
  ) return;

  Eltern.fachansicht = ansicht;
  fachSpeicherleisteAktualisieren();
  elternBereicheSchliessen();

  $("fachStatistik").hidden =
    ansicht !== "statistik";

  $("fachSchwaechen").hidden =
    ansicht !== "schwaechen";

  $("fachEinstellungen").hidden =
    ansicht !== "einstellungen";

  document.querySelectorAll(
    "[data-fachansicht]"
  ).forEach(button => {

    const aktiv =
      button.dataset.fachansicht === ansicht;

    button.classList.toggle(
      "aktiv",
      aktiv
    );

    button.setAttribute(
      "aria-pressed",
      String(aktiv)
    );

  });

}


/* =========================================================
   09 – DASHBOARD UND DATENAKTUALISIERUNG
   ========================================================= */

async function dashboardAbrufen(fachlisteAktualisieren = false) {

  const historie =

    typeof ElternHistorie !== "undefined"

      ? ElternHistorie

      : null;

  const datum = historie

    ? historie.datum || historie.heute()

    : null;

  const ergebnis = await elternDashboardDatenAbrufen(

    apiAnfrage,

    Eltern.zeitraum,

    datum,

    historie

  );

  // Tageswerte separat abrufen, ohne den gewählten Statistikzeitraum zu ändern.
  const istHeute = Eltern.zeitraum === "heute" && (!historie || datum === historie.heute());
  let tagesdaten = ergebnis.daten;
  if (!istHeute) {
    const tag = await elternDashboardDatenAbrufen(
      (aktion, methode = "GET", daten = null) => apiAnfrage(aktion, methode, {...daten, zeitraumOverride: "heute"}),
      "heute", historie ? historie.heute() : null, historie
    );
    tagesdaten = tag.daten;
  }
  if (historie) {

    if (ergebnis.historisch) {

      historie.uebernehmen(ergebnis.daten);

    } else {

      historie.zuruecksetzen();

    }

  }

  if (!fachVerwaltungEntwurf || fachlisteAktualisieren) await fachVerwaltungLaden(fachlisteAktualisieren);
  Eltern.tagesdaten = tagesdaten;
  Eltern.daten = ergebnis.daten;
  return ergebnis.daten;

}

async function dashboardLaden(fachlisteAktualisieren = false) {

  if (Eltern.beschaeftigt) return false;

  beschaeftigtSetzen(true);

  $("ladeAnzeige").hidden = false;

  meldung("appMeldung", "");

  try {

    await dashboardAbrufen(fachlisteAktualisieren);

    allesAnzeigen();

    return true;

  } catch (fehler) {

    if (!zugangsfehlerBehandeln(fehler)) {

      meldung(
        "appMeldung",
        fehler.message,
        "fehler"
      );

    }

    return false;

  } finally {

    $("ladeAnzeige").hidden = true;

    beschaeftigtSetzen(false);

    elternHistorieAnzeigeAktualisieren();

  }

}

function allesAnzeigen() {

  if (!Eltern.daten) return;

  zeitraumButtonsAktualisieren();

  zeitdashboardAnzeigen();

  fachKachelnAnzeigen($("fachKacheln"), elternKachelZustand());

  fachAnzeigen();

  verwaltungAnzeigen();

  elternHistorieAnzeigeAktualisieren();

}


/* =========================================================
   10 – ZEITRAUMAUSWAHL
   ========================================================= */

function zeitraumButtonsAktualisieren() {

  document.querySelectorAll(
    "[data-zeitraum]"
  ).forEach(button => {

    const aktiv =
      button.dataset.zeitraum ===
      Eltern.zeitraum;

    button.classList.toggle(
      "aktiv",
      aktiv
    );

    button.setAttribute(
      "aria-pressed",
      String(aktiv)
    );

  });

}

async function zeitraumWaehlen(zeitraum) {

  if (Eltern.beschaeftigt) return;

  /* -----------------------------------------------------
     Historiennavigation – Backend ab Version 1.5.2
     ----------------------------------------------------- */

  if (

    typeof ElternHistorie !== "undefined" &&

    Eltern.daten?.diagramm &&

    Eltern.daten?.kalender

  ) {

    const typ = zeitraum === "heute"
      ? "tag"
      : zeitraum;

    const datum = zeitraum === "heute"
      ? ElternHistorie.heute()
      : ElternHistorie.datum ||
        ElternHistorie.heute();

    return await ElternHistorie.wechseln(
      typ,
      datum
    );

  }

  /* -----------------------------------------------------
     Bisherige Navigation – Backend Version 1.5
     ----------------------------------------------------- */

  if (zeitraum === Eltern.zeitraum) return;

  if (!(await aenderungenVerwerfen())) return;

  const vorher = Eltern.zeitraum;

  Eltern.zeitraum = zeitraum;

  zeitraumButtonsAktualisieren();

  const ok = await dashboardLaden();

  if (!ok && Eltern.schluessel) {

    Eltern.zeitraum = vorher;

    zeitraumButtonsAktualisieren();

  }

}


/* =========================================================
   11 – STATISTIKBALKEN
   ========================================================= */

function statistikBalken(
  container,
  name,
  wert,
  prozentwert,
  farbe = "var(--blau)",
  info = "",
  schwaeche = false
) {

  const eintrag = elementErstellen(
    "div",
    schwaeche
      ? "balken-eintrag schwaeche-eintrag"
      : "balken-eintrag"
  );

  const kopf = elementErstellen(
    "div",
    "balken-kopf"
  );

  kopf.appendChild(
    elementErstellen("span", "", name)
  );

  kopf.appendChild(
    elementErstellen("span", "", wert)
  );

  const hintergrund = elementErstellen(
    "div",
    "balken-hintergrund"
  );

  const fuellung = elementErstellen(
    "div",
    "balken-fuellung"
  );

  fuellung.style.width =
    prozent(prozentwert) + "%";

  fuellung.style.background = farbe;

  hintergrund.appendChild(fuellung);

  eintrag.appendChild(kopf);
  eintrag.appendChild(hintergrund);

  if (info) {

    eintrag.appendChild(
      elementErstellen(
        "div",
        "balken-info",
        info
      )
    );

  }

  container.appendChild(eintrag);

}


/* =========================================================
   12 – ZEITDASHBOARD
   ========================================================= */

function zeitdashboardAnzeigen() {

  const zeiten = Eltern.daten.zeiten;

  textSetzen(
    "overallTime",
    zeitText(zeiten.overall)
  );

  textSetzen(
    "aktiveLernzeit",
    zeitText(zeiten.lernzeit)
  );

  textSetzen(
    "menueZeit",
    zeitText(zeiten.menue)
  );

  textSetzen(
    "pausenZeit",
    zeitText(zeiten.pause)
  );

  const aktivAnteil = anteil(
    zahl(zeiten.lernzeit),
    zahl(zeiten.overall)
  );

  textSetzen(
    "aktivAnteil",
    prozentText(aktivAnteil)
  );

  balkenSetzen(
    "aktivBalken",
    aktivAnteil
  );

  if (Eltern.zeitraum === "gesamt") {

    textSetzen(
      "zeitraumAnzeige",
      "Gesamter Zeitraum"
    );

  } else if (zeiten.start === zeiten.ende) {

    textSetzen(
      "zeitraumAnzeige",
      datumText(zeiten.start)
    );

  } else {

    textSetzen(
      "zeitraumAnzeige",
      datumText(zeiten.start) +
      " – " +
      datumText(zeiten.ende)
    );

  }

  const container = $("fachZeitBalken");

  container.replaceChildren();

  const faecher = [
    ...(zeiten.faecher || [])
  ].sort(
    (a, b) => zahl(b.sekunden) -
              zahl(a.sekunden)
  );

  if (!faecher.length) {

    leertext(
      container,
      "Noch keine Schulfächer vorhanden."
    );

  }

  faecher.forEach(fach => {

    const p = anteil(
      zahl(fach.sekunden),
      zahl(zeiten.lernzeit)
    );

    statistikBalken(
      container,
      fach.name,
      zeitText(fach.sekunden),
      p,
      fach.farbe || "var(--blau)",
      prozentText(p) + " der aktiven Lernzeit"
    );

    elternTageszieleFachAnzeigen(

      container.lastElementChild,

      fach.id

    );

  });

}


/* =========================================================
   13 – SCHULFACHÜBERSICHT
   ========================================================= */

// ---------------------------------------------------------
// 13.1 – Fachkacheln
// ---------------------------------------------------------


function fachKachelnAnzeigen(
  container = $("fachKacheln"),
  eltern = Eltern,
  tageszieleAnzeigen = elternTageszieleFachAnzeigen,
  fachOeffnenFn = fachOeffnen,
  anzahlAnzeigen = textSetzen
) {

  container.replaceChildren();

  const faecher = eltern.daten.faecher;

  anzahlAnzeigen(
    "fachAnzahl",
    faecher.length +
      (faecher.length === 1
        ? " Schulfach"
        : " Schulfächer")
  );

  [...faecher].sort((a,b)=>fachVerwaltungRang(a.id)-fachVerwaltungRang(b.id)).forEach(fach => {

    const button = elementErstellen(
      "button",
      "fach-kachel"
    );

    button.type = "button";
    button.dataset.fach = fach.id;

    const bild = elementErstellen(fach.platzhalter ? "div" : "img", fach.platzhalter ? "fach-platzhalterbild" : "", fach.platzhalter ? fach.symbol : undefined);
    if (!fach.platzhalter) { bild.src = fach.bild; bild.alt = ""; }

    const zeit =
      eltern.daten.zeiten.faecher.find(
        f => f.id === fach.id
      );

    button.appendChild(bild);

    button.appendChild(
      elementErstellen(
        "h3",
        "",
        fach.name
      )
    );

    button.appendChild(
      elementErstellen(
        "div",
        "fach-zeit",
        zeitText(zeit?.sekunden || 0)
      )
    );


    /* ---------------------------------------------------
       Tagesziele innerhalb der Schulfachkachel
       --------------------------------------------------- */

    const tagesziele = elementErstellen(
      "div",
      "fach-kachel-tagesziele"
    );

    if (fach.platzhalter) {
      const karte = elementErstellen("div", "tagesziele");
      for (const [titel, wert] of [["Tagesziel Aufgaben", "0 / 0"], ["Tagesziel Lernzeit", "0:00 / 0 Min."]]) {
        const eintrag = elementErstellen("div", "tagesziel-eintrag");
        const kopf = elementErstellen("div", "tagesziel-kopf");
        kopf.append(elementErstellen("span", "tagesziel-titel", titel), elementErstellen("strong", "tagesziel-wert", wert));
        eintrag.append(kopf, elementErstellen("div", "tagesziel-balken"), elementErstellen("div", "tagesziel-hinweis", "Noch nicht verfügbar"));
        karte.append(eintrag);
      }
      tagesziele.append(karte);
    } else {
      tageszieleAnzeigen(tagesziele, fach.id, eltern);
    }

    if (tagesziele.children.length > 0) {

      button.appendChild(tagesziele);

    }


    /* ---------------------------------------------------
       Fachnavigation
       --------------------------------------------------- */

    button.appendChild(
      elementErstellen(
        "div",
        "fach-status",
        fach.platzhalter ? "In Arbeit" : "Statistik und Einstellungen"
      )
    );

    button.addEventListener(
      "click",
      () => fachOeffnenFn(fach.id)
    );

    container.appendChild(button);

  });

}


/* =====================================================
   13.1.1 – SCHULFACHKACHELN TESTEN
   VERSION 1.5.2

   Ausschliesslich isolierte Testcontainer.
   Keine Serveranfragen.
   Keine Aenderungen an produktiven Daten.
   ===================================================== */

function elternFachKachelnTesten() {

  let bestanden = 0;
  let gesamt = 0;

  function test(name, fn) {

    gesamt++;

    try {

      if (!fn()) {

        throw new Error(
          "Erwartung nicht erfuellt."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(
        "FEHLER: " + name,
        fehler.message
      );

    }

  }


  /* ---------------------------------------------------
     01 – ISOLIERTE TESTUMGEBUNG
     --------------------------------------------------- */

  function umgebung(
    zeitraum = "heute",
    mehrereFaecher = false
  ) {

    const container =
      document.createElement("div");

    const aufrufe = [];
    const navigation = [];
    const anzahl = [];

    const faecher = [

      {
        id: "mathematik",
        name: "Mathematik",
        bild: "mathe.png"
      }

    ];

    if (mehrereFaecher) {

      faecher.push({

        id: "deutsch",
        name: "Deutsch",
        bild: "deutsch.png"

      });

    }

    const eltern = {

      zeitraum,

      daten: {

        version: "1.5.2",

        faecher,

        zeiten: {

          faecher: [

            {
              id: "mathematik",
              sekunden: 504
            }

          ]

        }

      }

    };

    function tageszieleAnzeigen(
      ziel,
      fach,
      zustand
    ) {

      aufrufe.push({

        ziel,
        fach,
        zustand

      });

      if (zustand.zeitraum !== "heute") {

        return false;

      }

      ziel.appendChild(

        elementErstellen(
          "div",
          "tagesziele",
          "Simuliertes Tagesziel"
        )

      );

      return true;

    }

    function anzeigen() {

      fachKachelnAnzeigen(

        container,

        eltern,

        tageszieleAnzeigen,

        id => navigation.push(id),

        (id, wert) => anzahl.push({
          id,
          wert
        })

      );

    }

    return {

      container,
      eltern,
      aufrufe,
      navigation,
      anzahl,
      anzeigen

    };

  }


  /* ---------------------------------------------------
     02 – GRUNDFUNKTIONEN
     --------------------------------------------------- */

  console.log(
    "===== GRUNDFUNKTIONEN ====="
  );

  const u = umgebung();

  u.anzeigen();

  const kachel =
    u.container.querySelector(".fach-kachel");

  test("Eine Fachkachel erstellt", () =>

    u.container.children.length === 1

  );

  test("Fachkachel ist ein Button", () =>

    kachel.tagName === "BUTTON"

  );

  test("Button-Typ korrekt", () =>

    kachel.type === "button"

  );

  test("Fach-ID vorhanden", () =>

    kachel.dataset.fach === "mathematik"

  );

  test("Fachname korrekt", () =>

    kachel.querySelector("h3")
      .textContent === "Mathematik"

  );

  test("Fachbild erhalten", () =>

    kachel.querySelector("img")
      .getAttribute("src") === "mathe.png"

  );

  test("Lernzeit korrekt", () =>

    kachel.querySelector(".fach-zeit")
      .textContent === "8 Min. 24 Sek."

  );

  test("Fachstatus erhalten", () =>

    kachel.querySelector(".fach-status")
      .textContent ===
        "Statistik und Einstellungen"

  );

  test("Einzahl korrekt", () =>

    u.anzahl[0].wert === "1 Schulfach"

  );


  /* ---------------------------------------------------
     03 – TAGESZIELINTEGRATION
     --------------------------------------------------- */

  console.log(
    "===== TAGESZIELINTEGRATION ====="
  );

  test("Tageszielmodul einmal aufgerufen", () =>

    u.aufrufe.length === 1

  );

  test("Richtige Fach-ID uebergeben", () =>

    u.aufrufe[0].fach === "mathematik"

  );

  test("Originaler Zustand uebergeben", () =>

    u.aufrufe[0].zustand === u.eltern

  );

  test("Tageszielcontainer vorhanden", () =>

    !!kachel.querySelector(
      ".fach-kachel-tagesziele"
    )

  );

  test("Tageszielinhalt vorhanden", () =>

    !!kachel.querySelector(
      ".fach-kachel-tagesziele .tagesziele"
    )

  );

  test("Tagesziele nach Lernzeit", () =>

    kachel.querySelector(".fach-zeit")
      .nextElementSibling
      .classList.contains(
        "fach-kachel-tagesziele"
      )

  );

  test("Tagesziele vor Fachstatus", () =>

    kachel.querySelector(".fach-status")
      .previousElementSibling
      .classList.contains(
        "fach-kachel-tagesziele"
      )

  );

  test("Keine verschachtelten Buttons", () =>

    kachel.querySelectorAll("button")
      .length === 0

  );


  /* ---------------------------------------------------
     04 – HISTORISCHE ZEITRAEUME
     --------------------------------------------------- */

  console.log(
    "===== HISTORISCHE ZEITRAEUME ====="
  );

  for (const zeitraum of [

    "woche",
    "monat",
    "jahr",
    "gesamt"

  ]) {

    test(
      "Keine Tagesziele: " + zeitraum,
      () => {

        const h = umgebung(zeitraum);

        h.anzeigen();

        return !h.container.querySelector(
          ".fach-kachel-tagesziele"
        );

      }
    );

  }


  /* ---------------------------------------------------
     05 – WEITERE SCHULFAECHER
     --------------------------------------------------- */

  console.log(
    "===== WEITERE SCHULFAECHER ====="
  );

  const mehrere =
    umgebung("heute", true);

  mehrere.anzeigen();

  test("Zwei Fachkacheln erstellt", () =>

    mehrere.container.children.length === 2

  );

  test("Mehrzahl korrekt", () =>

    mehrere.anzahl[0].wert === "2 Schulfächer"

  );

  test("Deutsch automatisch unterstuetzt", () =>

    !!mehrere.container.querySelector(
      '[data-fach="deutsch"]'
    )

  );

  test("Tageszielmodul fuer beide Faecher", () =>

    mehrere.aufrufe.length === 2

  );

  test("Deutsch ohne Zeitdaten korrekt", () =>

    mehrere.container.querySelector(
      '[data-fach="deutsch"] .fach-zeit'
    ).textContent === "0 Sek."

  );


  /* ---------------------------------------------------
     06 – NAVIGATION UND AKTUALISIERUNG
     --------------------------------------------------- */

  console.log(
    "===== NAVIGATION ====="
  );

  test("Mathematik bleibt anklickbar", () => {

    kachel.click();

    return u.navigation[0] === "mathematik";

  });

  test("Deutsch bleibt anklickbar", () => {

    mehrere.container.querySelector(
      '[data-fach="deutsch"]'
    ).click();

    return mehrere.navigation[0] === "deutsch";

  });

  test("Tageszielbereich verhindert Navigation nicht", () => {

    kachel.querySelector(".tagesziele")
      .click();

    return (

      u.navigation.length === 2 &&

      u.navigation[1] === "mathematik"

    );

  });

  test("Aktualisierung ohne doppelte Kacheln", () => {

    u.anzeigen();

    return u.container.children.length === 1;

  });

  test("Aktualisierung ohne doppelte Tagesziele", () =>

    u.container.querySelectorAll(
      ".fach-kachel-tagesziele"
    ).length === 1

  );

  test("Zeitraumwechsel entfernt Tagesziele", () => {

    u.eltern.zeitraum = "monat";

    u.anzeigen();

    return !u.container.querySelector(
      ".fach-kachel-tagesziele"
    );

  });

  test("Rueckkehr zu heute zeigt Tagesziele", () => {

    u.eltern.zeitraum = "heute";

    u.anzeigen();

    return !!u.container.querySelector(
      ".fach-kachel-tagesziele"
    );

  });


  /* ---------------------------------------------------
     07 – DATENSICHERHEIT
     --------------------------------------------------- */

  console.log(
    "===== DATENSICHERHEIT ====="
  );

  test("Dashboard-Daten unveraendert", () => {

    const vorher = JSON.stringify(u.eltern);

    u.anzeigen();

    return JSON.stringify(u.eltern) === vorher;

  });

  test("Testcontainer nicht sichtbar", () =>

    !u.container.isConnected &&

    !mehrere.container.isConnected

  );

  test("Bestehende Tageszielanzeige erhalten", () =>

    typeof elternTageszieleFachAnzeigen
      === "function"

  );

  test("Zeitdashboard weiterhin verbunden", () =>

    zeitdashboardAnzeigen.toString().includes(
      "elternTageszieleFachAnzeigen("
    )

  );


  /* ---------------------------------------------------
     08 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + gesamt +

    " Schulfachkachel-Tests bestanden."

  );

  console.log(
    "Keine Serveranfragen durchgefuehrt."
  );

  console.log(
    "Keine Einstellungen gespeichert."
  );

  console.log(
    "Keine Tabellendaten veraendert."
  );

  console.log(
    "========================================"
  );

  return {bestanden, gesamt};

}



// ---------------------------------------------------------
// 13.2 – Fachdetails
// ---------------------------------------------------------

function fachAnzeigen() {

  const fach = aktuellesFach();

  if (!fach) return;

  $("fachBild").src = fach.bild;

  textSetzen(
    "fachName",
    fach.name
  );

  const zeit =
    Eltern.daten.zeiten.faecher.find(
      f => f.id === fach.id
    ) || {};

  textSetzen(
    "fachLernzeit",
    zeitText(zeit.sekunden)
  );

  textSetzen(
    "fachZeitTag",
    zeitText(zeit.tagestraining)
  );

  textSetzen(
    "fachZeitFrei",
    zeitText(zeit.freiesUeben)
  );

  const container =
    $("kategorieZeitBalken");

  container.replaceChildren();

  const kategorien = [
    ...(zeit.kategorien || [])
  ].sort(
    (a, b) => zahl(b.sekunden) -
              zahl(a.sekunden)
  );

  kategorien.forEach(kategorie => {

    const p = anteil(
      zahl(kategorie.sekunden),
      zahl(zeit.sekunden)
    );

    statistikBalken(
      container,
      nameText(kategorie.name),
      zeitText(kategorie.sekunden),
      p,
      fach.farbe || "var(--blau)",
      prozentText(p) + " der Fachlernzeit"
    );

  });

  if (!kategorien.length) {

    leertext(
      container,
      "Noch keine Nutzungsdaten."
    );

  }

  // Fachbezogene Module.
  // Weitere Fächer können hier ergänzt werden.

  switch (fach.id) {

    case "mathematik":

      matheStatistikAnzeigen();

      schwaechenAnzeigen();

      if (!Eltern.geaendert) {

        einstellungenAnzeigen();

      }

      break;

    default:

      break;

  }

}


/* =========================================================
   14 – LEISTUNGSSTATISTIK
   ========================================================= */

// 14.1 – Einheitliche Zielfarben
function elternZielfarbeSetzen(balken, erreicht) {
  if (!balken) return;
  balken.classList.toggle("gruen", erreicht === true);
  balken.classList.toggle("gold", erreicht !== true);
}

// 14.2 – Leistungsstatistik und heutiger Fortschritt
function matheStatistikAnzeigen() {

  const statistik =
    Eltern.daten.mathematik || {};

  const stand = (Eltern.tagesdaten || Eltern.daten).stand;

  textSetzen(
    "aufgabenGesamt",
    zahlText(statistik.aufgaben)
  );

  textSetzen(
    "aufgabenGeloest",
    zahlText(statistik.geloest)
  );

  textSetzen(
    "ersterVersuch",
    zahlText(statistik.ersterVersuch)
  );

  textSetzen(
    "erfolgsquote",
    statistik.aufgaben > 0
      ? prozentText(statistik.erfolgsquote)
      : "–"
  );

  const container = $("erfolgsBalken");

  container.replaceChildren();

  const kategorien = [
    ...(statistik.rechenarten || [])
  ].sort(
    (a, b) => zahl(b.aufgaben) -
              zahl(a.aufgaben)
  );

  kategorien.forEach(kategorie => {

    const anzahl = zahl(kategorie.aufgaben);

    const p = anzahl > 0
      ? prozent(kategorie.erfolgsquote)
      : 0;

    const farbe = p >= 80
      ? "var(--gruen)"
      : p >= 50
        ? "var(--gold)"
        : "var(--rot)";

    statistikBalken(
      container,
      nameText(kategorie.rechenart),
      anzahl > 0 ? prozentText(p) : "–",
      p,
      farbe,
      anzahl > 0
        ? zahlText(anzahl) + " Aufgaben · " +
          zahlText(kategorie.ersterVersuch) +
          " im ersten Versuch richtig · " +
          zahl(kategorie.durchschnittlicheZeit)
            .toLocaleString("de-DE", {
              maximumFractionDigits: 1
            }) + " Sek. pro Aufgabe"
        : "Noch keine Aufgaben bearbeitet"
    );

  });

  if (!kategorien.length) {

    leertext(
      container,
      "Noch keine Lernergebnisse vorhanden."
    );

  }

  textSetzen(
    "tagesFortschritt",
    zahlText(stand.tagesfortschritt) +
    " / " +
    zahlText(stand.tagesziel)
  );

   balkenSetzen(
    "tagesFortschrittBalken",
    anteil(
      stand.tagesfortschritt,
      stand.tagesziel
    )
  );

  const tageszielErreicht = zahl(stand.tagesziel) > 0 &&
    zahl(stand.tagesfortschritt) >= zahl(stand.tagesziel);

  elternZielfarbeSetzen($("tagesFortschrittBalken"), tageszielErreicht);
  textSetzen("tagesFortschrittHinweis", tageszielErreicht
    ? "✓ Tagesziel erreicht" : "");
  const tagesHinweis = $("tagesFortschrittHinweis");
  if (tagesHinweis) tagesHinweis.hidden = !tageszielErreicht;

  // Gesamte heutige Lernzeit
  const lernzeit =
    (Eltern.tagesdaten || Eltern.daten).tagesziele?.faecher?.mathematik?.lernzeit;

  const lernzeitBereich =
    $("lernzeitFortschrittBereich");

  const lernzeitLeiste =
    $("lernzeitFortschrittLeiste");

  const lernzeitBalken =
    $("lernzeitFortschrittBalken");

  if (lernzeitBereich && lernzeitLeiste && lernzeitBalken) {

    lernzeitBereich.hidden = !lernzeit;

    if (lernzeit) {

      const zeitformat = sekunden => {

        const gesamt = Math.max(
          0,
          Math.floor(sekunden)
        );

        return Math.floor(gesamt / 60) +
          ":" +
          String(gesamt % 60).padStart(2, "0");

      };

      const aktiv = lernzeit.zielMinuten > 0;

      const erreicht =
        aktiv && lernzeit.erreicht === true;

      const fortschritt = aktiv
        ? prozent(lernzeit.fortschrittProzent)
        : 0;

      textSetzen(
        "lernzeitFortschritt",
        zeitformat(lernzeit.sekunden) +
        (aktiv
          ? " / " + lernzeit.zielMinuten + " Min."
          : " Min.")
      );

      lernzeitLeiste.hidden = !aktiv;

      balkenSetzen(
        "lernzeitFortschrittBalken",
        fortschritt
      );

      lernzeitLeiste.setAttribute(
        "aria-valuenow",
        String(Math.floor(fortschritt))
      );

      elternZielfarbeSetzen(lernzeitBalken, erreicht);

      textSetzen(
        "lernzeitFortschrittHinweis",
        !aktiv
          ? "Kein Lernzeitziel festgelegt"
          : erreicht
            ? "✓ Tagesziel erreicht"
            : "Noch " +
              zeitformat(
                Math.ceil(lernzeit.restSekunden)
              ) +
              " Min."
      );

    }

  }

  textSetzen(
    "uebungsFortschritt",
    zahlText(stand.uebungsfortschritt) +
    " / " +
    zahlText(stand.uebungsziel)
  );

  balkenSetzen(
    "uebungsFortschrittBalken",
    anteil(
      stand.uebungsfortschritt,
      stand.uebungsziel
    )
  );

  elternZielfarbeSetzen($("uebungsFortschrittBalken"),
    zahl(stand.uebungsziel) > 0 &&
    zahl(stand.uebungsfortschritt) >= zahl(stand.uebungsziel));

}


/* =========================================================
   15 – SCHWÄCHENANALYSE
   ========================================================= */

function schwierigkeitsFarbe(wert) {

  if (wert >= 70) return "var(--rot)";

  if (wert >= 40) return "var(--gold)";

  return "var(--blau)";

}

function schwaechenAnzeigen() {

  const daten =
    Eltern.daten.schwaechen || {};

  const kategorien =
    $("schwacheKategorien");

  const aufgaben =
    $("problemAufgaben");

  kategorien.replaceChildren();
  aufgaben.replaceChildren();

  const listeKategorien = [
    ...(daten.rechenarten || [])
  ].sort(
    (a, b) => b.schwierigkeit -
              a.schwierigkeit
  );

  const listeAufgaben = [
    ...(daten.aufgaben || [])
  ].sort(
    (a, b) => b.schwierigkeit -
              a.schwierigkeit
  );

  listeKategorien.forEach(eintrag => {

    const wert =
      prozent(eintrag.schwierigkeit);

    statistikBalken(
      kategorien,
      nameText(eintrag.rechenart),
      Math.round(wert) + " / 100",
      wert,
      schwierigkeitsFarbe(wert),
      "Aktueller Schwierigkeitswert",
      true
    );

  });

  listeAufgaben.forEach(eintrag => {

    const wert =
      prozent(eintrag.schwierigkeit);

    statistikBalken(
      aufgaben,
      eintrag.aufgabe,
      Math.round(wert) + " / 100",
      wert,
      schwierigkeitsFarbe(wert),
      nameText(eintrag.rechenart),
      true
    );

  });

  if (!listeKategorien.length) {

    leertext(
      kategorien,
      "Aktuell keine Schwächen erkannt."
    );

  }

  if (!listeAufgaben.length) {

    leertext(
      aufgaben,
      "Aktuell keine Problemaufgaben erkannt."
    );

  }

}


/* =========================================================
   16 – FACHBEZOGENE EINSTELLUNGEN
   ========================================================= */

// ---------------------------------------------------------
// 16.1 – Einstellungen erzeugen
// ---------------------------------------------------------

function einstellungenAnzeigen() {

  if (!Eltern.daten) return;

  const config =
    Eltern.daten.einstellungen;

  const regeln =
    Eltern.daten.regeln;

  EINSTELLUNGSGRUPPEN.forEach(gruppe => {

    $("einstellungen" + gruppe)
      .replaceChildren();

  });

  EINSTELLUNGEN.forEach(def => {

    const container = $(
      "einstellungen" + def.gruppe
    );

    const eintrag = elementErstellen(
      "div",
      "einstellung"
    );

    const id = "config_" + def.key;

    const label = elementErstellen(
      "label",
      "einstellung-name",
      def.name
    );

    label.htmlFor = id;

    const input =
      document.createElement("input");

    input.id = id;
    input.dataset.config = def.key;

    const regel = regeln[def.key];

    if (def.typ === "schalter") {

      const zeile = elementErstellen(
        "div",
        "schalter-zeile"
      );

      const schalter = elementErstellen(
        "label",
        "schalter"
      );

      input.type = "checkbox";

      input.checked =
        config[def.key] === true;

      schalter.appendChild(input);

      schalter.appendChild(
        elementErstellen(
          "span",
          "schalter-regler"
        )
      );

      zeile.appendChild(label);
      zeile.appendChild(schalter);

      eintrag.appendChild(zeile);

    } else {

      if (!Array.isArray(regel)) {

        leertext(
          container,
          def.name + " nicht verfügbar."
        );

        return;

      }

      const kopf = elementErstellen(
        "div",
        "einstellung-kopf"
      );

      kopf.appendChild(label);

      input.min = regel[0];
      input.max = regel[1];
      input.step = 1;
      input.required = true;

      input.type =
        def.typ === "regler"
          ? "range"
          : "number";

      input.value = config[def.key];

      if (def.typ === "regler") {

        const einheit =
          def.einheit
            ? " " + def.einheit
            : "";

        const anzeige = elementErstellen(
          "span",
          "einstellung-wert",
          input.value + einheit
        );

        kopf.appendChild(anzeige);

        eintrag.appendChild(kopf);
        eintrag.appendChild(input);

        const grenzen = elementErstellen(
          "div",
          "einstellung-grenzen"
        );

        grenzen.appendChild(
          elementErstellen(
            "span",
            "",
            regel[0] + einheit
          )
        );

        grenzen.appendChild(
          elementErstellen(
            "span",
            "",
            regel[1] + einheit
          )
        );

        eintrag.appendChild(grenzen);

        input.addEventListener(
          "input",
          () => {

            anzeige.textContent =
              input.value + einheit;

          }
        );

      } else {

        input.inputMode = "numeric";

        kopf.appendChild(input);

        eintrag.appendChild(kopf);

      }

    }

    if (def.info) {

      eintrag.appendChild(
        elementErstellen(
          "p",
          "einstellung-beschreibung",
          def.info
        )
      );

    }

    input.addEventListener(
      "input",
      () => {

        einstellungenAenderungsstatusAktualisieren();

      }
    );

    container.appendChild(eintrag);

  });

    elternLernzeitzielAnzeigen();

  gewichtungAktualisieren();

}


// ---------------------------------------------------------
// 16.2 – Gewichtung prüfen
// ---------------------------------------------------------

// Aktuelle Eingaben mit den zuletzt gespeicherten Werten vergleichen.
function einstellungenAenderungsstatusAktualisieren() {
  if (!Eltern.daten) return;
  const config = Eltern.daten.einstellungen;
  Eltern.geaendert = EINSTELLUNGEN.some(def => {
    const input = $("config_" + def.key);
    if (!input) return false;
    if (def.typ === "schalter") {
      return input.checked !== (config[def.key] === true);
    }
    return input.value === "" || !Number.isFinite(Number(input.value)) ||
      Number(input.value) !== Number(config[def.key]);
  }) || Boolean(elternLernzeitzielRegler?.geaendert());

  gewichtungAktualisieren();
  meldung("speicherMeldung", Eltern.geaendert
    ? "Nicht gespeicherte Änderungen" : "", Eltern.geaendert ? "hinweis" : "");
}

function gewichtungAktualisieren() {

  const summe = GEWICHTUNGSKEYS.reduce(

    (gesamt, key) =>
      gesamt + zahl(
        $("config_" + key)?.value
      ),

    0

  );

  const element = $("gewichtungSumme");

  if (element) {

    element.textContent = summe + " %";

    element.className =
      summe === 100
        ? "gewichtung-ok"
        : "gewichtung-fehler";

  }

  if ($("speichernButton")) {

    $("speichernButton").disabled =

      !Eltern.geaendert ||
      summe !== 100 ||

      Eltern.beschaeftigt ||

      !Eltern.daten;

  }

  $("verwerfenButton").disabled = !Eltern.geaendert || Eltern.beschaeftigt;
  return summe;

}


// ---------------------------------------------------------
// 16.3 – Einstellungen lesen und validieren
// ---------------------------------------------------------

function einstellungenLesen() {

  const daten = {};

  const regeln = Eltern.daten.regeln;

  EINSTELLUNGEN.forEach(def => {

    const input = $(
      "config_" + def.key
    );

    if (!input) {

      throw new Error(
        "Einstellung nicht verfügbar: " +
        def.name
      );

    }

    if (def.typ === "schalter") {

      daten[def.key] = input.checked;

    } else {

      const wert = Number(input.value);

      const regel = regeln[def.key];

      if (
        !Array.isArray(regel) ||
        input.value === "" ||
        !Number.isInteger(wert) ||
        wert < regel[0] ||
        wert > regel[1]
      ) {

        throw new Error(
          "Ungültiger Wert: " + def.name
        );

      }

      daten[def.key] = wert;

    }

  });

  const aktiv = [

    daten.Addition,
    daten.Subtraktion,
    daten.Multiplikation,
    daten.Division,
    daten.Division_mit_Rest

  ].some(Boolean);

  if (!aktiv) {

    throw new Error(
      "Mindestens eine Rechenart muss aktiv bleiben."
    );

  }

  if (
    daten.Einmaleins_Min >
    daten.Einmaleins_Max
  ) {

    throw new Error(
      "Das Einmaleins-Minimum darf nicht größer als das Maximum sein."
    );

  }

  if (gewichtungAktualisieren() !== 100) {

    throw new Error(
      "Die Gewichtung muss insgesamt 100 % ergeben."
    );

  }

    return elternLernzeitzielLesen(daten);

}


// ---------------------------------------------------------
// 16.4 – Einstellungen speichern
// ---------------------------------------------------------

async function einstellungenSpeichern() {

  if (Eltern.beschaeftigt) return;

  if (!Eltern.daten) return;

  let daten;

  try {

    daten = einstellungenLesen();

  } catch (fehler) {

    meldung(
      "speicherMeldung",
      fehler.message,
      "fehler"
    );

    return;

  }

  beschaeftigtSetzen(true);

  $("verwerfenButton").disabled = true;

  textSetzen(
    "speichernButton",
    "Wird gespeichert ..."
  );

  const inputs = [
    ...document.querySelectorAll(
      "[data-config]"
    )
  ];

  inputs.forEach(input => {

    input.disabled = true;

  });

  meldung("speicherMeldung", "");

  let gespeichert = false;

  try {

    const antwort = await apiAnfrage(
      "eltern_einstellungen",
      "POST",
      daten
    );

    gespeichert = true;

    Eltern.daten.einstellungen = {

      ...Eltern.daten.einstellungen,

      ...(antwort.einstellungen || daten)

    };

    Eltern.geaendert = false;

    await dashboardAbrufen();

    allesAnzeigen();

    meldung(
      "speicherMeldung",
      "Einstellungen erfolgreich gespeichert. Der bisherige Tagesfortschritt bleibt erhalten. Änderungen werden beim nächsten Laden der Trainingsdaten übernommen.",
      "erfolg"
    );

  } catch (fehler) {

    if (!zugangsfehlerBehandeln(fehler)) {

      meldung(
        "speicherMeldung",
        gespeichert
          ? "Einstellungen gespeichert, aber Aktualisierung fehlgeschlagen. Bitte Dashboard neu laden."
          : "Speicherung nicht bestätigt: " +
            fehler.message,
        gespeichert ? "hinweis" : "fehler"
      );

    }

  } finally {

    inputs.forEach(input => {

      input.disabled = false;

    });

    $("verwerfenButton").disabled = false;

    textSetzen(
      "speichernButton",
      "Speichern"
    );

    beschaeftigtSetzen(false);

  }

  return gespeichert;

}


/* =========================================================
   17 – ALLGEMEINE VERWALTUNG
   ========================================================= */

// ---------------------------------------------------------
// 17.1 – Verwaltungsinformationen
// ---------------------------------------------------------

function verwaltungAnzeigen() {

  if (!Eltern.daten) return;

  textSetzen(
    "goldBestand",
    zahlText(
      Eltern.daten.stand.goldGesamt
    ) + " Gold"
  );

  textSetzen(
    "backendVersion",
    Eltern.daten.version
  );

  textSetzen(
    "letzteAktualisierung",
    new Date().toLocaleString("de-DE")
  );

  verwaltungsreglerAktualisieren();

}


// ---------------------------------------------------------
// 17.2 – Gemeinsamer Verwaltungsregler
// ---------------------------------------------------------

function verwaltungsreglerErstellen(
  vorgaenger,
  def
) {

  const karte = elementErstellen(
    "article",
    "karte"
  );

  karte.appendChild(
    elementErstellen(
      "h2",
      "",
      def.titel
    )
  );

  const zeile = elementErstellen(
    "div",
    "einstellung-kopf"
  );

  const name = elementErstellen(
    "label",
    "einstellung-name",
    def.name
  );

  const id = "verwaltung_" + def.key;

  name.htmlFor = id;

  const anzeige = elementErstellen(
    "span",
    "einstellung-wert",
    "–"
  );

  zeile.appendChild(name);
  zeile.appendChild(anzeige);

  karte.appendChild(zeile);

  const regler = document.createElement(
    "input"
  );

  regler.type = "range";
  regler.id = id;

  regler.min = String(def.min);
  regler.max = String(def.max);
  regler.step = "1";

  regler.value = String(def.standard);

  regler.style.width = "100%";
  regler.disabled = true;

  karte.appendChild(regler);

  const grenzen = elementErstellen(
    "div",
    "einstellung-grenzen"
  );

  grenzen.appendChild(
    elementErstellen(
      "span",
      "",
      def.format(def.min)
    )
  );

  grenzen.appendChild(
    elementErstellen(
      "span",
      "",
      def.format(def.max)
    )
  );

  karte.appendChild(grenzen);

  const hinweis = elementErstellen(
    "p",
    "einstellung-beschreibung",
    ""
  );

  karte.appendChild(hinweis);

  if (def.empfehlung) {

    karte.appendChild(
      elementErstellen(
        "p",
        "einstellung-beschreibung",
        def.empfehlung
      )
    );

  }

  if (def.info) {

    karte.appendChild(
      elementErstellen(
        "p",
        "einstellung-beschreibung",
        def.info
      )
    );

  }

  const speichern = elementErstellen(
    "button",
    "",
    "Einstellung speichern"
  );

  speichern.type = "button";
  speichern.disabled = true;

  karte.appendChild(speichern);

  const statusmeldung = elementErstellen(
    "p",
    "meldung",
    ""
  );

  statusmeldung.hidden = true;

  statusmeldung.setAttribute(
    "aria-live",
    "polite"
  );

  karte.appendChild(statusmeldung);

  let gespeicherterWert = null;
  let speichert = false;


  // -------------------------------------------------------
  // Lokale Statusmeldung
  // -------------------------------------------------------

  function statusMelden(text, typ = "") {

    statusmeldung.textContent = text;

    statusmeldung.className =
      "meldung" + (typ ? " " + typ : "");

    statusmeldung.hidden = !text;

  }


  // -------------------------------------------------------
  // Wert validieren
  // -------------------------------------------------------

  function wertGueltig(wert) {

    return (

      Number.isInteger(wert) &&

      wert >= def.min &&

      wert <= def.max

    );

  }


  // -------------------------------------------------------
  // Ungespeicherte Änderung erkennen
  // -------------------------------------------------------

  function geaendert() {

    return (

      gespeicherterWert !== null &&

      Number(regler.value) !==
        gespeicherterWert

    );

  }


  // -------------------------------------------------------
  // Anzeige und Bedienbarkeit aktualisieren
  // -------------------------------------------------------

  function anzeigeAktualisieren() {

    const wert = Number(regler.value);

    const verfuegbar =

      gespeicherterWert !== null &&

      Boolean(Eltern.schluessel) &&

      Boolean(Eltern.daten);

    anzeige.textContent =

      verfuegbar

        ? def.format(wert)

        : "–";

    hinweis.textContent =

      verfuegbar

        ? def.beschreibung(wert)

        : "Diese Einstellung ist noch nicht verfügbar.";

    regler.disabled =

      !verfuegbar ||

      speichert ||

      Eltern.beschaeftigt;

    speichern.disabled =

      regler.disabled ||

      !wertGueltig(wert) ||

      !geaendert();

  }


  // -------------------------------------------------------
  // Serverwert übernehmen
  // -------------------------------------------------------

  function aktualisieren(
    erzwingen = false
  ) {

    if (speichert) {

      anzeigeAktualisieren();

      return;

    }

    const wert =

      Eltern.daten?.einstellungen
        ?.[def.key];

    const regel =

      Eltern.daten?.regeln
        ?.[def.key];

    if (

      !Array.isArray(regel) ||

      regel[0] !== def.min ||

      regel[1] !== def.max ||

      !wertGueltig(wert)

    ) {

      gespeicherterWert = null;

      anzeigeAktualisieren();

      return;

    }

    if (

      erzwingen ||

      wert !== gespeicherterWert

    ) {

      gespeicherterWert = wert;

      regler.value = String(wert);

    }

    anzeigeAktualisieren();

  }


  // -------------------------------------------------------
  // Nicht gespeicherte Änderungen verwerfen
  // -------------------------------------------------------

  function verwerfen() {

    if (speichert) return;

    statusMelden("");

    aktualisieren(true);

  }


  // -------------------------------------------------------
  // Zustand bei Abmeldung zurücksetzen
  // -------------------------------------------------------

  function zuruecksetzen() {

    gespeicherterWert = null;

    regler.value =
      String(def.standard);

    statusMelden("");

    anzeigeAktualisieren();

  }


  // -------------------------------------------------------
  // Regler bedienen
  // -------------------------------------------------------

  regler.addEventListener(
    "input",
    () => {

      statusMelden(

        geaendert()

          ? "Nicht gespeicherte Änderung"

          : "",

        "hinweis"

      );

      anzeigeAktualisieren();

    }
  );


  // -------------------------------------------------------
  // Einzelne Einstellung speichern
  // -------------------------------------------------------

  async function speichernAusfuehren() {

      if (

        speichert ||

        Eltern.beschaeftigt ||

        !Eltern.schluessel ||

        !Eltern.daten ||

        !geaendert()

      ) return;

      const wert = Number(regler.value);

      if (!wertGueltig(wert)) return;

      speichert = true;

      beschaeftigtSetzen(true);

      anzeigeAktualisieren();

      statusMelden(
        "Einstellung wird gespeichert ...",
        "hinweis"
      );

      try {

        const antwort = await apiAnfrage(

          "eltern_einstellungen",

          "POST",

          {
            [def.key]: wert
          }

        );

        const bestaetigt =

          antwort.einstellungen
            ?.[def.key];

        if (bestaetigt !== wert) {

          throw new Error(

            "Der gespeicherte Wert konnte " +
            "nicht bestätigt werden."

          );

        }

        Eltern.daten.einstellungen = {

          ...Eltern.daten.einstellungen,

          ...antwort.einstellungen

        };

        gespeicherterWert = bestaetigt;

        regler.value = String(bestaetigt);

        statusMelden(

          def.erfolg(bestaetigt),

          "erfolg"

        );

      } catch (fehler) {

        if (!zugangsfehlerBehandeln(fehler)) {

          statusMelden(

            "Speicherung nicht bestätigt: " +
            fehler.message,

            "fehler"

          );

        }

      } finally {

        speichert = false;

        beschaeftigtSetzen(false);

        aktualisieren();

      }

  }
  speichern.addEventListener("click", speichernAusfuehren);


  // -------------------------------------------------------
  // Karte einfügen und registrieren
  // -------------------------------------------------------

  vorgaenger.insertAdjacentElement(
    "afterend",
    karte
  );

  Eltern.verwaltungsregler.set(

    def.key,

    {

      aktualisieren,
      geaendert,
      speichern: speichernAusfuehren,
      verwerfen,
      zuruecksetzen

    }

  );

  aktualisieren();

  return karte;

}


// ---------------------------------------------------------
// 17.3 – Alle Verwaltungsregler aktualisieren
// ---------------------------------------------------------

function verwaltungsreglerAktualisieren() {

  Eltern.verwaltungsregler.forEach(

    regler => regler.aktualisieren()

  );

}


// ---------------------------------------------------------
// 17.4 – Änderungen verwerfen
// ---------------------------------------------------------

function verwaltungsreglerVerwerfen() {

  Eltern.verwaltungsregler.forEach(

    regler => regler.verwerfen()

  );

}


// ---------------------------------------------------------
// 17.5 – Verwaltungsregler zurücksetzen
// ---------------------------------------------------------

function verwaltungsreglerZuruecksetzen() {

  Eltern.verwaltungsregler.forEach(

    regler => regler.zuruecksetzen()

  );

}


/* =========================================================
   18 – ZEITERFASSUNGSEINSTELLUNGEN
   ========================================================= */

function inaktivitaetsreglerEinrichten(
  designKarte
) {

  return verwaltungsreglerErstellen(

    designKarte,

    {

      key: "Inaktivitaetsgrenze",

      titel: "Zeiterfassung",

      name: "Inaktivitätsgrenze",

      min: 1,

      max: 15,

      standard: 5,

      format: wert =>
        wert + " Min.",

      beschreibung: wert =>

        "Nach " + wert +

        (wert === 1
          ? " Minute"
          : " Minuten") +

        " ohne Interaktion wird " +

        "die Inaktivitätszeit rückwirkend " +

        "aus der Statistik entfernt. " +

        "Ein laufendes Training wird " +

        "automatisch pausiert.",

      erfolg: wert =>

        "Gespeichert: " + wert +

        (wert === 1
          ? " Minute."
          : " Minuten.") +

        " Gilt für alle Lerngeräte " +

        "nach Aktualisierung der Einstellungen."

    }

  );

}


/* =========================================================
   19 – SPEICHERUNG UND PERFORMANCE
   ========================================================= */

function performancereglerEinrichten(
  zeitKarte
) {

  return verwaltungsreglerErstellen(

    zeitKarte,

    {

      key: "Max_Offene_Antworten",

      titel: "Speicherung und Performance",

      name: "Maximal offene Antworten",

      min: 1,

      max: 10,

      standard: 5,

      format: wert =>
        String(wert),

      beschreibung: wert =>

        "Bis zu " + wert +

        (wert === 1
          ? " Antwort darf "
          : " Antworten dürfen ") +

        "gleichzeitig auf die " +

        "Serverbestätigung warten. " +

        "Sobald die Warteschlange voll ist, " +

        "wartet die App bei der nächsten " +

        "Antwort auf freien Speicherplatz.",

      empfehlung:

        "Empfohlene Einstellung: 5 Antworten.",

      info:

        "Ein höherer Wert ermöglicht längeres " +

        "Weiterrechnen bei langsamer Verbindung. " +

        "Beim abrupten Schließen der App können " +

        "noch ungespeicherte Antworten verloren gehen.",

      erfolg: wert =>

        "Gespeichert: " + wert +

        (wert === 1
          ? " offene Antwort."
          : " offene Antworten.") +

        " Gilt ab dem nächsten Training."

    }

  );

}


/* =========================================================
   20 – BROWSEREREIGNISSE
   ========================================================= */

function ereignisseEinrichten() {

  $("loginForm").addEventListener(
    "submit",
    event => {

      event.preventDefault();

      anmelden(
        $("elternSchluessel").value,
        $("zugangMerken").checked
      );

    }
  );

  $("zurueckButton").addEventListener(
    "click",
    () => {

      if (Eltern.beschaeftigt) return;

      seiteAnzeigen("startseite");

    }
  );

  $("verwaltungButton").addEventListener(
    "click",
    () => {

      if (Eltern.beschaeftigt) return;

      seiteAnzeigen("verwaltungsseite");

    }
  );

  $("aktualisierenButton").addEventListener(
    "click",
    async () => {

      if (Eltern.beschaeftigt) return;

      if (!(await aenderungenVerwerfen())) return;

      dashboardLaden(true);

    }
  );

  $("abmeldenButton").addEventListener(
    "click",
    () => {

      if (Eltern.beschaeftigt) return;

      abmelden();

    }
  );

  document.querySelectorAll(
    "[data-zeitraum]"
  ).forEach(button => {

    button.addEventListener(
      "click",
      () => zeitraumWaehlen(
        button.dataset.zeitraum
      )
    );

  });

  document.querySelectorAll(
    "[data-fachansicht]"
  ).forEach(button => {

    button.addEventListener(
      "click",
      () => {

        if (Eltern.beschaeftigt) return;

        fachansichtAnzeigen(
          button.dataset.fachansicht
        );

      }
    );

  });

  $("einstellungenForm").addEventListener(
    "submit",
    event => {

      event.preventDefault();

      einstellungenSpeichern();

    }
  );

  $("verwerfenButton").addEventListener(
    "click",
    () => {

      if (Eltern.beschaeftigt) return;

      if (!window.confirm("Nicht gespeicherte Änderungen verwerfen?")) return;
      aenderungenZuruecksetzen();

      einstellungenAnzeigen();

      meldung(
        "speicherMeldung",
        "Änderungen verworfen.",
        "hinweis"
      );

    }
  );

  window.addEventListener(
    "beforeunload",
    event => {

      if (

        aenderungenVorhanden() ||

        Eltern.beschaeftigt

      ) {

        event.preventDefault();

        event.returnValue = "";

      }

    }
  );

}


/* =========================================================
   21 – INITIALISIERUNG
   ========================================================= */

function elternAppStarten() {

  const designKarte =
    designEinrichten();

  const zeitKarte =
    inaktivitaetsreglerEinrichten(
      designKarte
    );

  performancereglerEinrichten(
    zeitKarte
  );

    elternHistorieInitialisieren();

  ereignisseEinrichten();

  elternDatumswechselEinrichten();

  console.log(

    "Elternzentrale " +

    ELTERN_VERSION +

    " gestartet."

  );

  const schluessel =
    speicherLesen(STORAGE.zugang);

  if (schluessel) {

    $("zugangMerken").checked = true;

    anmelden(
      schluessel,
      true
    );

  }

}

elternAppStarten();


/* =========================================================
   ENDE – ELTERNZENTRALE VERSION 1.5.1
   ========================================================= */



/* =========================================================
   22 – HISTORISCHE BACKEND-KOMMUNIKATION
   ========================================================= */

function elternDashboardDatenPruefen(daten) {

  if (
    !daten ||
    !ELTERN_SERVER_VERSIONEN.includes(
      daten.version
    )
  ) {

    throw new Error(
      "Das Eltern-Backend ist nicht kompatibel."
    );

  }

  if (
    !daten.zeiten ||
    !daten.stand ||
    !daten.einstellungen ||
    !daten.regeln ||
    !Array.isArray(daten.faecher)
  ) {

    throw new Error(
      "Unvollständige Serverdaten."
    );

  }

  return true;

}


async function elternDashboardDatenAbrufen(

  anfrage,

  zeitraum,

  datum,

  historie

) {

  if (
    !["heute", "tag", "woche", "monat",
      "jahr", "gesamt"].includes(zeitraum)
  ) {

    throw new Error(
      "Ungültiger Zeitraum."
    );

  }


  /* -----------------------------------------------------
     22.1 – Historienmodul nicht verfügbar
     ----------------------------------------------------- */

  if (!historie) {

    const daten = await anfrage(
      "eltern_dashboard"
    );

    elternDashboardDatenPruefen(daten);

    return {

      daten,

      historisch: false

    };

  }


  /* -----------------------------------------------------
     22.2 – Bezugsdatum prüfen
     ----------------------------------------------------- */

  const heute = historie.heute();

  if (
    !historie.datumGueltig(datum) ||
    datum > heute
  ) {

    throw new Error(
      "Ungültiges historisches Bezugsdatum."
    );

  }


  /* -----------------------------------------------------
     22.3 – Historisches Backend anfragen
     ----------------------------------------------------- */

  let daten;

  try {

    daten = await anfrage(

      "eltern_historie",

      "GET",

      {datum}

    );

  } catch (fehler) {


    /* ---------------------------------------------------
       22.4 – Kontrollierter Kompatibilitätsmodus
       --------------------------------------------------- */

    if (!fehler.zugangVerweigert) {

      throw fehler;

    }

    if (
      datum !== heute &&
      zeitraum !== "gesamt"
    ) {

      throw new Error(

        "Historische Daten konnten nicht geladen " +
        "werden. Bitte die Verbindung oder den " +
        "Eltern-Zugang prüfen."

      );

    }

    daten = await anfrage(
      "eltern_dashboard"
    );

    elternDashboardDatenPruefen(daten);

    return {

      daten,

      historisch: false

    };

  }


  /* -----------------------------------------------------
     22.5 – Historische Antwort validieren
     ----------------------------------------------------- */

  elternDashboardDatenPruefen(daten);

  historie.pruefen(daten);

  const erwartet = zeitraum === "heute"

    ? "tag"

    : zeitraum;

  if (
    daten.kalender.zeitraum !== erwartet
  ) {

    throw new Error(
      "Der Server lieferte einen falschen Zeitraum."
    );

  }

  if (
    erwartet !== "gesamt" &&
    daten.kalender.bezugsdatum !== datum
  ) {

    throw new Error(
      "Der Server lieferte ein falsches Bezugsdatum."
    );

  }

  return {

    daten,

    historisch: true

  };

}


/* =========================================================
   23 – BACKEND-KOMPATIBILITÄTSTESTS

   Ausschließlich simulierte Serverantworten.
   Keine echten Serveranfragen.
   Keine Änderungen an Lerndaten.
   ========================================================= */

async function elternBackendKompatibilitaetTesten() {

  let bestanden = 0;

  let gesamt = 0;

  const heute = "2026-12-05";

  const gestern = "2026-12-04";


  /* -----------------------------------------------------
     23.1 – Testhilfen
     ----------------------------------------------------- */

  async function test(name, fn) {

    gesamt++;

    try {

      if (!await fn()) {

        throw new Error(
          "Prüfung fehlgeschlagen."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name +
        " – " + fehler.message

      );

    }

  }

  async function abgelehnt(fn) {

    try {

      await fn();

      return false;

    } catch {

      return true;

    }

  }

  function zugangsfehler() {

    const fehler = new Error(
      "Zugang verweigert."
    );

    fehler.zugangVerweigert = true;

    return fehler;

  }

  function alteDaten(version = "1.5") {

    return {

      status: "OK",

      version,

      zeiten: {},

      stand: {},

      einstellungen: {},

      regeln: {},

      faecher: []

    };

  }

  function neueDaten(

    zeitraum = "tag",

    datum = heute

  ) {

    return {

      ...alteDaten("1.5.2"),

      kalender: {

        zeitraum,

        bezugsdatum: datum

      },

      diagramm: {}

    };

  }

  function historieErstellen() {

    return {

      heute: () => heute,

      datumGueltig: datum =>

        ElternHistorie.datumGueltig(datum),

      pruefen(daten) {

        if (
          daten.version !== "1.5.2" ||
          !daten.kalender ||
          !daten.diagramm
        ) {

          throw new Error(
            "Historische Daten ungültig."
          );

        }

        return true;

      }

    };

  }

  function simulation(antworten) {

    const aufrufe = [];

    async function anfrage(

      aktion,

      methode = "GET",

      daten = null

    ) {

      aufrufe.push({

        aktion,

        methode,

        daten

      });

      if (!antworten.length) {

        throw new Error(
          "Unerwartete Serveranfrage."
        );

      }

      const antwort = antworten.shift();

      if (antwort instanceof Error) {

        throw antwort;

      }

      return antwort;

    }

    return {

      anfrage,

      aufrufe

    };

  }


  /* -----------------------------------------------------
     23.2 – Versionen und Grunddaten
     ----------------------------------------------------- */

  console.log("===== VERSIONEN =====");

  for (const version of [
    "1.5", "1.5.1", "1.5.2"
  ]) {

    await test(

      "Version " + version + " akzeptiert",

      () => elternDashboardDatenPruefen(
        alteDaten(version)
      )

    );

  }

  await test(

    "Unbekannte Version abgelehnt",

    () => abgelehnt(

      () => elternDashboardDatenPruefen(
        alteDaten("9.0")
      )

    )

  );

  for (const feld of [

    "zeiten",

    "stand",

    "einstellungen",

    "regeln",

    "faecher"

  ]) {

    await test(

      "Fehlendes Feld abgelehnt: " + feld,

      () => {

        const daten = alteDaten();

        delete daten[feld];

        return abgelehnt(

          () => elternDashboardDatenPruefen(daten)

        );

      }

    );

  }


  /* -----------------------------------------------------
     23.3 – Neues Backend
     ----------------------------------------------------- */

  console.log("===== NEUES BACKEND =====");

  await test(

    "Historische Anfrage erfolgreich",

    async () => {

      const s = simulation([neueDaten()]);

      const r = await elternDashboardDatenAbrufen(

        s.anfrage,

        "heute",

        heute,

        historieErstellen()

      );

      return r.historisch &&

        r.daten.version === "1.5.2" &&

        s.aufrufe.length === 1;

    }

  );

  await test(

    "Bezugsdatum korrekt übertragen",

    async () => {

      const s = simulation([
        neueDaten("tag", gestern)
      ]);

      await elternDashboardDatenAbrufen(

        s.anfrage,

        "heute",

        gestern,

        historieErstellen()

      );

      return (

        s.aufrufe[0].aktion === "eltern_historie" &&

        s.aufrufe[0].methode === "GET" &&

        s.aufrufe[0].daten.datum === gestern

      );

    }

  );

  for (const zeitraum of [

    "tag",

    "woche",

    "monat",

    "jahr",

    "gesamt"

  ]) {

    await test(

      "Zeitraum unterstützt: " + zeitraum,

      async () => {

        const s = simulation([
          neueDaten(zeitraum)
        ]);

        const r = await elternDashboardDatenAbrufen(

          s.anfrage,

          zeitraum,

          heute,

          historieErstellen()

        );

        return r.historisch;

      }

    );

  }


  /* -----------------------------------------------------
     23.4 – Altes Backend
     ----------------------------------------------------- */

  console.log("===== KOMPATIBILITÄT =====");

  for (const zeitraum of [

    "heute",

    "woche",

    "monat",

    "jahr",

    "gesamt"

  ]) {

    await test(

      "Altes Backend: " + zeitraum,

      async () => {

        const s = simulation([

          zugangsfehler(),

          alteDaten()

        ]);

        const r = await elternDashboardDatenAbrufen(

          s.anfrage,

          zeitraum,

          heute,

          historieErstellen()

        );

        return (

          !r.historisch &&

          s.aufrufe.length === 2 &&

          s.aufrufe[0].aktion === "eltern_historie" &&

          s.aufrufe[1].aktion === "eltern_dashboard"

        );

      }

    );

  }

  await test(

    "Fehlendes Historienmodul",

    async () => {

      const s = simulation([alteDaten()]);

      const r = await elternDashboardDatenAbrufen(

        s.anfrage,

        "heute",

        null,

        null

      );

      return !r.historisch &&

        s.aufrufe.length === 1 &&

        s.aufrufe[0].aktion === "eltern_dashboard";

    }

  );


  /* -----------------------------------------------------
     23.5 – Fehler und Sicherheitsprüfungen
     ----------------------------------------------------- */

  console.log("===== FEHLERBEHANDLUNG =====");

  await test(

    "Netzwerkfehler ohne Rückfall",

    async () => {

      const s = simulation([
        new Error("Netzwerkfehler")
      ]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          heute,

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 1;

    }

  );

  await test(

    "Historischer Tag ohne falsche Ersatzdaten",

    async () => {

      const s = simulation([zugangsfehler()]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          gestern,

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 1;

    }

  );

  await test(

    "Ungültiger Zugang bleibt erkennbar",

    async () => {

      const s = simulation([

        zugangsfehler(),

        zugangsfehler()

      ]);

      try {

        await elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          heute,

          historieErstellen()

        );

        return false;

      } catch (fehler) {

        return fehler.zugangVerweigert === true &&

          s.aufrufe.length === 2;

      }

    }

  );

  await test(

    "Falscher Zeitraum abgelehnt",

    () => {

      const s = simulation([
        neueDaten("monat")
      ]);

      return abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "woche",

          heute,

          historieErstellen()

        )

      );

    }

  );

  await test(

    "Falsches Bezugsdatum abgelehnt",

    () => {

      const s = simulation([
        neueDaten("tag", gestern)
      ]);

      return abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          heute,

          historieErstellen()

        )

      );

    }

  );

  await test(

    "Ungültige historische Antwort ohne Rückfall",

    async () => {

      const s = simulation([alteDaten()]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          heute,

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 1;

    }

  );

  await test(

    "Zukünftiges Datum ohne Serveranfrage",

    async () => {

      const s = simulation([]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          "2026-12-06",

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 0;

    }

  );

  await test(

    "Ungültiges Datum ohne Serveranfrage",

    async () => {

      const s = simulation([]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          "2026-02-30",

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 0;

    }

  );

  await test(

    "Ungültiger Zeitraum ohne Serveranfrage",

    async () => {

      const s = simulation([]);

      const fehler = await abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "unbekannt",

          heute,

          historieErstellen()

        )

      );

      return fehler && s.aufrufe.length === 0;

    }

  );

  await test(

    "Fehlerhafte Ersatzantwort abgelehnt",

    () => {

      const s = simulation([

        zugangsfehler(),

        alteDaten("9.0")

      ]);

      return abgelehnt(

        () => elternDashboardDatenAbrufen(

          s.anfrage,

          "heute",

          heute,

          historieErstellen()

        )

      );

    }

  );


  /* -----------------------------------------------------
     23.6 – Ergebnis
     ----------------------------------------------------- */

  console.log("============================");

  console.log(

    bestanden + "/" + gesamt +

    " Backend-Kompatibilitätstests bestanden."

  );

  console.log(

    "Keine echten Serveranfragen."

  );

  console.log(

    "Keine Änderungen an Lerndaten."

  );

  return {bestanden, gesamt};

}




/* =====================================================
   24 – HISTORIENMODUL INTEGRATION
   ===================================================== */

function elternHistorieInitialisieren(

  historie = typeof ElternHistorie !== "undefined"
    ? ElternHistorie
    : null

) {

  if (

    !historie ||

    typeof historie.einrichten !== "function"

  ) {

    return false;

  }

  historie.einrichten();

  return true;

}


function elternHistorieAnzeigeAktualisieren(

  historie = typeof ElternHistorie !== "undefined"
    ? ElternHistorie
    : null,

  eltern = Eltern

) {

  if (

    !historie ||

    typeof historie.anzeigen !== "function" ||

    typeof historie.zuruecksetzen !== "function"

  ) {

    return false;

  }

  if (

    !eltern.schluessel ||

    !eltern.daten ||

    !eltern.daten.diagramm ||

    !eltern.daten.kalender

  ) {

    historie.zuruecksetzen();

    return false;

  }

  historie.anzeigen();

  return true;

}


/* =====================================================
   25 – HISTORIENINTEGRATION TESTEN
   ===================================================== */

function elternHistorieIntegrationTesten() {

  let bestanden = 0;

  let gesamt = 0;

  function pruefen(name, test) {

    gesamt++;

    try {

      if (test() !== true) {

        throw new Error(
          "Prüfung fehlgeschlagen"
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name +
        " – " + fehler.message

      );

    }

  }

  function umgebung() {

    const aufrufe = {

      einrichten: 0,

      anzeigen: 0,

      zuruecksetzen: 0

    };

    const historie = {

      einrichten() {

        aufrufe.einrichten++;

      },

      anzeigen() {

        aufrufe.anzeigen++;

      },

      zuruecksetzen() {

        aufrufe.zuruecksetzen++;

      }

    };

    const eltern = {

      schluessel: "TEST",

      beschaeftigt: false,

      daten: {

        version: "1.5.2",

        diagramm: {},

        kalender: {}

      }

    };

    return {

      aufrufe,

      historie,

      eltern

    };

  }


  console.log("===== INITIALISIERUNG =====");


  pruefen("Historienmodul initialisiert", () => {

    const u = umgebung();

    return (

      elternHistorieInitialisieren(
        u.historie
      ) === true &&

      u.aufrufe.einrichten === 1

    );

  });


  pruefen("Fehlendes Modul toleriert", () => {

    return elternHistorieInitialisieren(
      null
    ) === false;

  });


  pruefen("Fehlende Initialisierung toleriert", () => {

    return elternHistorieInitialisieren(
      {}
    ) === false;

  });


  console.log("===== HISTORISCHE ANZEIGE =====");


  pruefen("Historische Daten angezeigt", () => {

    const u = umgebung();

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === true &&

      u.aufrufe.anzeigen === 1 &&

      u.aufrufe.zuruecksetzen === 0

    );

  });


  pruefen("Aktualisierung während Laden", () => {

    const u = umgebung();

    u.eltern.beschaeftigt = true;

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === true &&

      u.aufrufe.anzeigen === 1

    );

  });


  pruefen("Aktualisierung nach Laden", () => {

    const u = umgebung();

    u.eltern.beschaeftigt = true;

    elternHistorieAnzeigeAktualisieren(

      u.historie,

      u.eltern

    );

    u.eltern.beschaeftigt = false;

    elternHistorieAnzeigeAktualisieren(

      u.historie,

      u.eltern

    );

    return u.aufrufe.anzeigen === 2;

  });


  console.log("===== KOMPATIBILITÄT =====");


  pruefen("Altes Backend blendet Historie aus", () => {

    const u = umgebung();

    u.eltern.daten = {

      version: "1.5"

    };

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === false &&

      u.aufrufe.zuruecksetzen === 1 &&

      u.aufrufe.anzeigen === 0

    );

  });


  pruefen("Fehlendes Diagramm", () => {

    const u = umgebung();

    delete u.eltern.daten.diagramm;

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === false &&

      u.aufrufe.zuruecksetzen === 1

    );

  });


  pruefen("Fehlender Kalender", () => {

    const u = umgebung();

    delete u.eltern.daten.kalender;

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === false &&

      u.aufrufe.zuruecksetzen === 1

    );

  });


  pruefen("Keine geladenen Daten", () => {

    const u = umgebung();

    u.eltern.daten = null;

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === false &&

      u.aufrufe.zuruecksetzen === 1

    );

  });


  pruefen("Kein Zugangsschlüssel", () => {

    const u = umgebung();

    u.eltern.schluessel = "";

    return (

      elternHistorieAnzeigeAktualisieren(

        u.historie,

        u.eltern

      ) === false &&

      u.aufrufe.zuruecksetzen === 1 &&

      u.aufrufe.anzeigen === 0

    );

  });


  pruefen("Fehlendes Historienmodul", () => {

    const u = umgebung();

    return elternHistorieAnzeigeAktualisieren(

      null,

      u.eltern

    ) === false;

  });


  pruefen("Unvollständiges Historienmodul", () => {

    const u = umgebung();

    return elternHistorieAnzeigeAktualisieren(

      {},

      u.eltern

    ) === false;

  });


  pruefen("Dashboard-Daten unverändert", () => {

    const u = umgebung();

    const vorher = JSON.stringify(u.eltern);

    elternHistorieAnzeigeAktualisieren(

      u.historie,

      u.eltern

    );

    return JSON.stringify(u.eltern) === vorher;

  });


  console.log("============================");

  console.log(

    bestanden + "/" + gesamt +

    " Historienintegrationstests bestanden."

  );

  return {

    bestanden,

    gesamt

  };

}




/* =====================================================
   26 – TAGESZIELE IM ZEITDASHBOARD
   VERSION 1.5.2
   ===================================================== */

function elternTageszieleFachAnzeigen(

  container,

  fachId,

  eltern = Eltern,

  modul = typeof ElternTagesziele !== "undefined"
    ? ElternTagesziele
    : null

) {

  if (

    !container ||

    typeof fachId !== "string" ||

    !fachId ||

    !eltern ||

    !eltern.daten ||

    !modul ||

    typeof modul.anzeigen !== "function" ||

    typeof modul.heute !== "function"

  ) {

    return false;

  }

  try {

    modul.anzeigen(

      container,

      fachId,

      eltern.daten,

      eltern.zeitraum,

      modul.heute()

    );

    return true;

  } catch (fehler) {

    console.warn(

      "[Tagesziele] Anzeige fehlgeschlagen:",

      fehler.message

    );

    return false;

  }

}


/* =====================================================
   27 – TAGESZIEL-INTEGRATIONSTESTS
   ===================================================== */

function elternTageszieleIntegrationTesten() {

  let bestanden = 0;

  let gesamt = 0;

  function pruefen(name, test) {

    gesamt++;

    try {

      if (test() !== true) {

        throw new Error(
          "Prüfung fehlgeschlagen."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name +
        " – " + fehler.message

      );

    }

  }

  const heute = "2026-12-06";

  const container =
    document.createElement("div");

  const daten = {

    version: "1.5.2",

    tagesziele: {}

  };

  const eltern = {

    daten,

    zeitraum: "heute"

  };

  const aufrufe = [];

  const modul = {

    heute() {

      return heute;

    },

    anzeigen(...argumente) {

      aufrufe.push(argumente);

    }

  };

  function ausfuehren(

    ziel = container,

    fach = "mathematik",

    zustand = eltern,

    testModul = modul

  ) {

    return elternTageszieleFachAnzeigen(

      ziel,

      fach,

      zustand,

      testModul

    );

  }


  /* =====================================================
     01 – KORREKTE DATENÜBERGABE
     ===================================================== */

  console.log("===== DATENÜBERGABE =====");

  pruefen("Tageszielmodul aufgerufen", () =>

    ausfuehren() === true

  );

  pruefen("Genau ein Modulaufruf", () =>

    aufrufe.length === 1

  );

  pruefen("Richtiger Fachcontainer", () =>

    aufrufe[0][0] === container

  );

  pruefen("Richtige Fach-ID", () =>

    aufrufe[0][1] === "mathematik"

  );

  pruefen("Originale Dashboard-Daten", () =>

    aufrufe[0][2] === daten

  );

  pruefen("Richtiger Zeitraum", () =>

    aufrufe[0][3] === "heute"

  );

  pruefen("Aktuelles Datum übergeben", () =>

    aufrufe[0][4] === heute

  );


  /* =====================================================
     02 – WEITERE FÄCHER UND ZEITRÄUME
     ===================================================== */

  console.log("===== FÄCHER UND ZEITRÄUME =====");

  pruefen("Deutsch unterstützt", () =>

    ausfuehren(container, "deutsch") &&

    aufrufe.at(-1)[1] === "deutsch"

  );

  pruefen("HSU unterstützt", () =>

    ausfuehren(container, "hsu") &&

    aufrufe.at(-1)[1] === "hsu"

  );

  for (const zeitraum of [

    "tag",

    "woche",

    "monat",

    "jahr",

    "gesamt"

  ]) {

    pruefen("Zeitraum " + zeitraum, () =>

      ausfuehren(

        container,

        "mathematik",

        {...eltern, zeitraum}

      ) &&

      aufrufe.at(-1)[3] === zeitraum

    );

  }


  /* =====================================================
     03 – FEHLERTOLERANZ
     ===================================================== */

  console.log("===== FEHLERTOLERANZ =====");

  pruefen("Fehlender Container", () =>

    ausfuehren(null) === false

  );

  pruefen("Leere Fach-ID", () =>

    ausfuehren(container, "") === false

  );

  pruefen("Ungültige Fach-ID", () =>

    ausfuehren(container, 123) === false

  );

  pruefen("Fehlender Elternzustand", () =>

    ausfuehren(

      container,

      "mathematik",

      null

    ) === false

  );

  pruefen("Fehlende Dashboard-Daten", () =>

    ausfuehren(

      container,

      "mathematik",

      {daten: null}

    ) === false

  );

  pruefen("Fehlendes Tageszielmodul", () =>

    ausfuehren(

      container,

      "mathematik",

      eltern,

      null

    ) === false

  );

  pruefen("Unvollständiges Modul", () =>

    ausfuehren(

      container,

      "mathematik",

      eltern,

      {}

    ) === false

  );

  pruefen("Fehlerhaftes Modul abgefangen", () =>

    ausfuehren(

      container,

      "mathematik",

      eltern,

      {

        heute: () => heute,

        anzeigen() {

          throw new Error(
            "Absichtlicher Testfehler"
          );

        }

      }

    ) === false

  );


  /* =====================================================
     04 – DATENSICHERHEIT
     ===================================================== */

  console.log("===== DATENSICHERHEIT =====");

  const vorher = JSON.stringify(eltern);

  ausfuehren();

  pruefen("Dashboard-Daten unverändert", () =>

    JSON.stringify(eltern) === vorher

  );

  pruefen("Kein sichtbarer Testcontainer", () =>

    !container.isConnected

  );


  /* =====================================================
     05 – ERGEBNIS
     ===================================================== */

  console.log("============================");

  console.log(

    bestanden + "/" + gesamt +

    " Tagesziel-Integrationstests bestanden."

  );

  return {bestanden, gesamt};

}

/* =====================================================
   LERNZEITZIEL – INTEGRATION ELTERNZENTRALE
   VERSION 1.5.2
   ===================================================== */


/* -----------------------------------------------------
   01 – AKTUELLER REGLER
   ----------------------------------------------------- */




/* -----------------------------------------------------
   02 – ÄNDERUNG MELDEN
   ----------------------------------------------------- */

function elternLernzeitzielAenderung() {

  if (Eltern.beschaeftigt) return;

  einstellungenAenderungsstatusAktualisieren();

}


/* -----------------------------------------------------
   03 – KARTE UND REGLER ANZEIGEN
   ----------------------------------------------------- */

function elternLernzeitzielAnzeigen() {

  const karte = $("lernzeitzielKarte");

  const container = $("einstellungenLernzeit");

  elternLernzeitzielRegler = null;

  if (karte) {

    karte.hidden = true;

  }

  if (container) {

    container.replaceChildren();

  }

  if (

    !karte ||

    !container ||

    !Eltern.daten ||

    typeof ElternLernzeitziel !== "object"

  ) {

    return false;

  }

  const fach = Eltern.fach;

  const config = Eltern.daten.einstellungen;

  const regeln = Eltern.daten.regeln;

  elternLernzeitzielRegler =

    ElternLernzeitziel.anzeigen(

      karte,

      container,

      fach,

      config,

      regeln,

      elternLernzeitzielAenderung

    );

  elternLernzeitzielSperrungAktualisieren();

  return elternLernzeitzielRegler !== null;

}


/* -----------------------------------------------------
   04 – EINSTELLUNGSWERT ERGÄNZEN
   ----------------------------------------------------- */

function elternLernzeitzielDatenErgaenzen(

  daten,

  fach,

  config,

  regeln,

  regler,

  modul = ElternLernzeitziel

) {

  if (

    !daten ||

    typeof daten !== "object" ||

    Array.isArray(daten)

  ) {

    throw new Error(

      "Ungültige Einstellungsdaten."

    );

  }

  if (!modul.unterstuetzt(

    fach,

    config,

    regeln

  )) {

    if (regler?.geaendert()) {

      throw new Error(

        "Das Lernzeitziel wird vom Server " +

        "nicht mehr unterstützt. " +

        "Bitte Dashboard neu laden."

      );

    }

    return daten;

  }

  const key = modul.schluessel(fach);

  if (

    !regler ||

    regler.fach !== fach ||

    regler.key !== key ||

    typeof regler.wertLesen !== "function"

  ) {

    throw new Error(

      "Lernzeitziel nicht verfügbar. " +

      "Bitte Dashboard neu laden."

    );

  }

  const wert = regler.wertLesen();

  if (!modul.wertGueltig(wert)) {

    throw new Error(

      "Ungültiges Lernzeitziel."

    );

  }

  daten[key] = wert;

  return daten;

}


/* -----------------------------------------------------
   05 – PRODUKTIVE EINSTELLUNGEN ERGÄNZEN
   ----------------------------------------------------- */

function elternLernzeitzielLesen(daten) {

  if (

    !Eltern.daten ||

    typeof ElternLernzeitziel !== "object"

  ) {

    throw new Error(

      "Lernzeitziel-Modul oder " +

      "Serverdaten nicht verfügbar."

    );

  }

  return elternLernzeitzielDatenErgaenzen(

    daten,

    Eltern.fach,

    Eltern.daten.einstellungen,

    Eltern.daten.regeln,

    elternLernzeitzielRegler

  );

}


/* -----------------------------------------------------
   06 – SPERRUNG AKTUALISIEREN
   ----------------------------------------------------- */

function elternLernzeitzielSperrungAktualisieren() {

  if (!elternLernzeitzielRegler) {

    return;

  }

  elternLernzeitzielRegler.sperren(

    Eltern.beschaeftigt

  );

}


/* -----------------------------------------------------
   07 – REGLER ZURÜCKSETZEN
   ----------------------------------------------------- */

function elternLernzeitzielZuruecksetzen() {

  elternLernzeitzielRegler = null;

  const karte = $("lernzeitzielKarte");

  const container = $("einstellungenLernzeit");

  if (karte) {

    karte.hidden = true;

  }

  if (container) {

    container.replaceChildren();

  }

}


/* =====================================================
   AUTOMATISCHE INTEGRATIONSTESTS
   VERSION 1.5.2
   ===================================================== */

function elternLernzeitzielIntegrationTesten() {

  let bestanden = 0;

  let gesamt = 0;

  function test(name, funktion) {

    gesamt++;

    try {

      if (!funktion()) {

        throw new Error(

          "Erwartung nicht erfüllt."

        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name,

        fehler.message

      );

    }

  }

  function wirft(funktion) {

    try {

      funktion();

      return false;

    } catch (fehler) {

      return true;

    }

  }


  /* ---------------------------------------------------
     T01 – TESTDATEN
     --------------------------------------------------- */

  const modul = ElternLernzeitziel;

  const fach = "mathematik";

  const key = "Lernzeitziel_Mathematik";

  const config = {

    Tagesziel: 8,

    Schwaechenanteil: 40,

    [key]: 0

  };

  const alteRegeln = {

    Tagesziel: [1, 100],

    Schwaechenanteil: [0, 100]

  };

  const neueRegeln = {

    ...alteRegeln,

    [key]: [0, 60]

  };

  function basisdaten() {

    return {

      Tagesziel: 8,

      Schwaechenanteil: 40,

      Addition: true,

      Subtraktion: true

    };

  }

  function reglerErstellen(

    wert,

    reglerFach = fach,

    reglerKey = key,

    geaendert = false

  ) {

    return {

      fach: reglerFach,

      key: reglerKey,

      wertLesen() {

        return wert;

      },

      geaendert() {

        return geaendert;

      }

    };

  }

  function ergaenzen(

    daten,

    regeln,

    regler,

    testConfig = config,

    testFach = fach

  ) {

    return elternLernzeitzielDatenErgaenzen(

      daten,

      testFach,

      testConfig,

      regeln,

      regler,

      modul

    );

  }


  /* ---------------------------------------------------
     T02 – ALTES BACKEND
     --------------------------------------------------- */

  console.log(

    "===== ALTES BACKEND ====="

  );

  test("Altes Backend bleibt kompatibel", () => {

    const daten = basisdaten();

    return ergaenzen(

      daten, alteRegeln, null

    ) === daten;

  });

  test("Lernzeitziel wird nicht mitgesendet", () => {

    const daten = ergaenzen(

      basisdaten(), alteRegeln, null

    );

    return !Object.prototype.hasOwnProperty.call(

      daten, key

    );

  });

  test("Bestehende Einstellungen unverändert", () => {

    const daten = basisdaten();

    const vorher = JSON.stringify(daten);

    ergaenzen(daten, alteRegeln, null);

    return JSON.stringify(daten) === vorher;

  });

  test("Fehlende Serverregel ist zulässig", () =>

    !modul.unterstuetzt(

      fach, config, alteRegeln

    )

  );

  test("Alter unveränderter Regler wird ignoriert", () => {

    const daten = ergaenzen(

      basisdaten(),

      alteRegeln,

      reglerErstellen(0)

    );

    return !(key in daten);

  });

  test("Geänderter veralteter Regler blockiert Speicherung", () =>

    wirft(() => ergaenzen(

      basisdaten(),

      alteRegeln,

      reglerErstellen(30, fach, key, true)

    ))

  );


  /* ---------------------------------------------------
     T03 – NEUES BACKEND
     --------------------------------------------------- */

  console.log(

    "===== NEUES BACKEND ====="

  );

  for (const wert of [

    0, 1, 10, 25, 30, 59, 60

  ]) {

    test("Lernzeitziel " + wert + " übernehmen", () => {

      const daten = ergaenzen(

        basisdaten(),

        neueRegeln,

        reglerErstellen(wert)

      );

      return daten[key] === wert;

    });

  }

  test("Lernzeitziel ist numerisch", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(30)

    );

    return typeof daten[key] === "number";

  });

  test("Null Minuten werden mitgesendet", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(0)

    );

    return key in daten && daten[key] === 0;

  });

  test("Tagesziel bleibt unverändert", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(30)

    );

    return daten.Tagesziel === 8;

  });

  test("Schwächenanteil bleibt unverändert", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(30)

    );

    return daten.Schwaechenanteil === 40;

  });

  test("Rechenarten bleiben unverändert", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(30)

    );

    return (

      daten.Addition === true &&

      daten.Subtraktion === true

    );

  });

  test("Serverkonfiguration unverändert", () =>

    config[key] === 0

  );


  /* ---------------------------------------------------
     T04 – UNGÜLTIGE WERTE
     --------------------------------------------------- */

  console.log(

    "===== UNGÜLTIGE WERTE ====="

  );

  for (const wert of [

    -1, 61, 2.5, "30",

    null, undefined, NaN,

    Infinity, true

  ]) {

    test("Ungültiges Lernzeitziel: " + String(wert), () =>

      wirft(() => ergaenzen(

        basisdaten(),

        neueRegeln,

        reglerErstellen(wert)

      ))

    );

  }

  test("Fehlender Regler abgelehnt", () =>

    wirft(() => ergaenzen(

      basisdaten(), neueRegeln, null

    ))

  );

  test("Falsches Fach abgelehnt", () =>

    wirft(() => ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(30, "deutsch")

    ))

  );

  test("Falscher Schlüssel abgelehnt", () =>

    wirft(() => ergaenzen(

      basisdaten(),

      neueRegeln,

      reglerErstellen(

        30, fach, "Tagesziel"

      )

    ))

  );

  test("Fehlende Lesefunktion abgelehnt", () =>

    wirft(() => ergaenzen(

      basisdaten(),

      neueRegeln,

      {fach, key}

    ))

  );

  test("Fehlende Einstellungsdaten abgelehnt", () =>

    wirft(() => ergaenzen(

      null,

      neueRegeln,

      reglerErstellen(30)

    ))

  );

  test("Array als Einstellungsdaten abgelehnt", () =>

    wirft(() => ergaenzen(

      [],

      neueRegeln,

      reglerErstellen(30)

    ))

  );


  /* ---------------------------------------------------
     T05 – WEITERE FÄCHER
     --------------------------------------------------- */

  console.log(

    "===== WEITERE FÄCHER ====="

  );

  test("Deutsch verwendet eigenen Schlüssel", () => {

    const deutschKey = "Lernzeitziel_Deutsch";

    const daten = ergaenzen(

      basisdaten(),

      {[deutschKey]: [0, 60]},

      reglerErstellen(

        20,

        "deutsch",

        deutschKey

      ),

      {[deutschKey]: 0},

      "deutsch"

    );

    return (

      daten[deutschKey] === 20 &&

      !(key in daten)

    );

  });

  test("Unbekanntes Fach ohne Regel bleibt kompatibel", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      null,

      config,

      "deutsch"

    );

    return !(key in daten);

  });


  /* ---------------------------------------------------
     T06 – ECHTER REGLER, ISOLIERT
     --------------------------------------------------- */

  console.log(

    "===== ISOLIERTER REGLER ====="

  );

  const doc =

    document.implementation.createHTMLDocument(

      "Lernzeitziel-Integration"

    );

  const karte = doc.createElement("article");

  const container = doc.createElement("div");

  karte.appendChild(container);

  doc.body.appendChild(karte);

  let aenderungen = 0;

  const regler = modul.anzeigen(

    karte,

    container,

    fach,

    config,

    neueRegeln,

    () => {

      aenderungen++;

    }

  );

  test("Regler erfolgreich erstellt", () =>

    !!regler && !karte.hidden

  );

  test("Gespeicherter Startwert übernommen", () =>

    regler.wertLesen() === 0

  );

  test("Keine Änderung beim Laden", () =>

    aenderungen === 0

  );

  test("Schnellwahl wird als Änderung erkannt", () => {

    container.querySelector(

      '[data-minuten="30"]'

    ).click();

    return (

      regler.wertLesen() === 30 &&

      aenderungen === 1 &&

      regler.geaendert()

    );

  });

  test("Speicherdaten enthalten Reglerwert", () => {

    const daten = ergaenzen(

      basisdaten(),

      neueRegeln,

      regler

    );

    return daten[key] === 30;

  });

  test("Sperrung blockiert Schnellwahl", () => {

    regler.sperren(true);

    container.querySelector(

      '[data-minuten="60"]'

    ).click();

    return regler.wertLesen() === 30;

  });

  test("Sperrung blockiert Plus und Minus", () =>

    Array.from(

      container.querySelectorAll(

        ".lernzeitziel-schritt"

      )

    ).every(button => button.disabled)

  );

  test("Sperrung blockiert Schieberegler", () =>

    container.querySelector("input").disabled

  );

  test("Entsperrung ermöglicht Änderung", () => {

    regler.sperren(false);

    container.querySelector(

      '[data-minuten="40"]'

    ).click();

    return regler.wertLesen() === 40;

  });

  test("Verwerfen lädt ursprünglichen Serverwert", () => {

    const neuerRegler = modul.anzeigen(

      karte,

      container,

      fach,

      config,

      neueRegeln

    );

    return (

      neuerRegler.wertLesen() === 0 &&

      !neuerRegler.geaendert()

    );

  });

  test("Neuer Serverwert wird übernommen", () => {

    const neuerRegler = modul.anzeigen(

      karte,

      container,

      fach,

      {...config, [key]: 40},

      neueRegeln

    );

    return (

      neuerRegler.wertLesen() === 40 &&

      !neuerRegler.geaendert()

    );

  });

  test("Altes Backend entfernt Regler vollständig", () =>

    modul.anzeigen(

      karte,

      container,

      fach,

      config,

      alteRegeln

    ) === null &&

    karte.hidden &&

    container.children.length === 0

  );


  /* ---------------------------------------------------
     T07 – PRODUKTIVER BESTAND
     --------------------------------------------------- */

  console.log(

    "===== PRODUKTIVER BESTAND ====="

  );

  test("Bestehende Anzeigefunktion verfügbar", () =>

    typeof einstellungenAnzeigen === "function"

  );

  test("Bestehende Lesefunktion verfügbar", () =>

    typeof einstellungenLesen === "function"

  );

  test("Bestehende Speicherfunktion verfügbar", () =>

    typeof einstellungenSpeichern === "function"

  );

  test("Bestehende Verwerffunktion verfügbar", () =>

    typeof aenderungenVerwerfen === "function"

  );

  test("Bestehende Sperrfunktion verfügbar", () =>

    typeof beschaeftigtSetzen === "function"

  );

  test("Keine doppelte Einstellungsdefinition", () =>

    !EINSTELLUNGEN.some(

      def => def.key === key

    )

  );

  test("Produktive Lernzeitziel-Karte vorhanden", () =>

    !!$("lernzeitzielKarte")

  );

  test("Produktiver Einstellungscontainer vorhanden", () =>

    !!$("einstellungenLernzeit")

  );

    const produktivUnterstuetzt =
    modul.unterstuetzt(
      fach,
      Eltern.daten?.einstellungen,
      Eltern.daten?.regeln
    );

  test("Produktive Karte entspricht Serverunterstützung", () =>

    $("lernzeitzielKarte").hidden ===
      !produktivUnterstuetzt

  );

  test("Produktiver Regler entspricht Serverunterstützung", () =>

    produktivUnterstuetzt

      ? !!elternLernzeitzielRegler &&
        elternLernzeitzielRegler.fach === fach &&
        elternLernzeitzielRegler.key === key &&
        elternLernzeitzielRegler.wertLesen() ===
          Eltern.daten.einstellungen[key]

      : elternLernzeitzielRegler === null

  );

  test("Produktiver Einstellungscontainer entspricht Serverunterstützung", () =>

    produktivUnterstuetzt

      ? $("einstellungenLernzeit")
          .querySelectorAll('input[type="range"]')
          .length === 1

      : $("einstellungenLernzeit")
          .children.length === 0

  );


  /* ---------------------------------------------------
     T08 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log(

    "========================================"

  );

  console.log(

    bestanden + "/" + gesamt +

    " Lernzeitziel-Integrationstests bestanden."

  );

  console.log(

    "Keine Serveranfragen durchgeführt."

  );

  console.log(

    "Keine Einstellungen gespeichert."

  );

  console.log(

    "Keine Tabellendaten verändert."

  );

  console.log(

    "Bestehende Einstellungsfunktionen unverändert."

  );

  return {bestanden, gesamt};

}


/* =====================================================
   ENDE – LERNZEITZIEL-INTEGRATION
   ===================================================== */

/* =====================================================
   LERNZEITZIEL – VERBINDUNGSTESTS
   VERSION 1.5.2
   ===================================================== */

function elternLernzeitzielVerbindungTesten() {

  let bestanden = 0;
  let gesamt = 0;

  function test(name, funktion) {

    gesamt++;

    try {

      if (!funktion()) {
        throw new Error(
          "Erwartung nicht erfüllt."
        );
      }

      bestanden++;
      console.log("OK: " + name);

    } catch (fehler) {

      console.error(
        "FEHLER: " + name,
        fehler.message
      );

    }

  }


  /* ---------------------------------------------------
     01 – FUNKTIONSVERBINDUNGEN
     --------------------------------------------------- */

  console.log(
    "===== FUNKTIONSVERBINDUNGEN ====="
  );

  test("Anzeige verbunden", () =>

    einstellungenAnzeigen.toString().includes(
      "elternLernzeitzielAnzeigen();"
    )

  );

  test("Speicherdaten verbunden", () =>

    einstellungenLesen.toString().includes(
      "return elternLernzeitzielLesen(daten);"
    )

  );

  test("Sperrung verbunden", () =>

    beschaeftigtSetzen.toString().includes(
      "elternLernzeitzielSperrungAktualisieren();"
    )

  );

  test("Verwerfen lädt Einstellungen erneut", () =>

    aenderungenVerwerfen.toString().includes(
      "einstellungenAnzeigen();"
    )

  );

  test("Änderung prüft gespeicherten Stand", () =>

    elternLernzeitzielAenderung.toString().includes(
      "einstellungenAenderungsstatusAktualisieren();"
    )

  );

  test("Änderung während Speicherung gesperrt", () =>

    elternLernzeitzielAenderung.toString().includes(
      "if (Eltern.beschaeftigt) return;"
    )

  );

  test("Erfolgsmeldung korrigiert", () =>

    einstellungenSpeichern.toString().includes(
      "Der bisherige Tagesfortschritt bleibt erhalten."
    )

  );

  test("Veraltete Erfolgsmeldung entfernt", () =>

    !einstellungenSpeichern.toString().includes(
      "Ein bereits begonnenes Tagesziel bleibt bestehen."
    )

  );

  test("Bestehende Speicher-API erhalten", () =>

    einstellungenSpeichern.toString().includes(
      '"eltern_einstellungen"'
    )

  );

  test("Bestehende POST-Methode erhalten", () =>

    einstellungenSpeichern.toString().includes(
      '"POST"'
    )

  );

  test("Keine doppelte Einstellungsdefinition", () =>

    !EINSTELLUNGEN.some(
      def => def.key ===
        "Lernzeitziel_Mathematik"
    )

  );


  /* ---------------------------------------------------
     02 – PRODUKTIVER SERVERZUSTAND
     --------------------------------------------------- */

  console.log(
    "===== PRODUKTIVER SERVERZUSTAND ====="
  );

  const config =
    Eltern.daten?.einstellungen;

  const regeln =
    Eltern.daten?.regeln;

  test("Serverdaten vorhanden", () =>
    !!Eltern.daten
  );

  test("Einstellungen vorhanden", () =>
    !!config
  );

  test("Einstellungsregeln vorhanden", () =>
    !!regeln
  );

  test("Backend 1.5.2 aktiv", () =>

    Eltern.daten?.version === "1.5.2"

  );

  test("Lernzeitziel wird unterstützt", () =>

    ElternLernzeitziel.unterstuetzt(
      "mathematik",
      config,
      regeln
    )

  );

  test("Lernzeitziel-Karte eingeblendet", () =>

    !$("lernzeitzielKarte").hidden

  );

  test("Produktiver Lernzeitziel-Regler korrekt", () =>

    !!elternLernzeitzielRegler &&

    elternLernzeitzielRegler.fach ===
      "mathematik" &&

    elternLernzeitzielRegler.key ===
      "Lernzeitziel_Mathematik" &&

    elternLernzeitzielRegler.wertLesen() ===
      config.Lernzeitziel_Mathematik &&

    !elternLernzeitzielRegler.geaendert()

  );

  test("Lernzeitziel-Container vollständig", () => {

    const container =
      $("einstellungenLernzeit");

    const slider =
      container.querySelector(
        'input[type="range"]'
      );

    return (

      !!slider &&

      slider.min === "0" &&

      slider.max === "60" &&

      slider.step === "1" &&

      Number(slider.value) ===
        config.Lernzeitziel_Mathematik &&

      container.querySelectorAll(
        ".lernzeitziel-schritt"
      ).length === 2 &&

      container.querySelectorAll(
        "[data-minuten]"
      ).length === 7

    );

  });

    test("Lernzeitziel-Config-Input eindeutig zugeordnet", () => {

    const id =
      "config_Lernzeitziel_Mathematik";

    const element =
      document.getElementById(id);

    const container =
      $("einstellungenLernzeit");

    return (

      !!element &&

      !!container &&

      document.querySelectorAll(
        '[id="' + id + '"]'
      ).length === 1 &&

      element.tagName === "INPUT" &&

      element.type === "range" &&

      element.dataset.config ===
        "Lernzeitziel_Mathematik" &&

      container.contains(element) &&

      element === container.querySelector(
        'input[type="range"]'
      )

    );

  });


  /* ---------------------------------------------------
     03 – BESTEHENDE EINSTELLUNGEN LESEN
     --------------------------------------------------- */

  console.log(
    "===== BESTEHENDE EINSTELLUNGEN ====="
  );

  let daten = null;

  test("Einstellungen erfolgreich lesbar", () => {

    daten = einstellungenLesen();

    return !!daten;

  });

    test("Lernzeitziel korrekt in Speicherdaten", () =>

    !!daten &&

    Object.prototype.hasOwnProperty.call(
      daten,
      "Lernzeitziel_Mathematik"
    ) &&

    Number.isInteger(
      daten.Lernzeitziel_Mathematik
    ) &&

    daten.Lernzeitziel_Mathematik >= 0 &&

    daten.Lernzeitziel_Mathematik <= 60 &&

    daten.Lernzeitziel_Mathematik ===
      config.Lernzeitziel_Mathematik

  );

  test("Tagesziel unverändert", () =>

    !!daten &&
    daten.Tagesziel === config.Tagesziel

  );

  test("Schwächenanteil unverändert", () =>

    !!daten &&

    daten.Schwaechenanteil ===
      config.Schwaechenanteil

  );

  test("Alle bisherigen Einstellungen enthalten", () =>

    !!daten &&

    EINSTELLUNGEN.every(def =>

      Object.prototype.hasOwnProperty.call(
        daten,
        def.key
      )

    )

  );

  test("Keine ungespeicherten Änderungen", () =>

    !Eltern.geaendert

  );

  test("Elternzentrale nicht beschäftigt", () =>

    !Eltern.beschaeftigt

  );


  /* ---------------------------------------------------
     04 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + gesamt +

    " Lernzeitziel-Verbindungstests bestanden."

  );

  console.log(
    "Keine Serveranfragen durchgeführt."
  );

  console.log(
    "Keine Einstellungen gespeichert."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  return {bestanden, gesamt};

}


/* =====================================================
   ENDE – LERNZEITZIEL-VERBINDUNGSTESTS
   ===================================================== */

/* =====================================================
   DATUMSWECHSEL – ELTERNZENTRALE
   VERSION 1.5.2
   ===================================================== */


/* -----------------------------------------------------
   01 – DATUMSWECHSEL PLANEN
   ----------------------------------------------------- */

function elternDatumswechselPlanen(
  bisher,
  heute,
  zeitraum,
  kalender = null
) {

  if (!bisher || !heute || bisher === heute) {

    return null;

  }

  // Bisheriges Backend ohne Historienfunktion.

  if (!kalender) {

    return {

      zeitraum,
      datum: heute,
      historisch: false,
      folgtHeute: true

    };

  }

  const typ = kalender.zeitraum === "heute"
    ? "tag"
    : kalender.zeitraum;

  const folgtHeute =

    typ === "gesamt" ||

    kalender.aktuellerZeitraum === true;

  return {

    zeitraum: typ,

    datum: folgtHeute
      ? heute
      : kalender.bezugsdatum,

    historisch: true,

    folgtHeute

  };

}


/* -----------------------------------------------------
   02 – DATUMSWECHSEL ÜBERWACHEN
   ----------------------------------------------------- */

function elternDatumswechselEinrichten() {

  // Der Timer wird nur einmal eingerichtet.

  if (
    elternDatumswechselEinrichten.aktiv
  ) {

    return false;

  }

  if (
    typeof ElternHistorie === "undefined"
  ) {

    return false;

  }

  elternDatumswechselEinrichten.aktiv = true;

  let letzterTag =
    ElternHistorie.heute();

  let naechsterVersuch = 0;

  let laeuft = false;


  async function pruefen() {

    const heute =
      ElternHistorie.heute();

    // Ohne Anmeldung keine Serveranfragen.

    if (
      !Eltern.schluessel ||
      !Eltern.daten
    ) {

      letzterTag = heute;

      naechsterVersuch = 0;

      return;

    }

    // Laufende Vorgänge und Änderungen schützen.

    if (

      laeuft ||

      Eltern.beschaeftigt ||

      aenderungenVorhanden() ||

      document.hidden

    ) {

      return;

    }

    const bisher =

      Eltern.daten.kalender?.heute ||

      letzterTag;

    if (bisher === heute) {

      letzterTag = heute;

      naechsterVersuch = 0;

      return;

    }

    if (
      Date.now() < naechsterVersuch
    ) {

      return;

    }

    const plan = elternDatumswechselPlanen(

      bisher,

      heute,

      Eltern.zeitraum,

      Eltern.daten.kalender || null

    );

    if (!plan) return;

    laeuft = true;

    try {

      let ok;

      if (plan.historisch) {

        ok = await ElternHistorie.wechseln(

          plan.zeitraum,

          plan.datum

        );

      } else {

        ok = await dashboardLaden();

      }

      if (ok) {

        letzterTag = heute;

        naechsterVersuch = 0;

        console.log(

          "Elternzentrale: Datumswechsel " +

          bisher + " → " + heute

        );

      } else {

        naechsterVersuch =
          Date.now() + 30000;

      }

    } catch (fehler) {

      naechsterVersuch =
        Date.now() + 30000;

      console.warn(

        "Datumswechsel wird erneut versucht:",

        fehler.message

      );

    } finally {

      laeuft = false;

    }

  }


  /* ---------------------------------------------------
     02.1 – Lokale Datumsprüfung
     --------------------------------------------------- */

  setInterval(

    pruefen,

    1000

  );


  /* ---------------------------------------------------
     02.2 – Rückkehr aus dem Hintergrund
     --------------------------------------------------- */

  document.addEventListener(

    "visibilitychange",

    () => {

      if (!document.hidden) {

        pruefen();

      }

    }

  );

  window.addEventListener(

    "pageshow",

    pruefen

  );

  window.addEventListener(

    "focus",

    pruefen

  );

  return true;

}


/* =====================================================
   AUTOMATISCHE TESTS – DATUMSWECHSEL
   ===================================================== */

function elternDatumswechselTesten() {

  let bestanden = 0;

  let gesamt = 0;

  function test(name, fn) {

    gesamt++;

    try {

      if (!fn()) {

        throw new Error(
          "Erwartung nicht erfüllt."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name,

        fehler.message

      );

    }

  }

  const gestern = "2026-12-06";

  const heute = "2026-12-07";

  const plan = elternDatumswechselPlanen;


  /* ---------------------------------------------------
     01 – GRUNDFUNKTIONEN
     --------------------------------------------------- */

  console.log(
    "===== GRUNDFUNKTIONEN ====="
  );

  test("Gleicher Tag erzeugt keinen Wechsel", () =>

    plan(heute, heute, "heute") === null

  );

  test("Fehlendes bisheriges Datum", () =>

    plan(null, heute, "heute") === null

  );

  test("Fehlendes neues Datum", () =>

    plan(gestern, null, "heute") === null

  );

  test("Tageswechsel erkannt", () =>

    plan(gestern, heute, "heute") !== null

  );


  /* ---------------------------------------------------
     02 – BISHERIGES BACKEND
     --------------------------------------------------- */

  console.log(
    "===== BISHERIGES BACKEND ====="
  );

  [

    "heute",
    "woche",
    "monat",
    "jahr",
    "gesamt"

  ].forEach(typ => {

    test(
      "Bisheriges Backend: " + typ,
      () => {

        const p = plan(

          gestern,

          heute,

          typ

        );

        return (

          p.zeitraum === typ &&

          p.datum === heute &&

          p.historisch === false &&

          p.folgtHeute === true

        );

      }
    );

  });


  /* ---------------------------------------------------
     03 – AKTUELLE HISTORIENZEITRÄUME
     --------------------------------------------------- */

  console.log(
    "===== AKTUELLE ZEITRÄUME ====="
  );

  [

    "tag",
    "woche",
    "monat",
    "jahr",
    "gesamt"

  ].forEach(typ => {

    test(
      "Aktueller Zeitraum folgt Datum: " + typ,
      () => {

        const p = plan(

          gestern,

          heute,

          typ,

          {

            zeitraum: typ,

            bezugsdatum: gestern,

            aktuellerZeitraum: true

          }

        );

        return (

          p.zeitraum === typ &&

          p.datum === heute &&

          p.historisch === true &&

          p.folgtHeute === true

        );

      }
    );

  });


  /* ---------------------------------------------------
     04 – VERGANGENE ZEITRÄUME
     --------------------------------------------------- */

  console.log(
    "===== VERGANGENE ZEITRÄUME ====="
  );

  [

    "tag",
    "woche",
    "monat",
    "jahr"

  ].forEach(typ => {

    test(
      "Vergangener Zeitraum bleibt: " + typ,
      () => {

        const p = plan(

          gestern,

          heute,

          typ,

          {

            zeitraum: typ,

            bezugsdatum: "2026-10-15",

            aktuellerZeitraum: false

          }

        );

        return (

          p.zeitraum === typ &&

          p.datum === "2026-10-15" &&

          p.historisch === true &&

          p.folgtHeute === false

        );

      }
    );

  });


  /* ---------------------------------------------------
     05 – KALENDERGRENZEN
     --------------------------------------------------- */

  console.log(
    "===== KALENDERGRENZEN ====="
  );

  const grenzen = [

    [

      "Wochenwechsel",

      "2026-12-06",

      "2026-12-07",

      "woche"

    ],

    [

      "Monatswechsel",

      "2026-11-30",

      "2026-12-01",

      "monat"

    ],

    [

      "Jahreswechsel",

      "2026-12-31",

      "2027-01-01",

      "jahr"

    ],

    [

      "Schaltjahr",

      "2028-02-28",

      "2028-02-29",

      "tag"

    ],

    [

      "Sommerzeit",

      "2027-03-27",

      "2027-03-28",

      "tag"

    ],

    [

      "Winterzeit",

      "2027-10-30",

      "2027-10-31",

      "tag"

    ],

    [

      "Mehrere Tage im Hintergrund",

      "2026-12-01",

      "2026-12-07",

      "tag"

    ]

  ];

  grenzen.forEach(
    ([name, alt, neu, typ]) => {

      test(name, () => {

        const p = plan(

          alt,

          neu,

          typ,

          {

            zeitraum: typ,

            bezugsdatum: alt,

            aktuellerZeitraum: true

          }

        );

        return (

          p.datum === neu &&

          p.zeitraum === typ

        );

      });

    }
  );


  /* ---------------------------------------------------
     06 – SONDERFÄLLE
     --------------------------------------------------- */

  console.log(
    "===== SONDERFÄLLE ====="
  );

  test("Gesamt folgt immer aktuellem Datum", () =>

    plan(

      gestern,

      heute,

      "gesamt",

      {

        zeitraum: "gesamt",

        bezugsdatum: gestern,

        aktuellerZeitraum: false

      }

    ).datum === heute

  );

  test("Heute wird zu Tag normalisiert", () =>

    plan(

      gestern,

      heute,

      "heute",

      {

        zeitraum: "heute",

        bezugsdatum: gestern,

        aktuellerZeitraum: true

      }

    ).zeitraum === "tag"

  );

  test("Kalenderdaten werden nicht verändert", () => {

    const kalender = {

      zeitraum: "monat",

      bezugsdatum: gestern,

      aktuellerZeitraum: true

    };

    const vorher =
      JSON.stringify(kalender);

    plan(

      gestern,

      heute,

      "monat",

      kalender

    );

    return vorher ===
      JSON.stringify(kalender);

  });

  test("Initialisierungsfunktion verfügbar", () =>

    typeof elternDatumswechselEinrichten
      === "function"

  );


  /* ---------------------------------------------------
     07 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + gesamt +

    " Datumswechsel-Logiktests bestanden."

  );

  console.log(
    "Keine Serveranfragen durchgeführt."
  );

  console.log(
    "Keine Einstellungen gespeichert."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  console.log(
    "========================================"
  );

  return {

    bestanden,

    gesamt

  };

}


/* =====================================================
   ENDE – DATUMSWECHSEL ELTERNZENTRALE
   ===================================================== */

/* =====================================================
   28 – ZEITÜBERSICHT – KLAPPFUNKTIONSTESTS
   VERSION 1.5.2

   Ausschließlich isolierte HTML-Elemente.
   Keine Serveranfragen.
   Keine Änderungen an produktiven Daten.
   ===================================================== */

function elternZeituebersichtTesten() {

  let bestanden = 0;
  let gesamt = 0;

  function test(name, fn) {

    gesamt++;

    try {

      if (fn() !== true) {

        throw new Error(
          "Erwartung nicht erfüllt."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(
        "FEHLER: " + name,
        fehler.message
      );

    }

  }


  /* ---------------------------------------------------
     28.1 – ISOLIERTE TESTUMGEBUNG
     --------------------------------------------------- */

  const startseite =
    document.createElement("section");

  const details =
    document.createElement("details");

  const summary =
    document.createElement("summary");

  const inhalt =
    document.createElement("div");

  const kacheln =
    document.createElement("div");

  summary.textContent = "Zeitübersicht";

  inhalt.textContent = "Testdaten";

  kacheln.textContent = "Schulfächer";

  details.appendChild(summary);
  details.appendChild(inhalt);

  startseite.appendChild(details);
  startseite.appendChild(kacheln);


  /* ---------------------------------------------------
     28.2 – KLAPPFUNKTION
     --------------------------------------------------- */

  console.log(
    "===== KLAPPFUNKTION ====="
  );

  test("Standardmäßig eingeklappt", () =>

    details.open === false

  );

  test("Zeitübersicht lässt sich öffnen", () => {

    details.open = true;

    return details.open === true;

  });

  test("Zeitübersicht lässt sich schließen", () => {

    details.open = false;

    return details.open === false;

  });

  test("Schulfachkacheln außerhalb der Zeitübersicht", () =>

    !details.contains(kacheln)

  );

  test("Schulfachkacheln bleiben vorhanden", () =>

    startseite.contains(kacheln)

  );


  /* ---------------------------------------------------
     28.3 – ZUSTANDSERHALTUNG
     --------------------------------------------------- */

  console.log(
    "===== ZUSTANDSERHALTUNG ====="
  );

  test("Aktualisierung erhält geöffneten Zustand", () => {

    details.open = true;

    inhalt.textContent = "Neue Testdaten";

    return details.open === true;

  });

  test("Aktualisierung erhält geschlossenen Zustand", () => {

    details.open = false;

    inhalt.textContent = "Weitere Testdaten";

    return details.open === false;

  });

  test("Seitenwechsel erhält geöffneten Zustand", () => {

    details.open = true;

    startseite.hidden = true;

    startseite.hidden = false;

    return details.open === true;

  });

  test("Seitenwechsel erhält geschlossenen Zustand", () => {

    details.open = false;

    startseite.hidden = true;

    startseite.hidden = false;

    return details.open === false;

  });


  /* ---------------------------------------------------
     28.4 – ABMELDUNG
     --------------------------------------------------- */

  console.log(
    "===== ABMELDUNG ====="
  );

  function zuruecksetzen(container) {

    const zeituebersicht =
      container.querySelector("details");

    if (zeituebersicht) {

      zeituebersicht.open = false;

    }

  }

  test("Abmeldelogik schließt Zeitübersicht", () => {

    details.open = true;

    zuruecksetzen(startseite);

    return details.open === false;

  });

  test("Wiederholtes Schließen möglich", () => {

    zuruecksetzen(startseite);

    zuruecksetzen(startseite);

    return details.open === false;

  });

  test("Fehlendes details-Element wird toleriert", () => {

    const leer =
      document.createElement("section");

    zuruecksetzen(leer);

    return leer.children.length === 0;

  });

  test("Produktive Abmeldung enthält Rücksetzung", () =>

    abmelden.toString().includes(
      "zeituebersicht.open = false;"
    )

  );


  /* ---------------------------------------------------
     28.5 – PRODUKTIVE HTML-STRUKTUR
     --------------------------------------------------- */

  console.log(
    "===== PRODUKTIVE HTML-STRUKTUR ====="
  );

  const produktiveStartseite =
    $("startseite");

  const produktiveDetails =
    produktiveStartseite?.querySelector("details");

  test("Produktive Zeitübersicht vorhanden", () =>

    !!produktiveDetails

  );

  test("Eindeutiges details-Element auf Startseite", () =>

    produktiveStartseite
      .querySelectorAll("details")
      .length === 1

  );

  test("Summary-Element vorhanden", () =>

    !!produktiveDetails?.querySelector("summary")

  );

  test("Zeitübersicht standardmäßig geschlossen", () =>

    !!produktiveDetails &&
    produktiveDetails.open === false

  );

  test("Zeitraumauswahl dauerhaft sichtbar", () =>

    produktiveDetails?.contains(
      $("zeitraumStartseite")
    ) === false && !!$("zeitraumStartseite")

  );

  test("Gesamtnutzungszeit dauerhaft sichtbar", () =>

    produktiveDetails?.contains(
      $("overallTime")
    ) === false && !!$("overallTime")

  );

  test("Aktive Lernzeit dauerhaft sichtbar", () =>

    produktiveDetails?.contains(
      $("aktiveLernzeit")
    ) === false && !!$("aktiveLernzeit")

  );

  test("Fachzeitbalken innerhalb der Zeitübersicht", () =>

    produktiveDetails?.contains(
      $("fachZeitBalken")
    ) === true

  );

  test("Menüzeit innerhalb der Zeitübersicht", () =>

    produktiveDetails?.contains(
      $("menueZeit")
    ) === true

  );

  test("Pausenzeit innerhalb der Zeitübersicht", () =>

    produktiveDetails?.contains(
      $("pausenZeit")
    ) === true

  );

  test("Schulfachkacheln außerhalb der Zeitübersicht", () =>

    !!$("fachKacheln") &&

    !!produktiveDetails &&

    !produktiveDetails.contains(
      $("fachKacheln")
    )

  );

  test("Isolierte Testumgebung nicht sichtbar", () =>

    !startseite.isConnected

  );


  /* ---------------------------------------------------
     28.6 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + gesamt +

    " Zeitübersicht-Tests bestanden."

  );

  console.log(
    "Keine Serveranfragen durchgeführt."
  );

  console.log(
    "Keine Einstellungen gespeichert."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  console.log(
    "========================================"
  );

  return {bestanden, gesamt};

}


/* =====================================================
   ENDE – ZEITÜBERSICHT-KLAPPFUNKTIONSTESTS
   ===================================================== */


/* =========================================================
   29 – HEUTIGER FORTSCHRITT – LERNZEITTESTS
   VERSION 1.5.2
   ========================================================= */

function elternLernzeitFortschrittTesten() {

  let bestanden = 0;
  let gesamt = 0;

  const fehler = [];

  const originalDaten = Eltern.daten;
  const originalZeitraum = Eltern.zeitraum;

  const ids = [
    "aufgabenGesamt",
    "aufgabenGeloest",
    "ersterVersuch",
    "erfolgsquote",
    "erfolgsBalken",
    "tagesFortschritt",
    "tagesFortschrittBalken",
    "tagesFortschrittHinweis",
    "lernzeitFortschrittBereich",
    "lernzeitFortschritt",
    "lernzeitFortschrittLeiste",
    "lernzeitFortschrittBalken",
    "lernzeitFortschrittHinweis",
    "uebungsFortschritt",
    "uebungsFortschrittBalken"
  ];


  /* -----------------------------------------------------
     29.1 – TESTUMGEBUNG
     ----------------------------------------------------- */

  const fehlendeElemente = ids.filter(
    id => !$(id)
  );

  if (fehlendeElemente.length) {

    throw new Error(
      "Fehlende HTML-Elemente: " +
      fehlendeElemente.join(", ")
    );

  }

  const originalAnzeige = ids.map(id => {

    const element = $(id);

    return {
      element,
      attribute: Array.from(
        element.attributes,
        attribut => [
          attribut.name,
          attribut.value
        ]
      ),
      kinder: Array.from(element.childNodes)
    };

  });

  function test(name, pruefung) {

    gesamt++;

    try {

      if (pruefung() !== true) {

        throw new Error(
          "Erwartetes Ergebnis nicht erreicht."
        );

      }

      bestanden++;

      console.log("✓ " + name);

    } catch (error) {

      fehler.push({
        name,
        meldung: error.message
      });

      console.error(
        "✗ " + name,
        error.message
      );

    }

  }


  /* -----------------------------------------------------
     29.2 – SIMULIERTE TAGESDATEN
     ----------------------------------------------------- */

  function datenSetzen(
    sekunden,
    zielMinuten,
    zeitraum = "heute"
  ) {

    const zielSekunden = zielMinuten * 60;

    const aktiv = zielMinuten > 0;

    const erreicht =
      aktiv && sekunden >= zielSekunden;

    Eltern.zeitraum = zeitraum;

    Eltern.daten = {

      mathematik: {
        aufgaben: 10,
        geloest: 8,
        ersterVersuch: 6,
        erfolgsquote: 80,
        rechenarten: []
      },

      stand: {
        tagesfortschritt: 3,
        tagesziel: 8,
        uebungsfortschritt: 2,
        uebungsziel: 5
      },

      tagesziele: {
        faecher: {
          mathematik: {
            lernzeit: {

              sekunden,
              zielMinuten,
              zielSekunden,
              aktiv,
              erreicht,

              restSekunden: Math.max(
                0,
                zielSekunden - sekunden
              ),

              fortschrittProzent: aktiv
                ? Math.min(
                    100,
                    sekunden / zielSekunden * 100
                  )
                : 0

            }
          }
        }
      }

    };

    matheStatistikAnzeigen();

  }

  function anzeigeLesen() {

    const balken =
      $("lernzeitFortschrittBalken");

    const leiste =
      $("lernzeitFortschrittLeiste");

    return {

      sichtbar:
        !$("lernzeitFortschrittBereich").hidden,

      wert:
        $("lernzeitFortschritt").textContent,

      hinweis:
        $("lernzeitFortschrittHinweis").textContent,

      breite:
        balken.style.width,

      gruen:
        balken.classList.contains("gruen"),

      gold:
        balken.classList.contains("gold"),

      leisteSichtbar:
        !leiste.hidden,

      aria:
        leiste.getAttribute("aria-valuenow"),

      tagestraining:
        $("tagesFortschritt").textContent,

      tagestrainingBreite:
        $("tagesFortschrittBalken").style.width,

      uebungsbonus:
        $("uebungsFortschritt").textContent,

      uebungsbonusBreite:
        $("uebungsFortschrittBalken").style.width

    };

  }


  /* -----------------------------------------------------
     29.3 – LERNZEIT UND ZIELFORTSCHRITT
     ----------------------------------------------------- */

  try {

    console.log(
      "=== HEUTIGER FORTSCHRITT – TESTS ==="
    );

    datenSetzen(0, 2);

    test("01 – Lernzeitbereich sichtbar", () =>
      anzeigeLesen().sichtbar
    );

    test("02 – Startwert 0:00 / 2 Min.", () =>
      anzeigeLesen().wert === "0:00 / 2 Min."
    );

    test("03 – Leerer Fortschrittsbalken", () =>
      anzeigeLesen().breite === "0%"
    );

    test("04 – Lernzeitziel aktiv", () =>
      anzeigeLesen().leisteSichtbar
    );

    test("05 – Verbleibende Zeit 2 Minuten", () =>
      anzeigeLesen().hinweis === "Noch 2:00 Min."
    );


    datenSetzen(90, 2);

    test("06 – Teilweise erreichte Lernzeit", () =>
      anzeigeLesen().wert === "1:30 / 2 Min."
    );

    test("07 – Fortschritt 75 Prozent", () =>
      anzeigeLesen().breite === "75%"
    );

    test("08 – Verbleibende Zeit 30 Sekunden", () =>
      anzeigeLesen().hinweis === "Noch 0:30 Min."
    );

    test("09 – Goldener Fortschrittsbalken", () =>
      anzeigeLesen().gold &&
      !anzeigeLesen().gruen
    );

    test("10 – Barrierefreier Fortschrittswert", () =>
      anzeigeLesen().aria === "75"
    );


    datenSetzen(119.5, 2);

    test("11 – Lernzeit wird abgerundet", () =>
      anzeigeLesen().wert === "1:59 / 2 Min."
    );

    test("12 – Restzeit wird aufgerundet", () =>
      anzeigeLesen().hinweis === "Noch 0:01 Min."
    );

    test("13 – Ziel noch nicht erreicht", () =>
      !anzeigeLesen().gruen
    );


    datenSetzen(120, 2);

    test("14 – Lernzeitziel exakt erreicht", () =>
      anzeigeLesen().wert === "2:00 / 2 Min."
    );

    test("15 – Fortschritt 100 Prozent", () =>
      anzeigeLesen().breite === "100%"
    );

    test("16 – Grüner Erfolgsbalken", () =>
      anzeigeLesen().gruen &&
      !anzeigeLesen().gold
    );

    test("17 – Erfolgshinweis vorhanden", () =>
      anzeigeLesen().hinweis ===
        "✓ Tagesziel erreicht"
    );


    datenSetzen(185, 2);

    test("18 – Überschrittene Lernzeit sichtbar", () =>
      anzeigeLesen().wert === "3:05 / 2 Min."
    );

    test("19 – Balken maximal 100 Prozent", () =>
      anzeigeLesen().breite === "100%"
    );

    test("20 – Ziel bleibt erreicht", () =>
      anzeigeLesen().gruen
    );


    /* ---------------------------------------------------
       29.4 – DEAKTIVIERTE UND FEHLENDE TAGESZIELE
       --------------------------------------------------- */

    datenSetzen(185, 0);

    test("21 – Lernzeit ohne Ziel sichtbar", () =>
      anzeigeLesen().sichtbar &&
      anzeigeLesen().wert === "3:05 Min."
    );

    test("22 – Balken ohne Ziel ausgeblendet", () =>
      !anzeigeLesen().leisteSichtbar
    );

    test("23 – Hinweis auf deaktiviertes Ziel", () =>
      anzeigeLesen().hinweis ===
        "Kein Lernzeitziel festgelegt"
    );

    test("24 – Keine grüne Erfolgsdarstellung", () =>
      !anzeigeLesen().gruen
    );


    delete Eltern.daten.tagesziele;

    matheStatistikAnzeigen();

    test("25 – Fehlende Tagesdaten ausgeblendet", () =>
      !anzeigeLesen().sichtbar
    );


    datenSetzen(90, 2);

    test("26 – Anzeige nach Datenrückkehr sichtbar", () =>
      anzeigeLesen().sichtbar &&
      anzeigeLesen().leisteSichtbar &&
      anzeigeLesen().breite === "75%"
    );


    /* ---------------------------------------------------
       29.5 – UNABHÄNGIGKEIT VOM STATISTIKZEITRAUM
       --------------------------------------------------- */

    const referenz = anzeigeLesen();

    [
      "heute",
      "woche",
      "monat",
      "jahr",
      "gesamt"

    ].forEach(zeitraum => {

      datenSetzen(90, 2, zeitraum);

      test(
        "Tagesfortschritt unverändert: " + zeitraum,
        () =>
          JSON.stringify(anzeigeLesen()) ===
          JSON.stringify(referenz)
      );

    });


    /* ---------------------------------------------------
       29.6 – BESTEHENDE FORTSCHRITTSANZEIGEN
       --------------------------------------------------- */

    test("32 – Tagestraining unverändert", () =>
      anzeigeLesen().tagestraining === "3 / 8"
    );

    test("33 – Tagestrainingsbalken unverändert", () =>
      anzeigeLesen().tagestrainingBreite === "37.5%"
    );

    test("34 – Übungsbonus unverändert", () =>
      anzeigeLesen().uebungsbonus === "2 / 5"
    );

    test("35 – Übungsbonusbalken unverändert", () =>
      anzeigeLesen().uebungsbonusBreite === "40%"
    );


    /* ---------------------------------------------------
       29.7 – WIEDERHOLTE AKTUALISIERUNG
       --------------------------------------------------- */

    for (let i = 0; i < 10; i++) {

      datenSetzen(120, 2);
      datenSetzen(30, 2);

    }

    test("36 – Fortschritt erneut korrekt", () =>
      anzeigeLesen().wert === "0:30 / 2 Min." &&
      anzeigeLesen().breite === "25%"
    );

    test("37 – Erfolgsfarbe korrekt zurückgesetzt", () =>
      !anzeigeLesen().gruen &&
      anzeigeLesen().gold
    );

    test("38 – Restzeit erneut korrekt", () =>
      anzeigeLesen().hinweis === "Noch 1:30 Min."
    );

    test("39 – Tagestraining weiterhin unverändert", () =>
      anzeigeLesen().tagestraining === "3 / 8"
    );

    test("40 – Übungsbonus weiterhin unverändert", () =>
      anzeigeLesen().uebungsbonus === "2 / 5"
    );

  } finally {


    /* ---------------------------------------------------
       29.8 – ORIGINALZUSTAND WIEDERHERSTELLEN
       --------------------------------------------------- */

    Eltern.daten = originalDaten;
    Eltern.zeitraum = originalZeitraum;

    originalAnzeige.forEach(eintrag => {

      const element = eintrag.element;

      Array.from(element.attributes).forEach(
        attribut => {
          element.removeAttribute(attribut.name);
        }
      );

      eintrag.attribute.forEach(
        ([name, wert]) => {
          element.setAttribute(name, wert);
        }
      );

      element.replaceChildren(
        ...eintrag.kinder
      );

    });

  }


  /* -----------------------------------------------------
     29.9 – GESAMTERGEBNIS
     ----------------------------------------------------- */

  console.log(
    "========================================"
  );

  console.log(
    bestanden + "/" + gesamt +
    " Lernzeit-Fortschrittstests bestanden."
  );

  console.log(
    "Originalzustand wiederhergestellt."
  );

  console.log(
    "Keine Serveranfragen durchgeführt."
  );

  console.log(
    "Keine Einstellungen gespeichert."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  console.log(
    "========================================"
  );

  if (fehler.length) {

    console.table(fehler);

  }

  return {
    bestanden,
    gesamt,
    fehler
  };

}


/* =========================================================
   ENDE – HEUTIGER FORTSCHRITT – LERNZEITTESTS
   ========================================================= */


/* =========================================================
   30 – HEUTIGER FORTSCHRITT – FARBTESTS
   ========================================================= */
function elternFortschrittsfarbenTesten() {
  const ids = ["aufgabenGesamt", "aufgabenGeloest", "ersterVersuch",
    "erfolgsquote", "erfolgsBalken", "tagesFortschritt",
    "tagesFortschrittBalken", "tagesFortschrittHinweis",
    "lernzeitFortschrittBereich", "lernzeitFortschritt",
    "lernzeitFortschrittLeiste", "lernzeitFortschrittBalken",
    "lernzeitFortschrittHinweis", "uebungsFortschritt", "uebungsFortschrittBalken"];
  const original = Eltern.daten;
  const snapshots = ids.map(id => {
    const e = $(id);
    if (!e) throw new Error("Fehlendes Element: " + id);
    return {e, attrs: Array.from(e.attributes, a => [a.name,a.value]),
      children: Array.from(e.childNodes)};
  });
  let bestanden = 0, gesamt = 0;
  const fehler = [];
  function test(name, ok) {
    gesamt++;
    if (ok) { bestanden++; console.log("✓ " + name); }
    else { fehler.push(name); console.error("✗ " + name); }
  }
  function farbe(id, gruen) {
    const e = $(id);
    return e.classList.contains("gruen") === gruen &&
      e.classList.contains("gold") === !gruen;
  }
  try {
    for (const [name, tag, ziel, sek, bonus, bonusziel] of [
      ["Start",0,8,0,0,5], ["Teilfortschritt",3,8,90,1,5],
      ["Erreicht",8,8,120,5,5], ["Überschritten",9,8,130,6,5],
      ["Zielerhöhung",8,10,90,1,5], ["Tageswechsel",0,8,0,0,5],
      ["Ungültiges Aufgabenziel",0,0,0,0,0]]) {
      Eltern.daten = {mathematik:{rechenarten:[]},
        stand:{tagesfortschritt:tag,tagesziel:ziel,uebungsfortschritt:bonus,uebungsziel:bonusziel},
        tagesziele:{faecher:{mathematik:{lernzeit:{sekunden:sek,zielMinuten:2,
          erreicht:sek>=120,fortschrittProzent:Math.min(100,sek/120*100),
          restSekunden:Math.max(0,120-sek)}}}}};
      matheStatistikAnzeigen();
      const erreicht = ziel>0 && tag>=ziel;
      test(name+" – Tagestraining",farbe("tagesFortschrittBalken",erreicht));
      test(name+" – Lernzeit",farbe("lernzeitFortschrittBalken",sek>=120));
      test(name+" – Übungsbonus",farbe("uebungsFortschrittBalken",bonusziel>0 && bonus>=bonusziel));
      test(name+" – Erfolgshinweis",$("tagesFortschrittHinweis").hidden===!erreicht);
    }
  } finally {
    Eltern.daten = original;
    snapshots.forEach(({e,attrs,children}) => {
      Array.from(e.attributes).forEach(a => e.removeAttribute(a.name));
      attrs.forEach(([n,v]) => e.setAttribute(n,v));
      e.replaceChildren(...children);
    });
  }
  console.log(bestanden+"/"+gesamt+" Farbtests bestanden. Originalzustand wiederhergestellt.");
  return {bestanden,gesamt,fehler};
}

// Einklappbare Karten: vorhandene DOM-Knoten und Ereignisse bleiben erhalten.
function elternBereicheVorbereiten() {
  document.querySelectorAll('#fachseite article.karte, #verwaltungsseite article.karte').forEach(karte => {
    if (karte.dataset.klappbar || karte.dataset.immerSichtbar) return;
    const titel = Array.from(karte.children).find(e => e.tagName === 'H2');
    if (!titel) return;
    const details = document.createElement('details');
    details.className = 'eltern-klappbereich';
    const summary = document.createElement('summary');
    summary.append(titel);
    details.append(summary);
    const inhalt = document.createElement('div');
    inhalt.className = 'eltern-klappinhalt';
    while (karte.firstChild) inhalt.append(karte.firstChild);
    details.append(inhalt);
    karte.append(details);
    karte.dataset.klappbar = 'true';
  });
}
function elternBereicheSchliessen() {
  elternBereicheVorbereiten();
  document.querySelectorAll('.eltern-klappbereich, #zeituebersicht').forEach(e => e.open = false);
}
document.addEventListener('DOMContentLoaded', () => {
  elternBereicheVorbereiten();
  const verwaltung = document.getElementById('verwaltungEinstellungen');
  if (verwaltung) new MutationObserver(elternBereicheVorbereiten).observe(verwaltung, {childList:true});
});

// Fachkacheln verwenden ausschließlich den separat geladenen heutigen Stand.
const ELTERN_PLATZHALTER = [
  {id:"deutsch", name:"Deutsch", symbol:"📚", platzhalter:true},
  {id:"englisch", name:"Englisch", symbol:"🇬🇧", platzhalter:true},
  {id:"hsu", name:"HSU", symbol:"🌍", platzhalter:true}
];
function elternKachelZustand() {
  const daten = Eltern.tagesdaten || Eltern.daten;
  return {...Eltern, zeitraum:"heute", daten:{...daten, faecher:[...daten.faecher,
    ...ELTERN_PLATZHALTER.filter(f => !daten.faecher.some(v => v.id === f.id))]}};
}

let fachVerwaltungEntwurf=null, fachVerwaltungGespeichert=null;
const fachVerwaltungNamen={mathe:'Mathematik',deutsch:'Deutsch',englisch:'Englisch',hsu:'HSU'};
function fachVerwaltungRang(id){ const i=fachVerwaltungGespeichert?.findIndex(f=>f.id===(id==="mathematik"?"mathe":id))??-1; return i<0?999:i; }
function fachVerwaltungSignatur(liste){return JSON.stringify(liste?.map(f=>[f.id,!!f.sichtbar])??null);}
async function fachVerwaltungLaden(streng=false){
  const box=document.getElementById('fachVerwaltungListe');
  const status=document.getElementById('fachVerwaltungStatus');
  const btn=document.getElementById('fachVerwaltungSpeichern');
  try {
    const r=await apiAnfrage('fachverwaltung');
    if(!Array.isArray(r.faecher)) throw Error('Backend noch nicht aktualisiert.');
    const lokal=fachVerwaltungEntwurf!==null && fachVerwaltungSignatur(fachVerwaltungEntwurf)!==fachVerwaltungSignatur(fachVerwaltungGespeichert);
    fachVerwaltungGespeichert=r.faecher;
    if(lokal || box.querySelector('.fach-gezogen') || box.inert){
      status.textContent='Serverdaten abgeglichen. Lokaler Entwurf bleibt erhalten.';
    }else{
      fachVerwaltungEntwurf=r.faecher.map(f=>({...f}));
      fachVerwaltungZeichnen(); status.textContent='';
    }
  }catch(e){status.textContent=e.message; if(!fachVerwaltungEntwurf)btn.disabled=true; if(streng)throw e;}
}
function fachVerwaltungZeichnen(){
  const box=document.getElementById('fachVerwaltungListe'); box.replaceChildren();
  const speichern=document.getElementById('fachVerwaltungSpeichern');
  fachVerwaltungEntwurf.forEach(f=>{
    const row=document.createElement('div'); row.className='fachverwaltung-zeile';
    const griff=document.createElement('button'); griff.type='button'; griff.className='fach-griff'; griff.textContent='⠿';
    griff.setAttribute('aria-label',fachVerwaltungNamen[f.id]+' verschieben (Pfeiltasten oder ziehen)');
    const name=document.createElement('strong'); name.textContent=fachVerwaltungNamen[f.id];
    const sicht=document.createElement('button'); sicht.type='button'; sicht.className='fach-sichtbar';
    sicht.textContent=f.sichtbar?'Anzeigen':'Ausblenden'; sicht.setAttribute('aria-pressed',String(f.sichtbar));
    sicht.setAttribute('aria-label',fachVerwaltungNamen[f.id]+': '+(f.sichtbar?'sichtbar':'ausgeblendet'));
    sicht.disabled=f.sichtbar&&fachVerwaltungEntwurf.filter(x=>x.sichtbar).length===1;
    sicht.onclick=()=>{f.sichtbar=!f.sichtbar;fachVerwaltungZeichnen();};
    let pointer=null, original=null;
    griff.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||pointer!==null)return;
      e.preventDefault(); pointer=e.pointerId; original=fachVerwaltungEntwurf.slice();
      griff.setPointerCapture(pointer); row.classList.add('fach-gezogen'); speichern.disabled=true;
    });
    griff.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      const rows=Array.from(box.children); const from=rows.indexOf(row);
      let to=from;
      for(let i=0;i<rows.length;i++){
        if(i===from)continue;
        const r=rows[i].getBoundingClientRect(); const mid=r.top+r.height/2;
        if(i<from&&e.clientY<mid){to=i;break;}
        if(i>from&&e.clientY>mid)to=i;
      }
      if(to===from)return;
      fachVerwaltungEntwurf.splice(from,1); fachVerwaltungEntwurf.splice(to,0,f);
      // Keep the captured grip mounted: move siblings around the dragged row.
      if(to<from){for(let i=from-1;i>=to;i--)box.insertBefore(rows[i],row.nextSibling);}
      else {for(let i=from+1;i<=to;i++)box.insertBefore(rows[i],row);}
    });
    function ende(e,abbruch){
      if(e.pointerId!==pointer)return;
      const id=pointer; pointer=null;
      if(griff.hasPointerCapture(id))griff.releasePointerCapture(id);
      if(abbruch)fachVerwaltungEntwurf=original;
      fachVerwaltungZeichnen();
    }
    griff.addEventListener('pointerup',e=>ende(e,false));
    griff.addEventListener('pointercancel',e=>ende(e,true));
    griff.addEventListener('lostpointercapture',e=>ende(e,true));
    griff.addEventListener('keydown',e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();const i=fachVerwaltungEntwurf.indexOf(f),j=i+(e.key==='ArrowUp'?-1:1);
      if(j<0||j>=fachVerwaltungEntwurf.length)return;
      fachVerwaltungEntwurf.splice(i,1);fachVerwaltungEntwurf.splice(j,0,f);fachVerwaltungZeichnen();box.children[j].firstElementChild.focus();
    });
    row.append(griff,name,sicht);box.append(row);
  });
  speichern.disabled=false;
}
document.addEventListener('DOMContentLoaded',()=>{
  const btn=document.getElementById('fachVerwaltungSpeichern'); btn.disabled=true;
  btn.onclick=async()=>{btn.disabled=true;const box=document.getElementById('fachVerwaltungListe');box.inert=true;const status=document.getElementById('fachVerwaltungStatus');try{const r=await apiAnfrage('fachverwaltung','POST',{faecher:fachVerwaltungEntwurf});fachVerwaltungGespeichert=r.faecher;fachVerwaltungEntwurf=r.faecher.map(f=>({...f}));fachVerwaltungZeichnen();fachKachelnAnzeigen($('fachKacheln'),elternKachelZustand());status.textContent='Gespeichert.';}catch(e){status.textContent=e.message;}finally{box.inert=false;btn.disabled=false;}};
});
