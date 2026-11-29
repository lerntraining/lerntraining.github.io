
/* =========================================
   LERNTRAINER – ELTERNZENTRALE 1.5
   ========================================= */

"use strict";

const ELTERN_API =
  "https://script.google.com/macros/s/AKfycbx6F3oZPn5pFdMUbZvpFOuTuvMVMVS3vMbRLn0aKB-14H-r84Iw1GNd3iaMJr-p3_IE/exec";

const ELTERN_VERSION = "1.5";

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
  geaendert: false

};

const $ = id => document.getElementById(id);


/* =========================================
   EINSTELLUNGSDEFINITIONEN
   ========================================= */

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


/* =========================================
   HILFSFUNKTIONEN
   ========================================= */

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


/* =========================================
   ERSCHEINUNGSBILD
   ========================================= */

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

  const verwaltung = $("verwaltungsseite");

  verwaltung.insertBefore(
    karte,
    verwaltung.children[1] || null
  );

  designSetzen(
    speicherLesen(STORAGE.design) || "dark",
    false
  );
  inaktivitaetsreglerEinrichten(karte);
}
function inaktivitaetsreglerEinrichten(designKarte) {

  const karte = elementErstellen(
    "article",
    "karte"
  );

  karte.appendChild(
    elementErstellen(
      "h2",
      "",
      "Zeiterfassung"
    )
  );

  const zeile = elementErstellen(
    "div",
    "einstellung-kopf"
  );

  const name = elementErstellen(
    "label",
    "einstellung-name",
    "Inaktivitätsgrenze"
  );

  name.htmlFor = "inaktivitaetsregler";

  const anzeige = elementErstellen(
    "span",
    "einstellung-wert",
    "5 Min."
  );

  zeile.appendChild(name);
  zeile.appendChild(anzeige);

  karte.appendChild(zeile);

  const regler = document.createElement("input");

  regler.type = "range";
  regler.id = "inaktivitaetsregler";
  regler.min = "1";
  regler.max = "15";
  regler.step = "1";
  regler.value = "5";
  regler.style.width = "100%";
  regler.disabled = true;

  karte.appendChild(regler);

  const grenzen = elementErstellen(
    "div",
    "einstellung-grenzen"
  );

  grenzen.appendChild(
    elementErstellen("span", "", "1 Min.")
  );

  grenzen.appendChild(
    elementErstellen("span", "", "15 Min.")
  );

  karte.appendChild(grenzen);

  const hinweis = elementErstellen(
    "p",
    "einstellung-beschreibung",
    ""
  );

  karte.appendChild(hinweis);

  const speichern = elementErstellen(
    "button",
    "",
    "Einstellung speichern"
  );

  speichern.type = "button";
  speichern.disabled = true;

  karte.appendChild(speichern);

  const meldung = elementErstellen(
    "p",
    "meldung",
    ""
  );

  karte.appendChild(meldung);

  let gespeicherterWert = null;
  let speichert = false;

  function anzeigeAktualisieren() {

    anzeige.textContent =
      regler.value + " Min.";

    hinweis.textContent =
      "Nach " + regler.value +
      " Minuten ohne Interaktion wird " +
      "die Inaktivitätszeit rückwirkend " +
      "aus der Statistik entfernt. " +
      "Ein laufendes Training wird " +
      "automatisch pausiert.";

    speichern.disabled =
      speichert ||
      Eltern.beschaeftigt ||
      gespeicherterWert === null ||
      Number(regler.value) ===
        gespeicherterWert;

  }

  regler.addEventListener(
    "input",
    anzeigeAktualisieren
  );

  function wertAktualisieren() {

    if (speichert) return;

    const wert = Number(
      Eltern.daten?.einstellungen
        ?.Inaktivitaetsgrenze
    );

    if (
      !Number.isInteger(wert) ||
      wert < 1 ||
      wert > 15
    ) {

      regler.disabled = true;
      speichern.disabled = true;
      gespeicherterWert = null;

      return;

    }

    if (wert !== gespeicherterWert) {

      gespeicherterWert = wert;
      regler.value = String(wert);

    }

    regler.disabled =
      Eltern.beschaeftigt;

    anzeigeAktualisieren();

  }

  speichern.addEventListener(
    "click",
    async () => {

      if (
        speichert ||
        Eltern.beschaeftigt ||
        !Eltern.schluessel
      ) return;

      const wert = Number(regler.value);

      if (
        !Number.isInteger(wert) ||
        wert < 1 ||
        wert > 15
      ) return;

      speichert = true;
      Eltern.beschaeftigt = true;

      regler.disabled = true;
      speichern.disabled = true;

      meldung.className = "meldung hinweis";

      meldung.textContent =
        "Einstellung wird gespeichert ...";

      try {

        const antwort = await apiAnfrage(

          "eltern_einstellungen",

          "POST",

          {
            Inaktivitaetsgrenze: wert
          }

        );

        if (antwort.status !== "OK") {

          throw new Error(
            antwort.meldung ||
            "Speicherung fehlgeschlagen."
          );

        }

        gespeicherterWert = wert;

        Eltern.daten.einstellungen
          .Inaktivitaetsgrenze = wert;

        meldung.className =
          "meldung erfolg";

        meldung.textContent =
          "Gespeichert: " + wert +
          " Minuten. Gilt für alle Lerngeräte.";

      } catch (fehler) {

        meldung.className =
          "meldung fehler";

        meldung.textContent =
          fehler.message;

      } finally {

        speichert = false;
        Eltern.beschaeftigt = false;

        wertAktualisieren();

      }

    }
  );

  designKarte.insertAdjacentElement(
    "afterend",
    karte
  );

  const beobachter = new MutationObserver(
    wertAktualisieren
  );

  beobachter.observe(
    $("verwaltungsseite"),
    {
      attributes: true,
      attributeFilter: ["hidden"]
    }
  );

  $("verwaltungButton").addEventListener(
    "click",
    () => setTimeout(
      wertAktualisieren,
      0
    )
  );

  anzeigeAktualisieren();

}

/* =========================================
   BACKEND-KOMMUNIKATION
   ========================================= */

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
      Eltern.zeitraum
    );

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


/* =========================================
   DASHBOARD-DATEN LADEN
   ========================================= */

async function dashboardAbrufen() {

  const daten = await apiAnfrage(
    "eltern_dashboard"
  );

  if (daten.version !== ELTERN_VERSION) {

    throw new Error(
      "Das Eltern-Backend 1.5 ist noch nicht verfügbar."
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

  Eltern.daten = daten;

  return daten;

}

async function dashboardLaden() {

  if (Eltern.beschaeftigt) return;

  Eltern.beschaeftigt = true;

  $("ladeAnzeige").hidden = false;
  $("aktualisierenButton").disabled = true;

  meldung("appMeldung", "");

  try {

    await dashboardAbrufen();

    allesAnzeigen();

    return true;

  } catch (fehler) {

    if (fehler.zugangVerweigert) {

      abmelden(true);

      meldung(
        "loginMeldung",
        fehler.message,
        "fehler"
      );

    } else {

      meldung(
        "appMeldung",
        fehler.message,
        "fehler"
      );

    }

    return false;

  } finally {

    Eltern.beschaeftigt = false;

    $("ladeAnzeige").hidden = true;
    $("aktualisierenButton").disabled = false;

  }

}


/* =========================================
   ANMELDUNG
   ========================================= */

async function anmelden(
  schluessel,
  merken = false
) {

  if (Eltern.beschaeftigt) return;

  Eltern.beschaeftigt = true;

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

    if (fehler.zugangVerweigert) {

      speicherLoeschen(STORAGE.zugang);

    }

    meldung(
      "loginMeldung",
      fehler.message,
      "fehler"
    );

  } finally {

    Eltern.beschaeftigt = false;

    $("loginButton").disabled = false;

    textSetzen(
      "loginButton",
      "Anmelden"
    );

  }

}

function abmelden(erzwungen = false) {

  if (
    !erzwungen &&
    !aenderungenVerwerfen()
  ) return;

  speicherLoeschen(STORAGE.zugang);

  Eltern.schluessel = "";
  Eltern.daten = null;
  Eltern.geaendert = false;
  Eltern.zeitraum = "heute";
  Eltern.fachansicht = "statistik";

  $("elternApp").hidden = true;
  $("anmeldung").hidden = false;

  $("elternSchluessel").value = "";
  $("zugangMerken").checked = false;

  meldung("loginMeldung", "");
  meldung("appMeldung", "");
  meldung("speicherMeldung", "");

  // Das Erscheinungsbild bleibt erhalten.

}


/* =========================================
   NAVIGATION
   ========================================= */

function aenderungenVerwerfen() {

  if (!Eltern.geaendert) return true;

  const ok = window.confirm(
    "Nicht gespeicherte Änderungen verwerfen?"
  );

  if (ok) {

    Eltern.geaendert = false;

    einstellungenAnzeigen();

  }

  return ok;

}

function seiteAnzeigen(
  seite,
  erzwungen = false
) {

  if (
    !erzwungen &&
    !aenderungenVerwerfen()
  ) return;

  Eltern.seite = seite;

  [
    "startseite",
    "fachseite",
    "verwaltungsseite"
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

  } else {

    textSetzen(
      "seitenTitel",
      "Verwaltung"
    );

  }

  window.scrollTo(0, 0);

}

function aktuellesFach() {

  return Eltern.daten?.faecher.find(
    fach => fach.id === Eltern.fach
  );

}

function fachOeffnen(id) {

  if (!aenderungenVerwerfen()) return;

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

function fachansichtAnzeigen(
  ansicht,
  erzwungen = false
) {

  if (
    !erzwungen &&
    !aenderungenVerwerfen()
  ) return;

  Eltern.fachansicht = ansicht;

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


/* =========================================
   ZEITRAUMAUSWAHL
   ========================================= */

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

  if (zeitraum === Eltern.zeitraum) return;

  if (!aenderungenVerwerfen()) return;

  const vorher = Eltern.zeitraum;

  Eltern.zeitraum = zeitraum;

  zeitraumButtonsAktualisieren();

  const ok = await dashboardLaden();

  if (!ok) {

    Eltern.zeitraum = vorher;

    zeitraumButtonsAktualisieren();

  }

}


/* =========================================
   STATISTIKBALKEN ERZEUGEN
   ========================================= */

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


/* =========================================
   STARTSEITE – ZEITDASHBOARD
   ========================================= */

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

  });

}


/* =========================================
   STARTSEITE – FACHKACHELN
   ========================================= */

function fachKachelnAnzeigen() {

  const container = $("fachKacheln");

  container.replaceChildren();

  const faecher = Eltern.daten.faecher;

  textSetzen(
    "fachAnzahl",
    faecher.length +
      (faecher.length === 1
        ? " Schulfach"
        : " Schulfächer")
  );

  faecher.forEach(fach => {

    const button = elementErstellen(
      "button",
      "fach-kachel"
    );

    button.type = "button";

    const bild = elementErstellen(
      "img"
    );

    bild.src = fach.bild;
    bild.alt = "";

    const zeit =
      Eltern.daten.zeiten.faecher.find(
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

    button.appendChild(
      elementErstellen(
        "div",
        "fach-status",
        "Statistik und Einstellungen"
      )
    );

    button.addEventListener(
      "click",
      () => fachOeffnen(fach.id)
    );

    container.appendChild(button);

  });

}


/* =========================================
   FACHANSICHT
   ========================================= */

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

  if (fach.id === "mathematik") {

    matheStatistikAnzeigen();

    schwaechenAnzeigen();

    if (!Eltern.geaendert) {

      einstellungenAnzeigen();

    }

  }

}


/* =========================================
   MATHEMATIK – LEISTUNGSSTATISTIK
   ========================================= */

function matheStatistikAnzeigen() {

  const statistik =
    Eltern.daten.mathematik || {};

  const stand = Eltern.daten.stand;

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

}


/* =========================================
   SCHWÄCHENANALYSE
   ========================================= */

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


/* =========================================
   EINSTELLUNGEN ERZEUGEN
   ========================================= */

function einstellungenAnzeigen() {

  if (!Eltern.daten) return;

  const config =
    Eltern.daten.einstellungen;

  const regeln =
    Eltern.daten.regeln;

  [
    "Tagestraining",
    "Ueben",
    "Rechenarten",
    "Zahlenraeume",
    "Gold",
    "Gewichtung"
  ].forEach(gruppe => {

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

      const kopf = elementErstellen(
        "div",
        "einstellung-kopf"
      );

      kopf.appendChild(label);

      input.min = regel[0];
      input.max = regel[1];
      input.step = 1;
      input.required = true;
      input.value = config[def.key];

      if (def.typ === "regler") {

        input.type = "range";

        const anzeige = elementErstellen(
          "span",
          "einstellung-wert",
          input.value + " %"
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
            regel[0] + " %"
          )
        );

        grenzen.appendChild(
          elementErstellen(
            "span",
            "",
            regel[1] + " %"
          )
        );

        eintrag.appendChild(grenzen);

        input.addEventListener(
          "input",
          () => {

            anzeige.textContent =
              input.value + " %";

          }
        );

      } else {

        input.type = "number";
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

        Eltern.geaendert = true;

        gewichtungAktualisieren();

        meldung(
          "speicherMeldung",
          "Nicht gespeicherte Änderungen",
          "hinweis"
        );

      }
    );

    container.appendChild(eintrag);

  });

  gewichtungAktualisieren();

}


/* =========================================
   GEWICHTUNG PRÜFEN
   ========================================= */

function gewichtungAktualisieren() {

  const keys = [

    "Gewicht_Fehlerquote",
    "Gewicht_Versuche",
    "Gewicht_Rechenzeit",
    "Gewicht_RichtigInFolge"

  ];

  const summe = keys.reduce(
    (gesamt, key) =>
      gesamt + zahl(
        $("config_" + key)?.value
      ),
    0
  );

  const element = $("gewichtungSumme");

  element.textContent = summe + " %";

  element.className =
    summe === 100
      ? "gewichtung-ok"
      : "gewichtung-fehler";

  $("speichernButton").disabled =
    summe !== 100 ||
    Eltern.beschaeftigt;

  return summe;

}


/* =========================================
   EINSTELLUNGEN LESEN UND VALIDIEREN
   ========================================= */

function einstellungenLesen() {

  const daten = {};

  const regeln = Eltern.daten.regeln;

  EINSTELLUNGEN.forEach(def => {

    const input = $(
      "config_" + def.key
    );

    if (def.typ === "schalter") {

      daten[def.key] = input.checked;

    } else {

      const wert = Number(input.value);

      const regel = regeln[def.key];

      if (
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

  return daten;

}


/* =========================================
   EINSTELLUNGEN SPEICHERN
   ========================================= */

async function einstellungenSpeichern() {

  if (Eltern.beschaeftigt) return;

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

  Eltern.beschaeftigt = true;

  $("speichernButton").disabled = true;
  $("verwerfenButton").disabled = true;
  $("aktualisierenButton").disabled = true;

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

    Eltern.daten.einstellungen =
      antwort.einstellungen || daten;

    Eltern.geaendert = false;

    await dashboardAbrufen();

    allesAnzeigen();

    meldung(
      "speicherMeldung",
      "Einstellungen erfolgreich gespeichert. Änderungen werden beim nächsten Training übernommen. Ein bereits begonnenes Tagesziel bleibt bestehen.",
      "erfolg"
    );

  } catch (fehler) {

    if (fehler.zugangVerweigert) {

      abmelden(true);

      meldung(
        "loginMeldung",
        fehler.message,
        "fehler"
      );

    } else {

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

    Eltern.beschaeftigt = false;

    inputs.forEach(input => {

      input.disabled = false;

    });

    $("verwerfenButton").disabled = false;
    $("aktualisierenButton").disabled = false;

    textSetzen(
      "speichernButton",
      "Einstellungen speichern"
    );

    gewichtungAktualisieren();

  }

}


/* =========================================
   ALLGEMEINE VERWALTUNG
   ========================================= */

function verwaltungAnzeigen() {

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

}


/* =========================================
   ALLE ANZEIGEN AKTUALISIEREN
   ========================================= */

function allesAnzeigen() {

  if (!Eltern.daten) return;

  zeitraumButtonsAktualisieren();

  zeitdashboardAnzeigen();

  fachKachelnAnzeigen();

  fachAnzeigen();

  verwaltungAnzeigen();

}


/* =========================================
   BEDIENELEMENTE VERBINDEN
   ========================================= */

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
    () => {

      if (Eltern.beschaeftigt) return;

      if (!aenderungenVerwerfen()) return;

      dashboardLaden();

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

      if (!aenderungenVerwerfen()) return;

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

      if (Eltern.geaendert) {

        event.preventDefault();

        event.returnValue = "";

      }

    }
  );

}


/* =========================================
   APP STARTEN
   ========================================= */

function elternAppStarten() {

  designEinrichten();

  ereignisseEinrichten();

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

