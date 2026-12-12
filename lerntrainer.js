/* =========================================================
   LERNTRAINER – PROGRAMMSTEUERUNG
   VERSION 1.5.2

   INHALTSVERZEICHNIS

   01 – Konfiguration
   02 – Globale Variablen
   03 – Piratenränge
   04 – Allgemeine Hilfsfunktionen
   05 – Piratenprofil und Gold
   06 – Serverstand übernehmen
   07 – Mathematik-Menü
        07.0 – Erfolgsfarbe der Fortschrittsbalken
        07.1 – Trainingsdaten vorbereiten
        07.2 – Tagestraining
        07.3 – Freies Üben
        07.4 – Tagesmission in der Fächerübersicht
        07.4.1 – Anzeigedaten berechnen
        07.4.2 – Tagesmission darstellen
        07.4.3 – Tagesmission aktualisieren
   08 – Meldungen
   09 – Seitenverwaltung
   10 – Serverkommunikation
        10.1 – Gültigkeit der geladenen Daten prüfen
        10.2 – Tatsächliche Serveranfrage
        10.3 – Serveranfragen koordinieren
   11 – Anmeldung
        11.1 – Zeiterfassung starten
        11.2 – Zugang lokal speichern
        11.3 – Fächerübersicht anzeigen
   12 – Menüaktualisierung
   13 – Training starten
        13.1 – Serverdaten prüfen
        13.2 – Tagestraining prüfen
        13.3 – Trainingsseite öffnen
        13.4 – Trainingsmodul starten
   14 – Bestätigungsdialog
   15 – Sichtbarkeit und Hintergrund
   16 – Tageswechsel
        16.1 – Deutsches Datum ermitteln
        16.2 – Zustände der Tageswechselprüfung
        16.3 – Regelmäßige Prüfung im Menü
   17 – Physische Tastatur
   18 – Automatische Anmeldung
        18.1 – Zugangsschlüssel aus URL
        18.2 – Zugang aus lokalem Speicher
        18.3 – Zugang aus Cookie
        18.4 – Anmeldung ausführen
      19 – Programmstart
   20 – Automatische Serverkompatibilitätstests
        20.1 – Lerntrainer-Version
        20.2 – Unterstützte Serverversionen
        20.3 – Unbekannte Serverversionen
        20.4 – Ungültige Versionsangaben
        20.5 – Vollständigkeit der Serverantwort
        20.6 – Bestehende Serverkommunikation
        20.7 – Testergebnis
   21 – Automatische Tests der Tagesmissionsanzeige
        21.1 – Testvorbereitung
        21.2 – Berechnungstests
        21.3 – Darstellungstests
        21.4 – Testergebnis
   22 – INTEGRATIONSTESTS DER TAGESZIELANZEIGEN
        22.1 – Testumgebung
        22.2 – Unterschiedliche Fortschritte
        22.3 – Erreichtes Lernzeitziel
        22.4 – Erreichtes Aufgabenziel
        22.5 – Beide Tagesziele erreicht
        22.6 – Deaktiviertes Lernzeitziel
        22.7 – Unvollständige Lernzeitdaten
        22.8 – Wiederholte Aktualisierungen
        22.9 – Testergebnis
   23 – HTML-STRUKTURTESTS DER TAGESZIELANZEIGEN
        23.1 – Testumgebung
        23.2 – Gemeinsamer Tageszielcontainer
        23.3 – Eindeutige Datenattribute
        23.4 – Vollständigkeit der Anzeigeelemente
        23.5 – Fortschrittsbalken
        23.6 – Testergebnis
   24 – Tests der Fortschrittsfarben und Trainingsreihenfolge
        
      ========================================================= */


/* =========================================================
   01 – KONFIGURATION
   ========================================================= */

const LERNTRAINER_VERSION = "1.5.2";

const API =
  "https://script.google.com/macros/s/AKfycbx6F3oZPn5pFdMUbZvpFOuTuvMVMVS3vMbRLn0aKB-14H-r84Iw1GNd3iaMJr-p3_IE/exec";

const SERVER_VERSIONEN = [
  "1.4",
  "1.5",
  "1.5.1",
  "1.5.2"
];

// Gültigkeitsdauer der geladenen Einstellungen.
// 60.000 Millisekunden = 60 Sekunden.

const SERVER_CACHE_DAUER = 60000;

// Intervall zur Prüfung des Tageswechsels.

const TAGESWECHSEL_INTERVALL = 1000;


/* =========================================================
   02 – GLOBALE VARIABLEN
   ========================================================= */

// Einstellungen und Trainingsfortschritt

let einstellungen = {};
let zugang = "";
let serverStand = null;
let goldGesamt = 0;

// Programmzustände

let vorherPausiert = false;
let dialogUnterbrochen = false;
let verbindet = false;
let trainingStartet = false;
let menuAktualisiert = false;

// Serverkommunikation

let letzteServerAktualisierung = 0;
let laufendeServerAnfrage = null;
let laufenderAnfrageKey = "";

let serverDatenGueltig = false;


/* =========================================================
   03 – PIRATENRÄNGE
   ========================================================= */

const PiratenRaenge = [

  {
    name: "Schiffsjunge",
    symbol: "🛶",
    gold: 0
  },

  {
    name: "Matrose",
    symbol: "⚓",
    gold: 1000
  },

  {
    name: "Schatzjäger",
    symbol: "🗺️",
    gold: 2500
  },

  {
    name: "Steuermann",
    symbol: "⛵",
    gold: 5000
  },

  {
    name: "Kapitän",
    symbol: "🏴‍☠️",
    gold: 10000
  },

  {
    name: "Piratenlegende",
    symbol: "⚔️",
    gold: 25000
  },

  {
    name: "Piratenkönig",
    symbol: "👑",
    gold: 50000
  }

];


/* =========================================================
   04 – ALLGEMEINE HILFSFUNKTIONEN
   ========================================================= */

function textSetzen(id, text) {

  const feld = document.getElementById(id);

  if (feld) {
    feld.textContent = text;
  }

}


function seiteSichtbar(id) {

  const seite = document.getElementById(id);

  return Boolean(seite && !seite.hidden);

}


function imMenue() {

  return (
    seiteSichtbar("faecherseite") ||
    seiteSichtbar("startseite")
  );

}


function prozentBerechnen(wert, maximum) {

  if (maximum <= 0) return 0;

  return Math.min(
    100,
    Math.max(0, wert / maximum * 100)
  );

}


/* =========================================================
   05 – PIRATENPROFIL UND GOLD
   ========================================================= */

function piratenProfilAktualisieren() {

  let rangIndex = 0;

  PiratenRaenge.forEach((rang, index) => {

    if (goldGesamt >= rang.gold) {
      rangIndex = index;
    }

  });

  const rang = PiratenRaenge[rangIndex];

  const naechster =
    PiratenRaenge[rangIndex + 1];

  const goldText =
    goldGesamt.toLocaleString("de-DE");


  // Goldbestand anzeigen

  textSetzen("goldStand", goldText);

  textSetzen("matheGoldStand", goldText);


  // Aktuellen Rang anzeigen

  textSetzen(
    "rangSymbol",
    rang.symbol
  );

  textSetzen(
    "piratenRang",
    "Rang " + (rangIndex + 1) +
    " – " + rang.name
  );


  // Fortschritt zum nächsten Rang

  if (naechster) {

    const fortschritt =
      goldGesamt - rang.gold;

    const benoetigt =
      naechster.gold - rang.gold;

    const prozent =
      prozentBerechnen(
        fortschritt,
        benoetigt
      );

    document.getElementById("rangBalken")
      .style.width = prozent + "%";

    textSetzen(
      "naechsterRang",
      "Nächster Rang: " + naechster.name
    );

    textSetzen(
      "rangFortschritt",
      goldText + " / " +
      naechster.gold.toLocaleString("de-DE")
    );

  } else {

    document.getElementById("rangBalken")
      .style.width = "100%";

    textSetzen(
      "naechsterRang",
      "Höchster Rang erreicht!"
    );

    textSetzen(
      "rangFortschritt",
      "100 %"
    );

  }

}


/* =========================================================
   06 – SERVERSTAND ÜBERNEHMEN
   ========================================================= */

// Wird auch von training.js aufgerufen,
// sobald eine Antwort gespeichert wurde.

function serverStandAktualisieren(stand) {

  if (!stand) return;

  serverStand = stand;

  goldGesamt =
    Number(stand.goldGesamt) || 0;

  piratenProfilAktualisieren();

  matheMenuAktualisieren();

}



/* =========================================================
   07 – MATHEMATIK-MENÜ
   ========================================================= */

// 07.0 – Erfolgsfarbe der Fortschrittsbalken
function missionsBalkenErfolgSetzen(balken, erreicht) {
  balken.classList.toggle("erreicht", erreicht === true);
}

function matheMenuAktualisieren() {

  if (!serverStand) return;


  // -------------------------------------------------------
  // 07.1 – Trainingsdaten vorbereiten
  // -------------------------------------------------------

  const ziel = Math.max(
    1,
    Number(serverStand.tagesziel) || 30
  );

  const fortschritt =
    Number(serverStand.tagesfortschritt) || 0;

  const abgeschlossen =
    serverStand.tageszielAbgeschlossen === true;

  const uebungsziel = Math.max(
    1,
    Number(serverStand.uebungsziel) || 25
  );

  const uebungsfortschritt =
    Number(serverStand.uebungsfortschritt) || 0;

  const bonus =
    Number(serverStand.uebungsbonus) || 0;

  const neuerTag =
    serverStand.datum !== deutscherTrainingstag();

  const tagesSperre =
    Training.tagestrainingGesperrt();


  // -------------------------------------------------------
  // 07.2 – Tagestraining
  // -------------------------------------------------------

  textSetzen(
    "menuTagesZahl",
    fortschritt + " / " + ziel
  );

  document.getElementById("menuTagesBalken")
    .style.width =
      prozentBerechnen(
        fortschritt,
        ziel
      ) + "%";

  missionsBalkenErfolgSetzen(
    document.getElementById("menuTagesBalken"),
    abgeschlossen && !neuerTag
  );

  const tagesTaste =
    document.getElementById("tagesTaste");

  const uebungsTaste =
    document.getElementById("uebungsTaste");


  // Tagestraining während der letzten Minute
  // sowie bei einem noch nicht geladenen
  // neuen Trainingstag sperren.

  tagesTaste.disabled =

    trainingStartet ||

    tagesSperre ||

    neuerTag ||

    abgeschlossen;

  uebungsTaste.disabled =
    trainingStartet;

  tagesTaste.classList.toggle(

    "erledigt",

    abgeschlossen &&
    !neuerTag &&
    !tagesSperre

  );


  // Startsperre von 23:59 bis 00:00 Uhr

  if (tagesSperre) {

    textSetzen(
      "tagesTasteText",
      "🔒 Tagestraining beendet"
    );

    textSetzen(
      "zieltext",
      "Ab 00:00 Uhr verfügbar"
    );

    textSetzen(
      "menuTagesHinweis",
      "Dein neuer Trainingstag beginnt um Mitternacht."
    );

    textSetzen(
      "tagesBelohnung",
      "Eine neue Mission wartet auf dich!"
    );

    textSetzen(
      "fachStatus",
      "Neue Tagesmission ab 00:00 Uhr"
    );


  // Neuer Trainingstag wird geladen

  } else if (neuerTag) {

    textSetzen(
      "menuTagesZahl",
      "– / " + ziel
    );

    document.getElementById("menuTagesBalken")
      .style.width = "0%";

    textSetzen(
      "tagesTasteText",
      "⏳ Tagestraining wird geladen"
    );

    textSetzen(
      "zieltext",
      "Neue Tagesmission"
    );

    textSetzen(
      "menuTagesHinweis",
      "Ein neues Abenteuer wartet!"
    );

    textSetzen(
      "tagesBelohnung",
      "Deine Mission wird aktualisiert."
    );

    textSetzen(
      "fachStatus",
      "Eine neue Tagesmission wartet!"
    );


  // Tagesziel bereits erreicht

  } else if (abgeschlossen) {

    textSetzen(
      "tagesTasteText",
      "✓ Tagestraining geschafft!"
    );

    textSetzen(
      "zieltext",
      fortschritt + " von " +
      ziel + " Aufgaben gelöst"
    );

    textSetzen(
      "menuTagesHinweis",
      "Deine heutige Mission ist erfüllt!"
    );

    textSetzen(
      "tagesBelohnung",
      "Morgen wartet eine neue Mission!"
    );

    textSetzen(
      "fachStatus",
      "Tagesmission geschafft! ✓"
    );


  // Normales Tagestraining

  } else {

    textSetzen(
      "tagesTasteText",

      fortschritt > 0
        ? "▶ Training fortsetzen"
        : "🎯 Tagestraining"
    );

    textSetzen(
      "zieltext",
      ziel + " Aufgaben"
    );

    textSetzen(
      "menuTagesHinweis",
      "Noch " +
      Math.max(0, ziel - fortschritt) +
      " Aufgaben bis zum Tagesziel"
    );

    const tagesbonus =
      einstellungen.Gold_Tagesziel === undefined

        ? 50

        : Math.max(
            0,
            Number(
              einstellungen.Gold_Tagesziel
            ) || 0
          );

    textSetzen(
      "tagesBelohnung",
      "+" + tagesbonus +
      " Gold für das Tagesziel"
    );

    textSetzen(
      "fachStatus",
      "Tagesmission: " +
      fortschritt + " / " + ziel
    );

  }


  // -------------------------------------------------------
  // 07.3 – Freies Üben
  // -------------------------------------------------------

  textSetzen(
    "menuUebungsZahl",
    uebungsfortschritt + " / " +
    uebungsziel
  );

  document.getElementById("menuUebungsBalken")
    .style.width =
      prozentBerechnen(
        uebungsfortschritt,
        uebungsziel
      ) + "%";

  textSetzen(
    "menuUebungsHinweis",
    "Noch " +
    Math.max(
      0,
      uebungsziel - uebungsfortschritt
    ) +
    " Aufgaben für " +
    bonus + " Gold!"
  );

    textSetzen(
    "uebungsBelohnung",
    uebungsziel +
    " Aufgaben = " +
    bonus + " Gold"
  );


  // Tagesmission in der Fächerübersicht
  // mit dem aktuellen Serverstand aktualisieren.

  fachTagesmissionAktualisieren(
    serverStand,
    neuerTag,
    tagesSperre
  );

}



/* =========================================================
   07.4 – TAGESMISSION IN DER FÄCHERÜBERSICHT
   Version 1.5.2
   ========================================================= */


/* ---------------------------------------------------------
   07.4.1 – Anzeigedaten berechnen
   --------------------------------------------------------- */

function fachTagesmissionDaten(
  stand,
  neuerTag = false,
  tagesSperre = false
) {

  // Ohne gültige Serverdaten darf kein
  // Tagesfortschritt angezeigt werden.

  if (!stand) {

    return {

      sichtbar: false,
      wert: "–",
      prozent: 0,
      erreicht: false,
      hinweis: "Tagesmission wird geladen …"

    };

  }


  // Tagesziel und Fortschritt überprüfen.

  const ziel =
    Number(stand.tagesziel);

  const fortschritt =
    Number(stand.tagesfortschritt);


  if (

    !Number.isSafeInteger(ziel) ||

    ziel < 1 ||

    !Number.isSafeInteger(fortschritt) ||

    fortschritt < 0 ||

    stand.tagesfortschritt === null ||

    stand.tagesfortschritt === ""

  ) {

    return {

      sichtbar: false,
      wert: "–",
      prozent: 0,
      erreicht: false,
      hinweis: "Tagesmission wird geladen …"

    };

  }


  // Nach Mitternacht keine Fortschritte
  // des vorherigen Trainingstags anzeigen.

  if (neuerTag) {

    return {

      sichtbar: true,
      wert: "– / " + ziel,
      prozent: 0,
      erreicht: false,
      hinweis: "Neue Tagesmission wird geladen …"

    };

  }


  // Fortschritt auf maximal 100 Prozent
  // begrenzen.
  //
  // Der tatsächliche Aufgabenstand bleibt
  // erhalten, auch wenn das Tagesziel
  // nachträglich reduziert wurde.

  const prozent = Math.max(

    0,

    Math.min(
      100,
      fortschritt / ziel * 100
    )

  );


  const erreicht =

    stand.tageszielAbgeschlossen === true;


  const rest = Math.max(

    0,

    ziel - fortschritt

  );


  let hinweis;

  if (erreicht) {

    hinweis = "✓ Tagesziel erreicht";

  } else if (tagesSperre) {

    hinweis = "Neue Tagesmission ab 00:00 Uhr";

  } else if (rest === 1) {

    hinweis = "Noch 1 Aufgabe";

  } else {

    hinweis = "Noch " + rest + " Aufgaben";

  }


  return {

    sichtbar: true,

    wert:
      fortschritt + " / " + ziel,

    prozent: prozent,

    erreicht: erreicht,

    hinweis: hinweis

  };

}



/* ---------------------------------------------------------
   07.4.2 – Tagesmission darstellen
   --------------------------------------------------------- */

function fachTagesmissionDarstellen(

  daten,

  dokument = document

) {

  const basis =
    "fachTagesmissionMathematik";


  const container =
    dokument.getElementById(basis);

  const wert =
    dokument.getElementById(basis + "Wert");

  const balken =
    dokument.getElementById(basis + "Balken");

  const fuellung =
    dokument.getElementById(basis + "Fuellung");

  const hinweis =
    dokument.getElementById(basis + "Hinweis");


  // Bei fehlenden HTML-Elementen darf
  // die übrige App nicht beeinträchtigt werden.

  if (

    !container ||

    !wert ||

    !balken ||

    !fuellung ||

    !hinweis ||

    !daten

  ) {

    return false;

  }


  // Zahlenwert und Zielstatus.

  wert.textContent =
    daten.wert;

  hinweis.textContent =
    daten.hinweis;


  // Fortschrittsbalken.

  fuellung.style.width =
    daten.prozent + "%";

  balken.setAttribute(

    "aria-valuenow",

    String(daten.prozent)

  );


  // Grünes Design bei erreichtem Ziel.

  container.classList.toggle(

    "erreicht",

    daten.erreicht === true

  );


  // Anzeige erst nach vollständiger
  // Aktualisierung sichtbar machen.

  balken.hidden =
    !daten.sichtbar;

  container.hidden =
    !daten.sichtbar;


  return true;

}



/* ---------------------------------------------------------
   07.4.3 – Tagesmission aktualisieren
   --------------------------------------------------------- */

function fachTagesmissionAktualisieren(

  stand,

  neuerTag = false,

  tagesSperre = false

) {

  const daten =
    fachTagesmissionDaten(

      stand,

      neuerTag,

      tagesSperre

    );


  return fachTagesmissionDarstellen(
    daten
  );

}



/* =========================================================
   08 – MELDUNGEN
   ========================================================= */


/* =========================================================
   08 – MELDUNGEN
   ========================================================= */

function meldung(text, farbe) {

  const feld =
    document.getElementById("meldung");

  feld.textContent = text;

  feld.style.color =
    farbe || "#203050";

  feld.hidden = !text;

}


/* =========================================================
   09 – SEITENVERWALTUNG
   ========================================================= */

function seiteAnzeigen(name) {

  const seiten = [

    "anmeldung",
    "faecherseite",
    "fach-deutsch",
    "fach-englisch",
    "fach-hsu",
    "startseite",
    "trainingsseite",
    "pausenseite",
    "abschlussseite"

  ];

  seiten.forEach(id => {

    document.getElementById(id).hidden =
      id !== name;

  });

  document.getElementById("beendenDialog")
    .hidden = true;


  // Zeiterfassung aktualisieren

  if (Zeitmessung.aktiv) {

    if (name === "faecherseite" || name.startsWith("fach-")) {

      Zeitmessung.menue();

    } else if (
      name === "startseite" ||
      name === "abschlussseite"
    ) {

      Zeitmessung.menue("mathematik");

    } else if (name === "anmeldung") {

      Zeitmessung.unterbrechen();

    }

  }

  window.scrollTo(0, 0);

}


function anmeldungAnzeigen() {

  seiteAnzeigen("anmeldung");

}


function zurFaecherseite() {

  meldung("");

  piratenProfilAktualisieren();

  matheMenuAktualisieren();

  seiteAnzeigen("faecherseite");

  // Aktualisierung erfolgt im Hintergrund,
  // sofern die Daten nicht mehr aktuell sind.

  menuStandLaden();

}


function fachOeffnen(fach) {

  if (fach === "mathe") {

    zurStartseite();

  } else if (["deutsch", "englisch", "hsu"].includes(fach)) {
    seiteAnzeigen("fach-" + fach);
  }

}


function zurStartseite() {

  meldung("");

  matheMenuAktualisieren();

  seiteAnzeigen("startseite");

  menuStandLaden();

}


/* =========================================================
   10 – SERVERKOMMUNIKATION
   ========================================================= */


// ---------------------------------------------------------
// 10.1 – Gültigkeit der geladenen Daten prüfen
// ---------------------------------------------------------

function serverDatenAktuell() {

  if (
    !serverDatenGueltig ||
    !serverStand ||
    !letzteServerAktualisierung
  ) {

    return false;

  }

  if (
    serverStand.datum !==
    deutscherTrainingstag()
  ) {

    return false;

  }

  const alter =
    Date.now() - letzteServerAktualisierung;

  return (
    alter >= 0 &&
    alter < SERVER_CACHE_DAUER
  );

}


// ---------------------------------------------------------
// 10.2 – Tatsächliche Serveranfrage
// ---------------------------------------------------------

async function serverAnfrageAusfuehren(key) {

  const startzeit = performance.now();

  console.log(
    "[Server] Daten werden geladen."
  );

  const antwort = await fetch(

    API +
    "?schluessel=" +
    encodeURIComponent(key) +
    "&zeit=" +
    Date.now(),

    {
      cache: "no-store"
    }

  );

  if (!antwort.ok) {

    throw new Error(
      "Server nicht erreichbar."
    );

  }

  const daten = await antwort.json();

  if (daten.status === "VERWEIGERT") {

    throw new Error(
      "Zugangsschlüssel ungültig."
    );

  }

  if (daten.status !== "OK") {

    throw new Error(
      daten.meldung ||
      "Serverfehler."
    );

  }

  if (
    !SERVER_VERSIONEN.includes(daten.version) ||
    !daten.stand ||
    !daten.stand.datum
  ) {

    throw new Error(
      "Die Serverversion ist nicht kompatibel."
    );

  }


  fachListeAnwenden(daten.fachverwaltung);

  // Einstellungen übernehmen

  einstellungen =
    daten.einstellungen || {};

  if (Zeitmessung.aktiv) {

    Zeitmessung.inaktivitaetsgrenzeSetzen(

      einstellungen.Inaktivitaetsgrenze ?? 5

    );

  }


  // Zeitpunkt der vollständigen
  // Serveraktualisierung speichern.

  letzteServerAktualisierung = Date.now();

  serverDatenGueltig = true;

  lernzeitServerdatenUebernehmen(daten);

  serverStandAktualisieren(daten.stand);

  console.log(

    "[Server] Aktualisierung abgeschlossen: " +

    Math.round(
      performance.now() - startzeit
    ) +

    " ms"

  );

  return daten;

}


// ---------------------------------------------------------
// 10.3 – Serveranfragen koordinieren
// ---------------------------------------------------------

async function serverDatenLaden(
  key,
  erzwingen = false
) {

  if (!key) {

    throw new Error(
      "Kein Zugangsschlüssel vorhanden."
    );

  }


  // Bereits laufende Anfrage mit demselben
  // Zugangsschlüssel gemeinsam verwenden.

  if (laufendeServerAnfrage) {

    if (laufenderAnfrageKey === key) {

      console.log(
        "[Server] Laufende Anfrage wird verwendet."
      );

      return laufendeServerAnfrage;

    }

    throw new Error(
      "Eine andere Anmeldung wird verarbeitet."
    );

  }


  // Aktuelle Daten aus dem Arbeitsspeicher
  // verwenden, sofern kein neuer Abruf
  // ausdrücklich erforderlich ist.

  if (
    !erzwingen &&
    key === zugang &&
    serverDatenAktuell()
  ) {

    console.log(
      "[Server] Aktuelle Daten aus Arbeitsspeicher."
    );

    return {

      status: "OK",

      einstellungen: einstellungen,

      stand: serverStand

    };

  }


  // Neue Anfrage starten

  laufenderAnfrageKey = key;

  laufendeServerAnfrage =
    serverAnfrageAusfuehren(key);

  try {

    return await laufendeServerAnfrage;

  } catch (fehler) {

    serverDatenGueltig = false;

    throw fehler;

  } finally {

    laufendeServerAnfrage = null;

    laufenderAnfrageKey = "";

  }

}


/* =========================================================
   11 – ANMELDUNG
   ========================================================= */

async function verbinden(gespeichert) {

  if (verbindet) return;

  const key = gespeichert ||

    document.getElementById("schluessel")
      .value.trim();

  if (!key) {

    anmeldungAnzeigen();

    meldung(
      "Bitte Zugangsschlüssel eingeben."
    );

    return;

  }

  verbindet = true;

  meldung(
    "Verbindung wird geprüft..."
  );

  try {

    // Bei einer Anmeldung immer den
    // tatsächlichen Server kontaktieren.

    await serverDatenLaden(key, true);

    zugang = key;


    // -----------------------------------------------------
    // 11.1 – Zeiterfassung starten
    // -----------------------------------------------------

    Zeitmessung.starten(

      API,

      zugang,

      {

        inaktivitaetsgrenze:
          einstellungen.Inaktivitaetsgrenze ?? 5,

        beiInaktivitaet: () => {

          Training.inaktivitaetPause();

        }

      }

    );


    // -----------------------------------------------------
    // 11.2 – Zugang lokal speichern
    // -----------------------------------------------------

    try {

      localStorage.setItem(
        "mathetrainer_key",
        key
      );

    } catch (e) {

      // Kinderbrowser kann lokalen
      // Speicher blockieren.

    }

    try {

      document.cookie =

        "mathetrainer_key=" +
        encodeURIComponent(key) +
        "; max-age=31536000; path=/;" +
        " SameSite=Strict; Secure";

    } catch (e) {

      // Cookies können ebenfalls
      // blockiert sein.

    }


    // -----------------------------------------------------
    // 11.3 – Fächerübersicht anzeigen
    // -----------------------------------------------------

    document.getElementById("schluessel")
      .value = "";

    meldung("");

    piratenProfilAktualisieren();

    matheMenuAktualisieren();

    seiteAnzeigen("faecherseite");

  } catch (fehler) {

    serverDatenGueltig = false;

    anmeldungAnzeigen();

    meldung(

      fehler.message ||
      "Verbindungsfehler. Bitte erneut versuchen.",

      "red"

    );

  } finally {

    verbindet = false;

  }

}


/* =========================================================
   12 – MENÜAKTUALISIERUNG
   ========================================================= */

async function menuStandLaden(
  erzwingen = false
) {

  if (
    !zugang ||
    Training.aktiv ||
    trainingStartet ||
    menuAktualisiert ||
    verbindet ||
    document.hidden
  ) {

    return;

  }


  // Keine neue Serveranfrage notwendig,
  // solange die vorhandenen Daten aktuell sind.

  if (
    !erzwingen &&
    serverDatenAktuell()
  ) {

    matheMenuAktualisieren();

    return;

  }


  // Hintergrundaktualisierung starten.
  // Die Modus-Schaltflächen bleiben bedienbar.

  menuAktualisiert = true;

  matheMenuAktualisieren();

  try {

    await serverDatenLaden(
      zugang,
      erzwingen
    );

    if (
      imMenue() &&
      !trainingStartet
    ) {

      meldung("");

    }

  } catch (fehler) {

    console.warn(

      "[Server] Menüaktualisierung fehlgeschlagen:",

      fehler.message

    );

    if (
      imMenue() &&
      !trainingStartet
    ) {

      meldung(

        "Fortschritt konnte nicht aktualisiert werden. " +
        "Beim Trainingsstart wird es erneut versucht.",

        "red"

      );

    }

  } finally {

    menuAktualisiert = false;

    matheMenuAktualisieren();

  }

}



/* =========================================================
   13 – TRAINING STARTEN
   ========================================================= */

async function training(modus) {

  if (
    !zugang ||
    Training.aktiv ||
    trainingStartet ||
    document.hidden
  ) {

    return;

  }

  if (
    modus !== "tag" &&
    modus !== "frei"
  ) {

    return;

  }


  // Tagestraining bereits vor einer
  // möglichen Serveranfrage prüfen.

  if (

    modus === "tag" &&

    Training.tagestrainingGesperrt()

  ) {

    matheMenuAktualisieren();

    meldung(
      "Dein neuer Trainingstag beginnt um 00:00 Uhr."
    );

    return;

  }

  trainingStartet = true;

  matheMenuAktualisieren();

  const startzeit = performance.now();

  try {


    // -----------------------------------------------------
    // 13.1 – Serverdaten prüfen
    // -----------------------------------------------------

    if (
      laufendeServerAnfrage ||
      !serverDatenAktuell()
    ) {

      meldung(
        "Deine Mission wird vorbereitet..."
      );

      await serverDatenLaden(zugang);

    }


    // Bei einem Tageswechsel während
    // der Serveranfrage erneut laden.

    if (
      !serverStand ||
      serverStand.datum !==
      deutscherTrainingstag()
    ) {

      await serverDatenLaden(
        zugang,
        true
      );

    }

    if (
      !serverStand ||
      serverStand.datum !==
      deutscherTrainingstag()
    ) {

      throw new Error(
        "Der aktuelle Trainingstag konnte " +
        "nicht geladen werden."
      );

    }


    // Kein Trainingsstart im Hintergrund.

    if (document.hidden) {

      return;

    }


    // -----------------------------------------------------
    // 13.2 – Tagestraining prüfen
    // -----------------------------------------------------

    if (modus === "tag") {


      // Startsperre nach der Serverabfrage
      // erneut prüfen.

      if (Training.tagestrainingGesperrt()) {

        meldung(
          "Dein neuer Trainingstag " +
          "beginnt um 00:00 Uhr."
        );

        return;

      }

      if (
        serverStand.tageszielAbgeschlossen
      ) {

        meldung(
          "Dein Tagestraining ist bereits geschafft!"
        );

        return;

      }

      const aktiv =
        Mathe.rechenarten.some(

          art => einstellungen[art] === true

        );

      if (!aktiv) {

        throw new Error(

          "Für das Tagesziel ist " +
          "keine Rechenart aktiviert."

        );

      }

    }


    // -----------------------------------------------------
    // 13.3 – Trainingsseite öffnen
    // -----------------------------------------------------

    meldung("");

    textSetzen(

      "trainingTitel",

      modus === "frei"

        ? "Freies Üben"

        : "Tagestraining"

    );

    seiteAnzeigen("trainingsseite");


    // -----------------------------------------------------
    // 13.4 – Trainingsmodul starten
    // -----------------------------------------------------

    Training.starten(

      modus,

      einstellungen,

      serverStand

    );

    console.log(

      "[Training] Startdauer: " +

      Math.round(
        performance.now() - startzeit
      ) +

      " ms"

    );

  } catch (fehler) {

    Training.aktiv = false;

    Training.beendenTimer();

    seiteAnzeigen("startseite");

    meldung(

      fehler.message ||
      "Training konnte nicht gestartet werden.",

      "red"

    );

  } finally {

    trainingStartet = false;

    matheMenuAktualisieren();

  }

}



/* =========================================================
   14 – BESTÄTIGUNGSDIALOG
   ========================================================= */

function trainingBeenden() {

  if (!Training.aktiv) return;

  vorherPausiert = Training.pausiert;

  dialogUnterbrochen = false;

  if (!Training.pausiert) {

    Training.pauseAktivieren();

  }

  document.getElementById("beendenDialog")
    .hidden = false;

}


function beendenAbbrechen() {

  document.getElementById("beendenDialog")
    .hidden = true;

  if (
    !vorherPausiert &&
    !dialogUnterbrochen
  ) {

    Training.pauseBeenden();

  }

}


function beendenBestaetigen() {

  document.getElementById("beendenDialog")
    .hidden = true;

  Training.beenden();

}


/* =========================================================
   15 – SICHTBARKEIT UND HINTERGRUND
   ========================================================= */

document.addEventListener(

  "visibilitychange",

  () => {

    if (document.hidden) {

      if (
        seiteSichtbar("beendenDialog")
      ) {

        dialogUnterbrochen = true;

      }

      return;

    }


    // Nach Rückkehr zur App aktuelle
    // Einstellungen im Hintergrund abrufen.

    if (
      !Training.aktiv &&
      zugang &&
      imMenue()
    ) {

      matheMenuAktualisieren();

      menuStandLaden(true);

    }

  }

);


// Nach Wiederherstellung der Internetverbindung
// vorhandene Menüdaten aktualisieren.

window.addEventListener(

  "online",

  () => {

    if (
      zugang &&
      !Training.aktiv &&
      imMenue()
    ) {

      menuStandLaden(true);

    }

  }

);



/* =========================================================
   16 – TAGESWECHSEL
   ========================================================= */


// ---------------------------------------------------------
// 16.1 – Deutsches Datum ermitteln
// ---------------------------------------------------------

function deutscherTrainingstag() {

  return Training.berlinZeitLesen().datum;

}


// ---------------------------------------------------------
// 16.2 – Zustände der Tageswechselprüfung
// ---------------------------------------------------------

let letzterMenueZeitstatus = "";

let letzterAutomatischerAbruf = 0;

const AUTOMATISCHER_ABRUF_ABSTAND = 30000;


// ---------------------------------------------------------
// 16.3 – Regelmäßige Prüfung im Menü
// ---------------------------------------------------------

setInterval(

  () => {

    if (

      document.hidden ||

      !zugang ||

      !serverStand ||

      Training.aktiv ||

      !imMenue()

    ) {

      return;

    }

    try {

      const datum =
        deutscherTrainingstag();

      const tagesSperre =
        Training.tagestrainingGesperrt();

      const neuerTag =
        datum !== serverStand.datum;


      // Menü nur bei einer Änderung
      // des Zeitstatus aktualisieren.

      const zeitstatus =

        datum + "|" +

        tagesSperre + "|" +

        neuerTag;

      const statusGeaendert =

        zeitstatus !==
        letzterMenueZeitstatus;

      if (statusGeaendert) {

        letzterMenueZeitstatus =
          zeitstatus;

        matheMenuAktualisieren();

      }


      // Laufende Anfragen nicht stören.

      if (

        trainingStartet ||

        menuAktualisiert ||

        verbindet ||

        laufendeServerAnfrage

      ) {

        return;

      }


      // Bei einem neuen Trainingstag
      // vorhandene Serverdaten invalidieren.

      if (neuerTag) {

        serverDatenGueltig = false;

      }


      // Keine Serveranfrage erforderlich,
      // solange die Daten aktuell sind.

      if (serverDatenAktuell()) {

        return;

      }


      // Fehlgeschlagene automatische
      // Anfragen nicht jede Sekunde wiederholen.

      const jetzt = Date.now();

      if (

        !(neuerTag && statusGeaendert) &&

        jetzt - letzterAutomatischerAbruf <
          AUTOMATISCHER_ABRUF_ABSTAND

      ) {

        return;

      }

      letzterAutomatischerAbruf = jetzt;

      menuStandLaden(neuerTag);

    } catch (fehler) {

      console.warn(

        "[Server] Automatische Prüfung fehlgeschlagen:",

        fehler.message

      );

    }

  },

  TAGESWECHSEL_INTERVALL

);



/* =========================================================
   17 – PHYSISCHE TASTATUR
   ========================================================= */

document.addEventListener(

  "keydown",

  event => {

    if (
      !Training.aktiv ||
      Training.pausiert
    ) {

      return;

    }


    // Zahlen eingeben

    if (/^[0-9]$/.test(event.key)) {

      event.preventDefault();

      Training.ziffer(event.key);


    // Letzte Ziffer löschen

    } else if (
      event.key === "Backspace"
    ) {

      event.preventDefault();

      Training.loeschen();


    // Eingabefeld leeren

    } else if (
      event.key === "Delete"
    ) {

      event.preventDefault();

      Training.feldLeeren();


    // Antwort überprüfen

    } else if (
      event.key === "Enter"
    ) {

      event.preventDefault();

      if (!event.repeat) {

        Training.hauptTaste();

      }


    // Training pausieren

    } else if (
      event.key === "Escape"
    ) {

      event.preventDefault();

      Training.pauseAktivieren();

    }

  }

);


/* =========================================================
   18 – AUTOMATISCHE ANMELDUNG
   ========================================================= */

function starten() {

  piratenProfilAktualisieren();


  // -------------------------------------------------------
  // 18.1 – Zugangsschlüssel aus URL
  // -------------------------------------------------------

  // Wichtig für den Amazon-Kinderbrowser.

  const urlKey = new URLSearchParams(

    window.location.hash.substring(1)

  ).get("key");

  if (urlKey) {

    verbinden(urlKey);

    return;

  }


  // -------------------------------------------------------
  // 18.2 – Zugang aus lokalem Speicher
  // -------------------------------------------------------

  let key = "";

  try {

    key = localStorage.getItem(
      "mathetrainer_key"
    );

  } catch (e) {}


  // -------------------------------------------------------
  // 18.3 – Zugang aus Cookie
  // -------------------------------------------------------

  if (!key) {

    try {

      const cookie = document.cookie

        .split("; ")

        .find(row =>

          row.startsWith(
            "mathetrainer_key="
          )

        );

      if (cookie) {

        key = decodeURIComponent(

          cookie.substring(

            "mathetrainer_key=".length

          )

        );

      }

    } catch (e) {}

  }


  // -------------------------------------------------------
  // 18.4 – Anmeldung ausführen
  // -------------------------------------------------------

  if (key) {

    verbinden(key);

  } else {

    anmeldungAnzeigen();

    meldung("");

  }

}


/* =========================================================
   19 – PROGRAMMSTART
   ========================================================= */

console.log(

  "Lerntrainer – Version " +

  LERNTRAINER_VERSION +

  " geladen."

);

starten();


/* =========================================================
   VERSION 1.5.2
   LERNZEIT – ANBINDUNG DER SPEICHERQUITTIERUNGEN

   Inhaltsverzeichnis
   01 – Speicherquittierungen verbinden
   02 – Automatische Funktionstests
   ========================================================= */


/* =========================================================
   01 – SPEICHERQUITTIERUNGEN VERBINDEN
   ========================================================= */

function lernzeitQuittierungVerbinden(
  zeitmessung = Zeitmessung,
  lernzeit = Lernzeit
) {

  if (
    !zeitmessung ||
    !lernzeit ||
    typeof lernzeit.speicherungBestaetigen !== "function"
  ) {
    return false;
  }

  zeitmessung.beiSpeicherquittierung = function(bloecke) {

    lernzeit.speicherungBestaetigen(bloecke);

  };

  return true;

}

if (lernzeitQuittierungVerbinden()) {

  console.log(
    "Lernzeit – Speicherquittierungen verbunden."
  );

}


/* =========================================================
   02 – AUTOMATISCHE FUNKTIONSTESTS
   ========================================================= */

function lernzeitAnbindungTesten() {

  const tests = [];

  function pruefen(name, fn) {

    let ok = false;
    let fehler = "";

    try {

      ok = Boolean(fn());

    } catch (e) {

      fehler = e.message;

    }

    tests.push({ name, ok, fehler });

    console.log(
      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")
    );

  }


  /* -------------------------------------------------------
     02.1 – Isolierte Testumgebung
     ------------------------------------------------------- */

  const empfangen = [];

  const testZeitmessung = {};

  const testLernzeit = {

    speicherungBestaetigen(bloecke) {

      empfangen.push(bloecke);

    }

  };

  const paket = [

    {
      zeitblockId: "TEST-A",
      revision: 1
    },

    {
      zeitblockId: "TEST-B",
      revision: 2
    }

  ];


  /* -------------------------------------------------------
     02.2 – Verbindung prüfen
     ------------------------------------------------------- */

  console.log("===== LERNZEITANBINDUNG =====");

  pruefen(
    "Testmodule erfolgreich verbunden",
    () => lernzeitQuittierungVerbinden(
      testZeitmessung,
      testLernzeit
    ) === true
  );

  pruefen(
    "Quittierungsfunktion vorhanden",
    () => typeof
      testZeitmessung.beiSpeicherquittierung
      === "function"
  );

  pruefen(
    "Keine vorzeitige Quittierung",
    () => empfangen.length === 0
  );

  pruefen(
    "Speicherpaket weitergeleitet",
    () => {

      testZeitmessung.beiSpeicherquittierung(
        paket
      );

      return empfangen.length === 1;

    }
  );

  pruefen(
    "Vollständiges Paket übernommen",
    () => empfangen[0].length === 2
  );

  pruefen(
    "Originalpaket unverändert",
    () =>
      empfangen[0] === paket &&
      paket[0].revision === 1 &&
      paket[1].revision === 2
  );

  pruefen(
    "Weitere Quittierung weitergeleitet",
    () => {

      testZeitmessung.beiSpeicherquittierung(
        [paket[1]]
      );

      return empfangen.length === 2;

    }
  );


  /* -------------------------------------------------------
     02.3 – Fehlerabsicherung
     ------------------------------------------------------- */

  console.log("===== FEHLERABSICHERUNG =====");

  pruefen(
    "Fehlende Zeitmessung erkannt",
    () => lernzeitQuittierungVerbinden(
      null,
      testLernzeit
    ) === false
  );

  pruefen(
    "Fehlendes Lernzeitmodul erkannt",
    () => lernzeitQuittierungVerbinden(
      {},
      null
    ) === false
  );

  pruefen(
    "Fehlende Quittierungsfunktion erkannt",
    () => lernzeitQuittierungVerbinden(
      {},
      {}
    ) === false
  );


  /* -------------------------------------------------------
     02.4 – Tatsächliche Moduleinbindung
     ------------------------------------------------------- */

  console.log("===== PRODUKTIVE EINBINDUNG =====");

  pruefen(
    "Lernzeitmodul geladen",
    () => typeof Lernzeit === "object"
  );

  pruefen(
    "Produktive Quittierungsfunktion verbunden",
    () => typeof
      Zeitmessung.beiSpeicherquittierung
      === "function"
  );

  pruefen(
    "Bisherige Speicherbestätigung vorhanden",
    () => typeof
      Zeitmessung.uebertragungBestaetigen
      === "function"
  );

  pruefen(
    "Lernzeitversion korrekt",
    () => Lernzeit.version === "1.5.2"
  );


  /* -------------------------------------------------------
     02.5 – Testergebnis
     ------------------------------------------------------- */

  const bestanden = tests.filter(
    t => t.ok
  ).length;

  console.log("=================================");

  console.log(
    bestanden + "/" + tests.length +
    " Lernzeit-Anbindungs-Tests bestanden."
  );

  console.log(
    "Keine echten Speicheranfragen ausgeführt."
  );

  console.log(
    "Keine Tabellendaten durch Tests verändert."
  );

  return {

    bestanden,
    gesamt: tests.length,
    fehler: tests.filter(t => !t.ok)

  };

}

/* =========================================================
   ENDE – LERNZEITANBINDUNG
   ========================================================= */


/* =========================================================
   ENDE – LERNTRAINER VERSION 1.5.1
   ========================================================= */


/* =========================================================
   VERSION 1.5.2
   LERNZEIT – SERVERDATENANBINDUNG

   Inhaltsverzeichnis
   01 – Serverdaten übernehmen
   02 – Automatische Funktionstests
   ========================================================= */


/* =========================================================
   01 – SERVERDATEN ÜBERNEHMEN
   ========================================================= */

function lernzeitServerdatenUebernehmen(
  daten,
  lernzeit = Lernzeit
) {

  // Kompatibilität mit bisherigen Serverversionen.

  if (!daten || !daten.tagesziele) {

    return false;

  }

  const tagesziele = daten.tagesziele;
  const zeitabgleich = tagesziele.zeitabgleich;

  if (!zeitabgleich) {

    return false;

  }

  try {

    const uebernommen = lernzeit.serverUebernehmen(
      tagesziele,
      zeitabgleich
    );

    return uebernommen === true;

  } catch (fehler) {

    console.warn(
      "[Lernzeit] Serverdaten nicht übernommen:",
      fehler.message
    );

    return false;

  }

}


/* =========================================================
   02 – AUTOMATISCHE FUNKTIONSTESTS
   ========================================================= */

function lernzeitServeranbindungTesten() {

  const tests = [];
  const datum = "2026-12-05";

  function pruefen(name, fn) {

    let ok = false;
    let fehler = "";

    try {

      ok = Boolean(fn());

    } catch (e) {

      fehler = e.message;

    }

    tests.push({ name, ok, fehler });

    console.log(
      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")
    );

  }


  /* -------------------------------------------------------
     02.1 – Isolierte Testumgebung
     ------------------------------------------------------- */

  function umgebung() {

    return {

      ...Lernzeit,

      datum: null,
      tagesziele: null,

      serverBloecke: new Map(),
      quittierteBloecke: new Map(),

      bereit: false

    };

  }

  const lokaleZeit = {

    zeitbloecke: new Map(),
    bestaetigteZeitbloecke: new Map(),
    warteschlange: new Map()

  };

  function serverdaten(
    ziel = 30,
    millisekunden = 600000
  ) {

    return {

      status: "OK",
      version: "1.5",

      stand: {
        datum
      },

      tagesziele: {

        version: "1.5.2",
        datum,

        faecher: {

          mathematik: {

            id: "mathematik",
            name: "Mathematik",

            lernzeit: {

              zielMinuten: ziel

            },

            aufgaben: {

              ziel: 30,
              erledigt: 10,
              erreicht: false

            }

          }

        },

        zeitabgleich: {

          version: "1.5.2",
          datum,

          bloecke: [

            {

              zeitblockId: "TEST-SERVER-A",
              sitzungsId: "TESTSITZUNG",
              fach: "mathematik",
              modus: "tag",
              millisekunden,
              status: "bestaetigt",
              revision: 1

            }

          ]

        }

      }

    };

  }

  function sekunden(l) {

    return l.berechnen(
      "mathematik",
      datum,
      lokaleZeit
    ).sekunden;

  }


  /* -------------------------------------------------------
     02.2 – Alte Serverversion
     ------------------------------------------------------- */

  console.log("===== KOMPATIBILITÄT =====");

  pruefen(
    "Alte Serverantwort ohne Tagesziele",
    () => {

      const l = umgebung();

      return lernzeitServerdatenUebernehmen(
        { status: "OK", version: "1.5" },
        l
      ) === false;

    }
  );

  pruefen(
    "Fehlende Serverantwort",
    () => lernzeitServerdatenUebernehmen(
      null,
      umgebung()
    ) === false
  );

  pruefen(
    "Fehlender Zeitabgleich",
    () => lernzeitServerdatenUebernehmen(
      { tagesziele: {} },
      umgebung()
    ) === false
  );

  pruefen(
    "Standardziel bleibt bei null",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        { status: "OK" },
        l
      );

      return l.zielLesen("mathematik") === 0;

    }
  );


  /* -------------------------------------------------------
     02.3 – Neue Serverdaten
     ------------------------------------------------------- */

  console.log("===== SERVERDATEN =====");

  pruefen(
    "Neue Serverdaten übernommen",
    () => {

      const l = umgebung();

      return lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      ) === true;

    }
  );

  pruefen(
    "Lernzeit vollständig übernommen",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      return sekunden(l) === 600;

    }
  );

  pruefen(
    "Lernzeitziel übernommen",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(30),
        l
      );

      return l.zielLesen("mathematik") === 30;

    }
  );

  pruefen(
    "Deaktiviertes Lernzeitziel übernommen",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(0),
        l
      );

      return l.zielLesen("mathematik") === 0;

    }
  );

  pruefen(
    "Tagesdaten vollständig geladen",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      return l.berechnen(
        "mathematik",
        datum,
        lokaleZeit
      ).vollstaendig === true;

    }
  );

  pruefen(
    "Originalantwort unverändert",
    () => {

      const l = umgebung();
      const daten = serverdaten();

      const vorher = JSON.stringify(daten);

      lernzeitServerdatenUebernehmen(
        daten,
        l
      );

      return vorher === JSON.stringify(daten);

    }
  );


  /* -------------------------------------------------------
     02.4 – Wiederholte Serverantworten
     ------------------------------------------------------- */

  console.log("===== AKTUALISIERUNG =====");

  pruefen(
    "Keine doppelte Lernzeit",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      return sekunden(l) === 600;

    }
  );

  pruefen(
    "Geändertes Lernzeitziel übernommen",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(30),
        l
      );

      lernzeitServerdatenUebernehmen(
        serverdaten(20),
        l
      );

      return l.zielLesen("mathematik") === 20;

    }
  );

  pruefen(
    "Zieländerung erhält Lernzeit",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(30),
        l
      );

      lernzeitServerdatenUebernehmen(
        serverdaten(20),
        l
      );

      return sekunden(l) === 600;

    }
  );

  pruefen(
    "Alte Serverversion löscht keine Lernzeit",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      lernzeitServerdatenUebernehmen(
        { status: "OK" },
        l
      );

      return sekunden(l) === 600;

    }
  );


  /* -------------------------------------------------------
     02.5 – Fehlerabsicherung
     ------------------------------------------------------- */

  console.log("===== FEHLERABSICHERUNG =====");

  pruefen(
    "Falsches Abgleichdatum abgelehnt",
    () => {

      const l = umgebung();
      const daten = serverdaten();

      daten.tagesziele.zeitabgleich.datum =
        "2026-12-04";

      return lernzeitServerdatenUebernehmen(
        daten,
        l
      ) === false;

    }
  );

  pruefen(
    "Fehlerhafte Antwort erhält bisherige Zeit",
    () => {

      const l = umgebung();

      lernzeitServerdatenUebernehmen(
        serverdaten(),
        l
      );

      const daten = serverdaten();

      daten.tagesziele.zeitabgleich.datum =
        "2026-12-04";

      lernzeitServerdatenUebernehmen(
        daten,
        l
      );

      return sekunden(l) === 600;

    }
  );

  pruefen(
    "Fehlerhaftes Lernzeitmodul abgefangen",
    () => lernzeitServerdatenUebernehmen(
      serverdaten(),
      {
        serverUebernehmen() {
          throw new Error("Absichtlicher Testfehler");
        }
      }
    ) === false
  );

  pruefen(
    "Produktives Lernzeitmodul vorhanden",
    () => typeof Lernzeit === "object"
  );


  /* -------------------------------------------------------
     02.6 – Testergebnis
     ------------------------------------------------------- */

  const bestanden = tests.filter(
    t => t.ok
  ).length;

  console.log("=================================");

  console.log(
    bestanden + "/" + tests.length +
    " Lernzeit-Serveranbindungs-Tests bestanden."
  );

  console.log(
    "Keine echten Serveranfragen ausgeführt."
  );

  console.log(
    "Keine Tabellendaten durch Tests verändert."
  );

  return {

    bestanden,
    gesamt: tests.length,
    fehler: tests.filter(t => !t.ok)

  };

}

/* =========================================================
   ENDE – LERNZEIT-SERVERDATENANBINDUNG
   ========================================================= */


/* =========================================================
   VERSION 1.5.2
   PRODUKTIVE LERNZEITANZEIGE

   Inhaltsverzeichnis
   01 – Zeitformatierung
   02 – Anzeigedaten berechnen
   03 – Anzeige aktualisieren
   04 – Automatische Aktualisierung
   05 – Automatische Funktionstests
   ========================================================= */


/* =========================================================
   01 – ZEITFORMATIERUNG
   ========================================================= */

function lernzeitAnzeigeZeittext(sekunden) {

  const zeit = Math.max(
    0,
    Math.floor(sekunden)
  );

  const minuten = Math.floor(zeit / 60);

  const rest = zeit % 60;

  return minuten + ":" +
    String(rest).padStart(2, "0");

}


/* =========================================================
   02 – ANZEIGEDATEN BERECHNEN
   ========================================================= */

function lernzeitAnzeigeDaten(
  sekunden,
  zielMinuten,
  vollstaendig = true
) {

  if (

    !Number.isFinite(sekunden) ||
    sekunden < 0 ||
    !Number.isInteger(zielMinuten) ||
    zielMinuten < 0 ||
    zielMinuten > 60

  ) {

    throw new Error(
      "Ungültige Lernzeitanzeigedaten."
    );

  }

  const zeittext =
    lernzeitAnzeigeZeittext(sekunden);

  const zielSekunden = zielMinuten * 60;

  const aktiv = zielMinuten > 0;

  const erreicht =

    vollstaendig &&
    aktiv &&
    sekunden >= zielSekunden;

  const prozent = aktiv

    ? Math.min(
        100,
        sekunden / zielSekunden * 100
      )

    : 0;

  let wert;
  let hinweis;

  if (!vollstaendig) {

    wert = zeittext + " Min.";

    hinweis =
      "Tagesdaten noch nicht vollständig geladen";

  } else if (!aktiv) {

    wert = zeittext + " Min.";

    hinweis =
      "Kein Lernzeitziel festgelegt";

  } else {

    wert = zeittext +
      " / " + zielMinuten + " Min.";

        if (erreicht) {

      hinweis = "✓ Tagesziel erreicht";

    } else {

      const rest = Math.ceil(
        zielSekunden - sekunden
      );

      hinweis =

        "Noch " +
        lernzeitAnzeigeZeittext(rest) +
        " Min.";

    }

  }

  return {

    wert,
    hinweis,
    prozent,
    erreicht,

    balkenSichtbar:
      vollstaendig && aktiv

  };

}


/* =========================================================
   03 – ANZEIGE AKTUALISIEREN
   ========================================================= */

function lernzeitAnzeigeDarstellen(
  container,
  daten,
  dokument = document
) {

  if (!container) return false;

  const id = container.id;

  const wert = dokument.getElementById(
    id + "Wert"
  );

  const balken = dokument.getElementById(
    id + "Balken"
  );

  const fuellung = dokument.getElementById(
    id + "Fuellung"
  );

  const hinweis = dokument.getElementById(
    id + "Hinweis"
  );

  if (

    !wert ||
    !balken ||
    !fuellung ||
    !hinweis

  ) {

    return false;

  }

  wert.textContent = daten.wert;

  hinweis.textContent = daten.hinweis;

  balken.hidden = !daten.balkenSichtbar;

  fuellung.style.width =
    daten.prozent + "%";

  balken.setAttribute(

    "aria-valuenow",

    String(
      Math.floor(daten.prozent)
    )

  );

  container.classList.toggle(
    "erreicht",
    daten.erreicht
  );

  container.hidden = false;

  return true;

}


function lernzeitAnzeigenAktualisieren() {

  // Ohne gültige Anwendungsdaten oder
  // im Hintergrund keine Anzeige aktualisieren.

  if (

    typeof Lernzeit === "undefined" ||
    document.hidden ||
    !zugang ||
    !serverDatenGueltig

  ) {

    return;

  }


  // Lernzeitanzeige in der Fächerübersicht,
  // im Mathematik-Menü und während eines
  // laufenden Trainings aktualisieren.

  const trainingSichtbar =

    Training.aktiv &&

    seiteSichtbar("trainingsseite");


  if (

    !imMenue() &&

    !trainingSichtbar

  ) {

    return;

  }


  // Alle Lernzeitanzeigen verwenden
  // dieselbe bestehende Lernzeitberechnung.

  lernzeitContainerAktualisieren(

    document,

    Lernzeit

  );

}

function lernzeitContainerAktualisieren(
  dokument,
  lernzeit
) {

  const datum = lernzeit.heute();

  const containerListe =
    dokument.querySelectorAll(
      '.fachLernzeit[data-fach][data-anzeige="lernzeit"]'
    );

  for (const container of containerListe) {

    try {

      const fach = container.dataset.fach;

      const zeit = lernzeit.berechnen(
        fach,
        datum
      );

      const ziel = lernzeit.zielLesen(
        fach
      );

      const daten = lernzeitAnzeigeDaten(

        zeit.sekunden,
        ziel,
        zeit.vollstaendig

      );

      lernzeitAnzeigeDarstellen(
        container,
        daten,
        dokument
      );

    } catch (fehler) {

      container.hidden = true;

      console.warn(

        "[Lernzeit] Anzeige fehlgeschlagen:",

        fehler.message

      );

    }

  }

}


/* =========================================================
   04 – AUTOMATISCHE AKTUALISIERUNG
   ========================================================= */

setInterval(

  lernzeitAnzeigenAktualisieren,

  1000

);

document.addEventListener(

  "visibilitychange",

  () => {

    if (!document.hidden) {

      lernzeitAnzeigenAktualisieren();

    }

  }

);

console.log(
  "Lernzeit – Live-Anzeige verbunden."
);


/* =========================================================
   05 – AUTOMATISCHE FUNKTIONSTESTS
   ========================================================= */

function lernzeitAnzeigeTesten() {

  const tests = [];

  function pruefen(name, fn) {

    let ok = false;
    let fehler = "";

    try {

      ok = Boolean(fn());

    } catch (e) {

      fehler = e.message;

    }

    tests.push({

      name,
      ok,
      fehler

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")

    );

  }

  function ablehnen(fn) {

    try {

      fn();

      return false;

    } catch {

      return true;

    }

  }


  /* 05.1 – Zeitformatierung */

  console.log("===== ZEITFORMATIERUNG =====");

  pruefen(

    "Null Sekunden",

    () => lernzeitAnzeigeZeittext(0)
      === "0:00"

  );

  pruefen(

    "Einzelne Sekunde",

    () => lernzeitAnzeigeZeittext(1)
      === "0:01"

  );

  pruefen(

    "59 Sekunden",

    () => lernzeitAnzeigeZeittext(59)
      === "0:59"

  );

  pruefen(

    "Eine Minute",

    () => lernzeitAnzeigeZeittext(60)
      === "1:00"

  );

  pruefen(

    "18 Minuten 24 Sekunden",

    () => lernzeitAnzeigeZeittext(1104)
      === "18:24"

  );

  pruefen(

    "Sekundenbruchteile abgerundet",

    () => lernzeitAnzeigeZeittext(59.999)
      === "0:59"

  );

  pruefen(

    "Lernzeit über einer Stunde",

    () => lernzeitAnzeigeZeittext(3661)
      === "61:01"

  );


  /* 05.2 – Deaktiviertes Ziel */

  console.log("===== OHNE LERNZEITZIEL =====");

  pruefen(

    "Zeit wird ohne Ziel angezeigt",

    () => lernzeitAnzeigeDaten(1104, 0)
      .wert === "18:24 Min."

  );

  pruefen(

    "Kein Fortschrittsbalken",

    () => !lernzeitAnzeigeDaten(1104, 0)
      .balkenSichtbar

  );

  pruefen(

    "Kein Zielstatus erreicht",

    () => !lernzeitAnzeigeDaten(1104, 0)
      .erreicht

  );

  pruefen(

    "Hinweis ohne Lernzeitziel",

    () => lernzeitAnzeigeDaten(1104, 0)
      .hinweis ===
      "Kein Lernzeitziel festgelegt"

  );


  /* 05.3 – Aktives Lernzeitziel */

  console.log("===== AKTIVES LERNZEITZIEL =====");

  pruefen(

    "Zeit und Ziel korrekt angezeigt",

    () => lernzeitAnzeigeDaten(1104, 30)
      .wert === "18:24 / 30 Min."

  );

  pruefen(

    "Fortschrittsbalken sichtbar",

    () => lernzeitAnzeigeDaten(1104, 30)
      .balkenSichtbar

  );

  pruefen(

    "Fortschritt korrekt berechnet",

    () => Math.abs(

      lernzeitAnzeigeDaten(1104, 30)
        .prozent - 61.3333333333

    ) < 0.00001

  );

    pruefen(

    "Restzeit korrekt berechnet",

    () => lernzeitAnzeigeDaten(1104, 30)
      .hinweis ===
      "Noch 11:36 Min."

  );

    pruefen(

    "Restzeit vor Ziel aufgerundet",

    () => lernzeitAnzeigeDaten(1799.9, 30)
      .hinweis ===
      "Noch 0:01 Min."

  );

  pruefen(

    "Tagesbeginn mit null Prozent",

    () => lernzeitAnzeigeDaten(0, 30)
      .prozent === 0

  );

  pruefen(

    "Tagesziel noch nicht erreicht",

    () => !lernzeitAnzeigeDaten(1799.9, 30)
      .erreicht

  );


  /* 05.4 – Erreichtes Lernzeitziel */

  console.log("===== LERNZEITZIEL ERREICHT =====");

  pruefen(

    "Ziel exakt erreicht",

    () => lernzeitAnzeigeDaten(1800, 30)
      .erreicht

  );

  pruefen(

    "Ziel überschritten",

    () => lernzeitAnzeigeDaten(2400, 30)
      .erreicht

  );

  pruefen(

    "Balken auf 100 Prozent begrenzt",

    () => lernzeitAnzeigeDaten(2400, 30)
      .prozent === 100

  );

  pruefen(

    "Tatsächliche Lernzeit bleibt erhalten",

    () => lernzeitAnzeigeDaten(2400, 30)
      .wert === "40:00 / 30 Min."

  );

    pruefen(

    "Erledigt-Hinweis korrekt",

    () => lernzeitAnzeigeDaten(1800, 30)
      .hinweis === "✓ Tagesziel erreicht"

  );


  /* 05.5 – Unvollständige Serverdaten */

  console.log("===== SERVERDATEN =====");

  pruefen(

    "Unvollständige Daten gekennzeichnet",

    () => lernzeitAnzeigeDaten(600, 30, false)
      .hinweis ===
      "Tagesdaten noch nicht vollständig geladen"

  );

  pruefen(

    "Kein falsches Erledigt-Signal",

    () => !lernzeitAnzeigeDaten(1800, 30, false)
      .erreicht

  );

  pruefen(

    "Unvollständiger Fortschritt ausgeblendet",

    () => !lernzeitAnzeigeDaten(600, 30, false)
      .balkenSichtbar

  );

  pruefen(

    "Lokale Lernzeit bleibt sichtbar",

    () => lernzeitAnzeigeDaten(600, 30, false)
      .wert === "10:00 Min."

  );


  /* 05.6 – Fehlerabsicherung */

  console.log("===== FEHLERABSICHERUNG =====");

  pruefen(

    "Negative Lernzeit abgelehnt",

    () => ablehnen(

      () => lernzeitAnzeigeDaten(-1, 30)

    )

  );

  pruefen(

    "Ungültige Lernzeit abgelehnt",

    () => ablehnen(

      () => lernzeitAnzeigeDaten(NaN, 30)

    )

  );

  pruefen(

    "Negatives Ziel abgelehnt",

    () => ablehnen(

      () => lernzeitAnzeigeDaten(0, -1)

    )

  );

  pruefen(

    "Ziel über 60 Minuten abgelehnt",

    () => ablehnen(

      () => lernzeitAnzeigeDaten(0, 61)

    )

  );

  pruefen(

    "Dezimalziel abgelehnt",

    () => ablehnen(

      () => lernzeitAnzeigeDaten(0, 1.5)

    )

  );


  /* 05.7 – Produktive Einbindung */

  console.log("===== PRODUKTIVE EINBINDUNG =====");

  pruefen(

    "Lernzeitmodul verfügbar",

    () => typeof Lernzeit === "object"

  );

  pruefen(

    "Mathematikcontainer vorhanden",

    () => Boolean(

      document.getElementById(
        "fachLernzeitMathematik"
      )

    )

  );

  pruefen(

    "Fehlender Container abgefangen",

    () => lernzeitAnzeigeDarstellen(
      null,
      {}
    ) === false

  );

  pruefen(

    "Live-Aktualisierung verfügbar",

    () => typeof
      lernzeitAnzeigenAktualisieren
      === "function"

  );


  /* 05.8 – Testergebnis */

  const bestanden = tests.filter(
    t => t.ok
  ).length;

  console.log("=================================");

  console.log(

    bestanden + "/" + tests.length +
    " Lernzeitanzeige-Tests bestanden."

  );

  console.log(
    "Keine echten Serveranfragen durch Tests."
  );

  console.log(
    "Keine Tabellendaten durch Tests verändert."
  );

  return {

    bestanden,
    gesamt: tests.length,
    fehler: tests.filter(t => !t.ok)

  };

}


/* =========================================================
   ENDE – PRODUKTIVE LERNZEITANZEIGE
   ========================================================= */

/* =========================================================
   20 – AUTOMATISCHE SERVERKOMPATIBILITÄTSTESTS
   ========================================================= */

function lerntrainerServerkompatibilitaetTesten() {

  const tests = [];

  function pruefen(name, fn) {

    let ok = false;
    let fehler = "";

    try {

      ok = fn() === true;

    } catch (e) {

      fehler = e.message;

    }

    tests.push({

      name,
      ok,
      fehler

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")

    );

  }


  // Tatsächliche produktive Prüfbedingung
  // aus der Serveranfrage übernehmen.

  const quellcode =
    serverAnfrageAusfuehren.toString();

  const pruefblock = quellcode.match(

    /if\s*\(\s*(!SERVER_VERSIONEN\.includes\(daten\.version\)[\s\S]*?)\)\s*\{\s*throw new Error\(\s*["']Die Serverversion ist nicht kompatibel\.["']\s*\);/

  );

  if (!pruefblock) {

    throw new Error(
      "Produktive Versionsprüfung nicht gefunden."
    );

  }

  const serverantwortGueltig = new Function(

    "SERVER_VERSIONEN",

    "daten",

    "return !(" + pruefblock[1] + ");"

  );


  function antwortGueltig(daten) {

    return serverantwortGueltig(

      SERVER_VERSIONEN,

      daten

    );

  }


  function testantwort(version) {

    return {

      status: "OK",

      version,

      stand: {

        datum: "2026-12-06"

      }

    };

  }


  /* 20.1 – Lerntrainer-Version */

  console.log(
    "===== LERNTRAINER-VERSION ====="
  );

  pruefen(

    "Lerntrainer-Version 1.5.2",

    () => LERNTRAINER_VERSION === "1.5.2"

  );


  /* 20.2 – Unterstützte Serverversionen */

  console.log(
    "===== UNTERSTÜTZTE SERVERVERSIONEN ====="
  );

  for (const version of [

    "1.4",
    "1.5",
    "1.5.1",
    "1.5.2"

  ]) {

    pruefen(

      "Serverversion " + version + " akzeptiert",

      () => antwortGueltig(
        testantwort(version)
      )

    );

  }


  /* 20.3 – Unbekannte Serverversionen */

  console.log(
    "===== UNBEKANNTE SERVERVERSIONEN ====="
  );

  for (const version of [

    "1.3",
    "1.5.3",
    "1.6",
    "2.0",
    "unbekannt"

  ]) {

    pruefen(

      "Serverversion " + version + " abgelehnt",

      () => !antwortGueltig(
        testantwort(version)
      )

    );

  }


  /* 20.4 – Ungültige Versionsangaben */

  console.log(
    "===== UNGÜLTIGE VERSIONSANGABEN ====="
  );

  pruefen(

    "Fehlende Versionsangabe abgelehnt",

    () => {

      const daten = testantwort("1.5.2");

      delete daten.version;

      return !antwortGueltig(daten);

    }

  );

  pruefen(

    "Leere Versionsangabe abgelehnt",

    () => !antwortGueltig(
      testantwort("")
    )

  );

  pruefen(

    "Null als Version abgelehnt",

    () => !antwortGueltig(
      testantwort(null)
    )

  );

  pruefen(

    "Numerische Version abgelehnt",

    () => !antwortGueltig(
      testantwort(1.5)
    )

  );


  /* 20.5 – Vollständigkeit der Serverantwort */

  console.log(
    "===== VOLLSTÄNDIGKEIT DER SERVERANTWORT ====="
  );

  pruefen(

    "Vollständige Serverantwort akzeptiert",

    () => antwortGueltig(
      testantwort("1.5.2")
    )

  );

  pruefen(

    "Fehlender Serverstand abgelehnt",

    () => {

      const daten = testantwort("1.5.2");

      delete daten.stand;

      return !antwortGueltig(daten);

    }

  );

  pruefen(

    "Null als Serverstand abgelehnt",

    () => {

      const daten = testantwort("1.5.2");

      daten.stand = null;

      return !antwortGueltig(daten);

    }

  );

  pruefen(

    "Fehlendes Trainingsdatum abgelehnt",

    () => {

      const daten = testantwort("1.5.2");

      delete daten.stand.datum;

      return !antwortGueltig(daten);

    }

  );

  pruefen(

    "Leeres Trainingsdatum abgelehnt",

    () => {

      const daten = testantwort("1.5.2");

      daten.stand.datum = "";

      return !antwortGueltig(daten);

    }

  );


  /* 20.6 – Bestehende Serverkommunikation */

  console.log(
    "===== BESTEHENDE SERVERKOMMUNIKATION ====="
  );

  pruefen(

    "Zugangsprüfung weiterhin vorhanden",

    () => quellcode.includes(
      'daten.status === "VERWEIGERT"'
    )

  );

  pruefen(

    "Serverfehlerprüfung weiterhin vorhanden",

    () => quellcode.includes(
      'daten.status !== "OK"'
    )

  );

  pruefen(

    "Lernzeitdaten und Serverstand werden übernommen",

    () => (

      quellcode.includes(
        "lernzeitServerdatenUebernehmen(daten)"
      ) &&

      quellcode.includes(
        "serverStandAktualisieren(daten.stand)"
      )

    )

  );


  /* 20.7 – Testergebnis */

  const bestanden = tests.filter(

    test => test.ok

  ).length;

  console.log(
    "========================================"
  );

  console.table({

    Lerntrainer:
      LERNTRAINER_VERSION,

    Serverversionen:
      SERVER_VERSIONEN.join(", "),

    Bestanden:
      bestanden,

    Gesamt:
      tests.length,

    Fehler:
      tests.length - bestanden,

    Erfolgsquote:
      (
        bestanden / tests.length * 100
      ).toFixed(2) + " %"

  });

  console.log(

    bestanden + "/" + tests.length +
    " Serverkompatibilitätstests bestanden."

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

    gesamt: tests.length,

    fehler: tests.filter(
      test => !test.ok
    )

  };

}


/* =========================================================
   ENDE – SERVERKOMPATIBILITÄTSTESTS
   ========================================================= */

/* =========================================================
   21 – AUTOMATISCHE TESTS DER TAGESMISSIONSANZEIGE
   Version 1.5.2
   ========================================================= */

function fachTagesmissionTesten() {


  /* -------------------------------------------------------
     21.1 – Testvorbereitung
     ------------------------------------------------------- */

  const ergebnisse = [];


  function pruefen(
    name,
    ist,
    soll
  ) {

    const bestanden =
      Object.is(ist, soll);

    ergebnisse.push({

      Test: ergebnisse.length + 1,

      Beschreibung: name,

      Erwartet: soll,

      Ergebnis: ist,

      Status: bestanden
        ? "OK"
        : "FEHLER"

    });

  }


  function standErstellen(
    fortschritt = 0,
    ziel = 8,
    abgeschlossen = false
  ) {

    return {

      datum: "2026-12-06",

      tagesziel: ziel,

      tagesfortschritt: fortschritt,

      tageszielAbgeschlossen:
        abgeschlossen

    };

  }


  /* -------------------------------------------------------
     21.2 – Berechnungstests
     ------------------------------------------------------- */


  // A – Normaler Aufgabenfortschritt
  // 8 Prüfungen

  let daten =
    fachTagesmissionDaten(
      standErstellen()
    );

  pruefen(
    "A01 – Anzeige sichtbar",
    daten.sichtbar,
    true
  );

  pruefen(
    "A02 – Anfangsstand",
    daten.wert,
    "0 / 8"
  );

  pruefen(
    "A03 – Anfangsfortschritt",
    daten.prozent,
    0
  );

   pruefen(
    "A04 – Anfangshinweis",
    daten.hinweis,
    "Noch 8 Aufgaben"
  );


  daten =
    fachTagesmissionDaten(
      standErstellen(3)
    );

  pruefen(
    "A05 – Drei Aufgaben gelöst",
    daten.wert,
    "3 / 8"
  );

  pruefen(
    "A06 – Prozentberechnung",
    daten.prozent,
    37.5
  );

   pruefen(
    "A07 – Verbleibende Aufgaben",
    daten.hinweis,
    "Noch 5 Aufgaben"
  );

  daten =
    fachTagesmissionDaten(
      standErstellen(7)
    );

    pruefen(
    "A08 – Einzahl bei letzter Aufgabe",
    daten.hinweis,
    "Noch 1 Aufgabe"
  );



  // B – Abgeschlossenes Tagesziel
  // 5 Prüfungen

  daten =
    fachTagesmissionDaten(
      standErstellen(8, 8, true)
    );

  pruefen(
    "B01 – Ziel erreicht",
    daten.erreicht,
    true
  );

  pruefen(
    "B02 – Vollständiger Balken",
    daten.prozent,
    100
  );

  pruefen(
    "B03 – Abschlusswert",
    daten.wert,
    "8 / 8"
  );

    pruefen(
    "B04 – Erfolgshinweis",
    daten.hinweis,
    "✓ Tagesziel erreicht"
  );


  daten =
    fachTagesmissionDaten(
      standErstellen(8, 8, false)
    );

  pruefen(
    "B05 – Server entscheidet über Abschluss",
    daten.erreicht,
    false
  );



  // C – Dynamische Tageszieländerung
  // 6 Prüfungen

  daten =
    fachTagesmissionDaten(
      standErstellen(8, 5, true)
    );

  pruefen(
    "C01 – Tatsächlicher Fortschritt erhalten",
    daten.wert,
    "8 / 5"
  );

  pruefen(
    "C02 – Balken maximal 100 Prozent",
    daten.prozent,
    100
  );

  pruefen(
    "C03 – Reduziertes Ziel abgeschlossen",
    daten.erreicht,
    true
  );


  daten =
    fachTagesmissionDaten(
      standErstellen(8, 10, false)
    );

  pruefen(
    "C04 – Erhöhtes Tagesziel",
    daten.wert,
    "8 / 10"
  );

  pruefen(
    "C05 – Angepasster Prozentwert",
    daten.prozent,
    80
  );

  pruefen(
    "C06 – Erhöhtes Ziel noch offen",
    daten.erreicht,
    false
  );



  // D – Tageswechsel und Startsperre
  // 7 Prüfungen

  daten =
    fachTagesmissionDaten(

      standErstellen(8, 8, true),

      true,

      false

    );

  pruefen(
    "D01 – Alter Aufgabenstand ausgeblendet",
    daten.wert,
    "– / 8"
  );

  pruefen(
    "D02 – Balken zurückgesetzt",
    daten.prozent,
    0
  );

  pruefen(
    "D03 – Alter Zielabschluss entfernt",
    daten.erreicht,
    false
  );

  pruefen(
    "D04 – Ladehinweis für neuen Tag",
    daten.hinweis,
    "Neue Tagesmission wird geladen …"
  );


  daten =
    fachTagesmissionDaten(

      standErstellen(3),

      false,

      true

    );

  pruefen(
    "D05 – Hinweis während Startsperre",
    daten.hinweis,
    "Neue Tagesmission ab 00:00 Uhr"
  );

  pruefen(
    "D06 – Fortschritt bis Mitternacht erhalten",
    daten.prozent,
    37.5
  );


  daten =
    fachTagesmissionDaten(

      standErstellen(8, 8, true),

      false,

      true

    );

  pruefen(
    "D07 – Abgeschlossenes Ziel bleibt erreicht",
    daten.erreicht,
    true
  );



  // E – Ungültige Serverdaten
  // 8 Prüfungen

  const ungueltigeDaten = [

    {
      name: "E01 – Kein Serverstand",
      stand: null
    },

    {
      name: "E02 – Leerer Serverstand",
      stand: {}
    },

    {
      name: "E03 – Tagesziel null Aufgaben",
      stand: standErstellen(0, 0)
    },

    {
      name: "E04 – Negatives Tagesziel",
      stand: standErstellen(0, -5)
    },

    {
      name: "E05 – Negativer Fortschritt",
      stand: standErstellen(-1)
    },

    {
      name: "E06 – Fortschritt als Dezimalzahl",
      stand: standErstellen(2.5)
    },

    {
      name: "E07 – Fortschritt fehlt",
      stand: {
        tagesziel: 8
      }
    },

    {
      name: "E08 – Fortschritt ist null",
      stand: standErstellen(null)
    }

  ];


  ungueltigeDaten.forEach(
    test => {

      const ergebnis =
        fachTagesmissionDaten(
          test.stand
        );

      pruefen(

        test.name,

        ergebnis.sichtbar,

        false

      );

    }
  );



  /* -------------------------------------------------------
     21.3 – Darstellungstests
     ------------------------------------------------------- */


  // Separates Testdokument.
  // Keine Veränderung der laufenden App.

  const testDokument =
    document.implementation
      .createHTMLDocument(
        "Tagesmission Test"
      );


  const basis =
    "fachTagesmissionMathematik";


  function testHtmlErstellen() {

    testDokument.body.innerHTML = `

      <div id="${basis}"
           class="fachLernzeit"
           hidden>

        <span id="${basis}Wert"></span>

        <div id="${basis}Balken"
             role="progressbar"
             aria-valuemin="0"
             aria-valuemax="100"
             aria-valuenow="0"
             hidden>

          <div id="${basis}Fuellung"></div>

        </div>

        <div id="${basis}Hinweis"></div>

      </div>

    `;

  }


  function element(suffix = "") {

    return testDokument.getElementById(
      basis + suffix
    );

  }


  testHtmlErstellen();



  // F – HTML-Darstellung
  // 12 Prüfungen

  daten =
    fachTagesmissionDaten(
      standErstellen(3)
    );


  const dargestellt =
    fachTagesmissionDarstellen(

      daten,

      testDokument

    );


  pruefen(
    "F01 – Darstellung erfolgreich",
    dargestellt,
    true
  );

  pruefen(
    "F02 – Container sichtbar",
    element().hidden,
    false
  );

  pruefen(
    "F03 – Zahlenwert dargestellt",
    element("Wert").textContent,
    "3 / 8"
  );

  pruefen(
    "F04 – Balken sichtbar",
    element("Balken").hidden,
    false
  );

  pruefen(
    "F05 – Balkenbreite",
    element("Fuellung").style.width,
    "37.5%"
  );

  pruefen(
    "F06 – Barrierefreier Prozentwert",
    element("Balken").getAttribute(
      "aria-valuenow"
    ),
    "37.5"
  );

   pruefen(
    "F07 – Hinweis dargestellt",
    element("Hinweis").textContent,
    "Noch 5 Aufgaben"
  );

  pruefen(
    "F08 – Kein grünes Erfolgsdesign",
    element().classList.contains(
      "erreicht"
    ),
    false
  );


  fachTagesmissionDarstellen(

    fachTagesmissionDaten(
      standErstellen(8, 8, true)
    ),

    testDokument

  );


  pruefen(
    "F09 – Grünes Erfolgsdesign",
    element().classList.contains(
      "erreicht"
    ),
    true
  );


  fachTagesmissionDarstellen(

    fachTagesmissionDaten(
      standErstellen(0)
    ),

    testDokument

  );


  pruefen(
    "F10 – Erfolgsdesign zurückgesetzt",
    element().classList.contains(
      "erreicht"
    ),
    false
  );


  fachTagesmissionDarstellen(

    fachTagesmissionDaten(null),

    testDokument

  );


  pruefen(
    "F11 – Ungültige Daten ausgeblendet",
    element().hidden,
    true
  );

  pruefen(
    "F12 – Ungültiger Balken ausgeblendet",
    element("Balken").hidden,
    true
  );



  // G – Fehlende HTML-Elemente
  // 6 Prüfungen

  const fehlendeElemente = [

    {
      name: "G01 – Container fehlt",
      suffix: ""
    },

    {
      name: "G02 – Zahlenwert fehlt",
      suffix: "Wert"
    },

    {
      name: "G03 – Balken fehlt",
      suffix: "Balken"
    },

    {
      name: "G04 – Balkenfüllung fehlt",
      suffix: "Fuellung"
    },

    {
      name: "G05 – Hinweis fehlt",
      suffix: "Hinweis"
    }

  ];


  fehlendeElemente.forEach(
    test => {

      testHtmlErstellen();

      element(test.suffix).remove();


      const ergebnis =
        fachTagesmissionDarstellen(

          fachTagesmissionDaten(
            standErstellen(3)
          ),

          testDokument

        );


      pruefen(

        test.name,

        ergebnis,

        false

      );

    }
  );


  testHtmlErstellen();


  pruefen(

    "G06 – Keine Anzeigedaten",

    fachTagesmissionDarstellen(

      null,

      testDokument

    ),

    false

  );



  /* -------------------------------------------------------
     21.4 – Testergebnis
     ------------------------------------------------------- */

  const bestanden =
    ergebnisse.filter(

      test => test.Status === "OK"

    ).length;


  const fehlgeschlagen =
    ergebnisse.length - bestanden;


  console.group(

    "Tagesmissionsanzeige – Version 1.5.2"

  );


  console.table(ergebnisse);


  console.log(

    "Bestanden:",

    bestanden + "/" + ergebnisse.length

  );


  console.log(

    "Fehlgeschlagen:",

    fehlgeschlagen

  );


  console.log(

    "Serveranfragen: 0"

  );


  console.log(

    "Produktive HTML-Elemente verändert: 0"

  );


  if (fehlgeschlagen === 0) {

    console.log(

      "✓ Alle Tagesmissionstests bestanden."

    );

  } else {

    console.error(

      "Tagesmissionstests fehlgeschlagen."

    );

  }


  console.groupEnd();


  return {

    version: "1.5.2",

    gesamt: ergebnisse.length,

    bestanden: bestanden,

    fehlgeschlagen: fehlgeschlagen,

    ergebnisse: ergebnisse

  };

}


/* =========================================================
   ENDE – AUTOMATISCHE TESTS DER TAGESMISSIONSANZEIGE
   ========================================================= */

/* =========================================================
   22 – INTEGRATIONSTESTS DER TAGESZIELANZEIGEN
   Version 1.5.2
   ========================================================= */

function fachTageszieleIntegrationTesten() {


  /* -------------------------------------------------------
     22.1 – Testumgebung
     ------------------------------------------------------- */

  const tests = [];

  const dokument =
    document.implementation.createHTMLDocument(
      "Tagesziele Integrationstest"
    );

  const aufgabenId =
    "fachTagesmissionMathematik";

  const lernzeitId =
    "fachLernzeitMathematik";

  const menuId =
    "menuLernzeitMathematik";


  function pruefen(name, ist, soll) {

    const ok = Object.is(ist, soll);

    tests.push({

      name,
      ok,
      ist,
      soll

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") +
      name

    );

    if (!ok) {

      console.error({

        erwartet: soll,
        erhalten: ist

      });

    }

  }


  function containerErstellen(id, anzeige) {

    const container =
      dokument.createElement("div");

    container.id = id;

    container.className = "fachLernzeit";

    container.dataset.fach = "mathematik";

    container.dataset.anzeige = anzeige;

    container.hidden = true;


    const wert =
      dokument.createElement("span");

    wert.id = id + "Wert";

    container.appendChild(wert);


    const balken =
      dokument.createElement("div");

    balken.id = id + "Balken";

    balken.hidden = true;

    balken.setAttribute(
      "role",
      "progressbar"
    );


    const fuellung =
      dokument.createElement("div");

    fuellung.id = id + "Fuellung";

    balken.appendChild(fuellung);

    container.appendChild(balken);


    const hinweis =
      dokument.createElement("div");

    hinweis.id = id + "Hinweis";

    container.appendChild(hinweis);

    return container;

  }


  const rahmen =
    dokument.createElement("div");

  rahmen.className = "fachTagesziele";

  rahmen.appendChild(

    containerErstellen(
      aufgabenId,
      "aufgaben"
    )

  );

  rahmen.appendChild(

    containerErstellen(
      lernzeitId,
      "lernzeit"
    )

  );

  dokument.body.appendChild(rahmen);

  dokument.body.appendChild(

    containerErstellen(
      menuId,
      "lernzeit"
    )

  );


  let sekunden = 90;

  let zielMinuten = 2;

  let vollstaendig = true;

  let berechnungen = 0;


  const testLernzeit = {

    heute() {

      return "2026-12-06";

    },

    berechnen(fach, datum) {

      if (

        fach !== "mathematik" ||
        datum !== "2026-12-06"

      ) {

        throw new Error(
          "Unerwartete Testparameter"
        );

      }

      berechnungen++;

      return {

        sekunden,
        vollstaendig

      };

    },

    zielLesen(fach) {

      if (fach !== "mathematik") {

        throw new Error(
          "Unbekanntes Testfach"
        );

      }

      return zielMinuten;

    }

  };


  function aufgabenAktualisieren(
    erledigt,
    ziel,
    erreicht
  ) {

    const daten =
      fachTagesmissionDaten({

        tagesziel: ziel,

        tagesfortschritt: erledigt,

        tageszielAbgeschlossen:
          erreicht

      });

    return fachTagesmissionDarstellen(

      daten,
      dokument

    );

  }


  function lernzeitAktualisieren() {

    lernzeitContainerAktualisieren(

      dokument,
      testLernzeit

    );

  }


  function element(id, zusatz = "") {

    return dokument.getElementById(

      id + zusatz

    );

  }


  function wert(id) {

    return element(
      id,
      "Wert"
    ).textContent;

  }


  function hinweis(id) {

    return element(
      id,
      "Hinweis"
    ).textContent;

  }


  function prozent(id) {

    return parseFloat(

      element(
        id,
        "Fuellung"
      ).style.width

    );

  }


  function erreicht(id) {

    return element(id)
      .classList.contains("erreicht");

  }


  function balkenSichtbar(id) {

    return !element(
      id,
      "Balken"
    ).hidden;

  }


  function zustand(id) {

    return JSON.stringify({

      wert: wert(id),

      hinweis: hinweis(id),

      prozent: prozent(id),

      erreicht: erreicht(id),

      sichtbar: !element(id).hidden,

      balken: balkenSichtbar(id),

      aria: element(
        id,
        "Balken"
      ).getAttribute("aria-valuenow")

    });

  }


  /* -------------------------------------------------------
     22.2 – Unterschiedliche Fortschritte
     ------------------------------------------------------- */

  console.log(
    "===== A – UNTERSCHIEDLICHE FORTSCHRITTE ====="
  );

  aufgabenAktualisieren(3, 8, false);

  const aufgabenVorher =
    zustand(aufgabenId);

  lernzeitAktualisieren();


  pruefen(

    "A01 – Aufgabenwert unverändert",

    wert(aufgabenId),

    "3 / 8"

  );

  pruefen(

    "A02 – Aufgabenfortschritt korrekt",

    prozent(aufgabenId),

    37.5

  );

  pruefen(

    "A03 – Aufgabenhinweis korrekt",

    hinweis(aufgabenId),

    "Noch 5 Aufgaben"

  );

  pruefen(

    "A04 – Lernzeitwert korrekt",

    wert(lernzeitId),

    "1:30 / 2 Min."

  );

  pruefen(

    "A05 – Lernzeitfortschritt korrekt",

    prozent(lernzeitId),

    75

  );

  pruefen(

    "A06 – Lernzeithinweis korrekt",

    hinweis(lernzeitId),

    "Noch 0:30 Min."

  );

  pruefen(

    "A07 – Lernzeit im Menü aktualisiert",

    wert(menuId),

    "1:30 / 2 Min."

  );

  pruefen(

    "A08 – Gesamter Aufgabenzustand unverändert",

    zustand(aufgabenId),

    aufgabenVorher

  );

  pruefen(

    "A09 – Nur zwei Lernzeitcontainer berechnet",

    berechnungen,

    2

  );


  /* -------------------------------------------------------
     22.3 – Erreichtes Lernzeitziel
     ------------------------------------------------------- */

  console.log(
    "===== B – LERNZEITZIEL ERREICHT ====="
  );

  sekunden = 120;

  lernzeitAktualisieren();


  pruefen(

    "B01 – Lernzeitziel erreicht",

    erreicht(lernzeitId),

    true

  );

  pruefen(

    "B02 – Lernzeitbalken vollständig",

    prozent(lernzeitId),

    100

  );

  pruefen(

    "B03 – Lernzeit-Erfolgshinweis",

    hinweis(lernzeitId),

    "✓ Tagesziel erreicht"

  );

  pruefen(

    "B04 – Aufgabenziel weiterhin offen",

    erreicht(aufgabenId),

    false

  );

  pruefen(

    "B05 – Aufgabenanzeige vollständig unverändert",

    zustand(aufgabenId),

    aufgabenVorher

  );

  pruefen(

    "B06 – Lernzeitziel auch im Menü erreicht",

    erreicht(menuId),

    true

  );


  /* -------------------------------------------------------
     22.4 – Erreichtes Aufgabenziel
     ------------------------------------------------------- */

  console.log(
    "===== C – AUFGABENZIEL ERREICHT ====="
  );

  sekunden = 90;

  lernzeitAktualisieren();

  const lernzeitVorher =
    zustand(lernzeitId);

  const menuVorher =
    zustand(menuId);

  aufgabenAktualisieren(8, 8, true);


  pruefen(

    "C01 – Aufgabenziel erreicht",

    erreicht(aufgabenId),

    true

  );

  pruefen(

    "C02 – Aufgabenbalken vollständig",

    prozent(aufgabenId),

    100

  );

  pruefen(

    "C03 – Aufgaben-Erfolgshinweis",

    hinweis(aufgabenId),

    "✓ Tagesziel erreicht"

  );

  pruefen(

    "C04 – Lernzeitziel weiterhin offen",

    erreicht(lernzeitId),

    false

  );

  pruefen(

    "C05 – Lernzeitanzeige unverändert",

    zustand(lernzeitId),

    lernzeitVorher

  );

  pruefen(

    "C06 – Lernzeit im Menü unverändert",

    zustand(menuId),

    menuVorher

  );


  /* -------------------------------------------------------
     22.5 – Beide Tagesziele erreicht
     ------------------------------------------------------- */

  console.log(
    "===== D – BEIDE TAGESZIELE ERREICHT ====="
  );

  sekunden = 150;

  lernzeitAktualisieren();


  pruefen(

    "D01 – Beide Ziele erreicht",

    erreicht(aufgabenId) &&
    erreicht(lernzeitId),

    true

  );

  pruefen(

    "D02 – Lernzeitbalken begrenzt",

    prozent(lernzeitId),

    100

  );

  pruefen(

    "D03 – Tatsächliche Lernzeit erhalten",

    wert(lernzeitId),

    "2:30 / 2 Min."

  );

  pruefen(

    "D04 – Aufgabenwert bleibt erhalten",

    wert(aufgabenId),

    "8 / 8"

  );


  /* -------------------------------------------------------
     22.6 – Deaktiviertes Lernzeitziel
     ------------------------------------------------------- */

  console.log(
    "===== E – LERNZEITZIEL DEAKTIVIERT ====="
  );

  aufgabenAktualisieren(3, 8, false);

  const aufgabenOhneLernzeitziel =
    zustand(aufgabenId);

  zielMinuten = 0;

  lernzeitAktualisieren();


  pruefen(

    "E01 – Lernzeit ohne Ziel sichtbar",

    wert(lernzeitId),

    "2:30 Min."

  );

  pruefen(

    "E02 – Lernzeitbalken ausgeblendet",

    balkenSichtbar(lernzeitId),

    false

  );

  pruefen(

    "E03 – Kein Lernzeit-Erfolgsstatus",

    erreicht(lernzeitId),

    false

  );

  pruefen(

    "E04 – Hinweis ohne Lernzeitziel",

    hinweis(lernzeitId),

    "Kein Lernzeitziel festgelegt"

  );

  pruefen(

    "E05 – Aufgabenziel vollständig unverändert",

    zustand(aufgabenId),

    aufgabenOhneLernzeitziel

  );


  /* -------------------------------------------------------
     22.7 – Unvollständige Lernzeitdaten
     ------------------------------------------------------- */

  console.log(
    "===== F – UNVOLLSTÄNDIGE LERNZEITDATEN ====="
  );

  zielMinuten = 2;

  vollstaendig = false;

  lernzeitAktualisieren();


  pruefen(

    "F01 – Unvollständige Daten gekennzeichnet",

    hinweis(lernzeitId),

    "Tagesdaten noch nicht vollständig geladen"

  );

  pruefen(

    "F02 – Kein falscher Lernzeiterfolg",

    erreicht(lernzeitId),

    false

  );

  pruefen(

    "F03 – Lernzeitbalken ausgeblendet",

    balkenSichtbar(lernzeitId),

    false

  );

  pruefen(

    "F04 – Aufgabenanzeige unverändert",

    zustand(aufgabenId),

    aufgabenOhneLernzeitziel

  );


  /* -------------------------------------------------------
     22.8 – Wiederholte Aktualisierungen
     ------------------------------------------------------- */

  console.log(
    "===== G – WIEDERHOLTE AKTUALISIERUNGEN ====="
  );

  vollstaendig = true;

  berechnungen = 0;

  let aufgabenUnveraendert = true;

  let lernzeitUnveraendert = true;


  for (let i = 1; i <= 20; i++) {

    aufgabenAktualisieren(

      i % 8,

      8,

      false

    );

    const vorherAufgaben =
      zustand(aufgabenId);

    sekunden = i * 10;

    lernzeitAktualisieren();

    if (

      zustand(aufgabenId) !==
      vorherAufgaben

    ) {

      aufgabenUnveraendert = false;

    }

    const vorherLernzeit =
      zustand(lernzeitId);

    aufgabenAktualisieren(

      (i + 1) % 8,

      8,

      false

    );

    if (

      zustand(lernzeitId) !==
      vorherLernzeit

    ) {

      lernzeitUnveraendert = false;

    }

  }


  pruefen(

    "G01 – Aufgaben bei 20 Lernzeitupdates unverändert",

    aufgabenUnveraendert,

    true

  );

  pruefen(

    "G02 – Lernzeit bei 20 Aufgabenupdates unverändert",

    lernzeitUnveraendert,

    true

  );

  pruefen(

    "G03 – Genau 40 Lernzeitberechnungen",

    berechnungen,

    40

  );

  pruefen(

    "G04 – Abschließender Aufgabenwert",

    wert(aufgabenId),

    "5 / 8"

  );

  pruefen(

    "G05 – Abschließender Lernzeitwert",

    wert(lernzeitId),

    "3:20 / 2 Min."

  );

  pruefen(

    "G06 – Menü und Fachkachel synchron",

    wert(menuId),

    wert(lernzeitId)

  );


  /* -------------------------------------------------------
     22.9 – Testergebnis
     ------------------------------------------------------- */

  const bestanden = tests.filter(

    t => t.ok

  ).length;

  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + tests.length +

    " Tagesziel-Integrationstests bestanden."

  );

  console.log(
    "Isoliertes HTML-Testdokument verwendet."
  );

  console.log(
    "Keine echten Serveranfragen ausgeführt."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  return {

    bestanden,

    gesamt: tests.length,

    fehler: tests.filter(
      t => !t.ok
    )

  };

}


/* =========================================================
   23 – HTML-STRUKTURTESTS DER TAGESZIELANZEIGEN
   Version 1.5.2
   ========================================================= */

function fachTageszieleHTMLTesten() {


  /* -------------------------------------------------------
     23.1 – Testumgebung
     ------------------------------------------------------- */

  const tests = [];

  const aufgabenId =
    "fachTagesmissionMathematik";

  const lernzeitId =
    "fachLernzeitMathematik";

  const menuId =
    "menuLernzeitMathematik";


  function pruefen(name, fn) {

    let ok = false;

    let fehler = "";

    try {

      ok = Boolean(fn());

    } catch (e) {

      fehler = e.message;

    }

    tests.push({

      name,
      ok,
      fehler

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")

    );

  }


  function element(id) {

    return document.getElementById(id);

  }


  const aufgaben =
    element(aufgabenId);

  const lernzeit =
    element(lernzeitId);

  const menu =
    element(menuId);

  const rahmen =
    aufgaben?.parentElement;


  /* -------------------------------------------------------
     23.2 – Gemeinsamer Tageszielcontainer
     ------------------------------------------------------- */

  console.log(
    "===== A – GEMEINSAMER TAGESZIELCONTAINER ====="
  );


  pruefen(

    "A01 – Aufgabencontainer vorhanden",

    () => Boolean(aufgaben)

  );


  pruefen(

    "A02 – Lernzeitcontainer vorhanden",

    () => Boolean(lernzeit)

  );


  pruefen(

    "A03 – Gemeinsamer Rahmen vorhanden",

    () => rahmen.classList.contains(
      "fachTagesziele"
    )

  );


  pruefen(

    "A04 – Beide Anzeigen im gleichen Rahmen",

    () => aufgaben.parentElement ===
      lernzeit.parentElement

  );


  pruefen(

    "A05 – Aufgabenanzeige steht zuerst",

    () => rahmen.firstElementChild ===
      aufgaben

  );


  pruefen(

    "A06 – Lernzeitanzeige steht an zweiter Stelle",

    () => aufgaben.nextElementSibling ===
      lernzeit

  );


  pruefen(

    "A07 – Rahmen enthält genau zwei Anzeigen",

    () => rahmen.children.length === 2

  );


  pruefen(

    "A08 – Rahmen innerhalb der Fachkachel",

    () => Boolean(

      rahmen.closest(
        "#faecherseite .fachKachel"
      )

    )

  );


  /* -------------------------------------------------------
     23.3 – Eindeutige Datenattribute
     ------------------------------------------------------- */

  console.log(
    "===== B – DATENATTRIBUTE ====="
  );


  pruefen(

    "B01 – Aufgabenanzeige korrekt gekennzeichnet",

    () => aufgaben.dataset.anzeige ===
      "aufgaben"

  );


  pruefen(

    "B02 – Lernzeitanzeige korrekt gekennzeichnet",

    () => lernzeit.dataset.anzeige ===
      "lernzeit"

  );


  pruefen(

    "B03 – Menüanzeige korrekt gekennzeichnet",

    () => menu.dataset.anzeige ===
      "lernzeit"

  );


  pruefen(

    "B04 – Aufgaben dem Fach Mathematik zugeordnet",

    () => aufgaben.dataset.fach ===
      "mathematik"

  );


  pruefen(

    "B05 – Lernzeit dem Fach Mathematik zugeordnet",

    () => lernzeit.dataset.fach ===
      "mathematik"

  );


  pruefen(

    "B06 – Menü dem Fach Mathematik zugeordnet",

    () => menu.dataset.fach ===
      "mathematik"

  );


  pruefen(

    "B07 – Aufgabencontainer nicht als Lernzeit markiert",

    () => !aufgaben.matches(

      '.fachLernzeit[data-fach][data-anzeige="lernzeit"]'

    )

  );


  pruefen(

    "B08 – Menüanzeige außerhalb des gemeinsamen Rahmens",

    () => !rahmen.contains(menu)

  );


  /* -------------------------------------------------------
     23.4 – Vollständigkeit der Anzeigeelemente
     ------------------------------------------------------- */

  console.log(
    "===== C – ANZEIGEELEMENTE ====="
  );


  function elementeVollstaendig(id) {

    const container = element(id);

    if (!container) return false;

    return [

      "Wert",
      "Balken",
      "Fuellung",
      "Hinweis"

    ].every(zusatz => {

      const kind =
        element(id + zusatz);

      return Boolean(

        kind &&
        container.contains(kind)

      );

    });

  }


  function idsEindeutig(id) {

    return [

      "",
      "Wert",
      "Balken",
      "Fuellung",
      "Hinweis"

    ].every(zusatz => {

      return document.querySelectorAll(

        "#" + id + zusatz

      ).length === 1;

    });

  }


  pruefen(

    "C01 – Aufgabenanzeige vollständig",

    () => elementeVollstaendig(
      aufgabenId
    )

  );


  pruefen(

    "C02 – Lernzeitanzeige vollständig",

    () => elementeVollstaendig(
      lernzeitId
    )

  );


  pruefen(

    "C03 – Menüanzeige vollständig",

    () => elementeVollstaendig(
      menuId
    )

  );


  pruefen(

    "C04 – Alle Aufgaben-IDs eindeutig",

    () => idsEindeutig(
      aufgabenId
    )

  );


  pruefen(

    "C05 – Alle Lernzeit-IDs eindeutig",

    () => idsEindeutig(
      lernzeitId
    )

  );


  pruefen(

    "C06 – Alle Menü-IDs eindeutig",

    () => idsEindeutig(
      menuId
    )

  );


  pruefen(

    "C07 – Überschrift Tagesziel Aufgaben korrekt",

    () => aufgaben.querySelector(

      ".fachLernzeitTitel"

    ).textContent.trim() ===
      "Tagesziel Aufgaben"

  );


  pruefen(

    "C08 – Überschrift Tagesziel Lernzeit korrekt",

    () => lernzeit.querySelector(

      ".fachLernzeitTitel"

    ).textContent.trim() ===
      "Tagesziel Lernzeit"

  );


  /* -------------------------------------------------------
     23.5 – Fortschrittsbalken
     ------------------------------------------------------- */

  console.log(
    "===== D – FORTSCHRITTSBALKEN ====="
  );


  function balkenGueltig(id) {

    const balken =
      element(id + "Balken");

    const fuellung =
      element(id + "Fuellung");

    if (!balken || !fuellung) {

      return false;

    }

    return (

      balken.getAttribute("role") ===
        "progressbar" &&

      balken.getAttribute("aria-valuemin") ===
        "0" &&

      balken.getAttribute("aria-valuemax") ===
        "100" &&

      balken.contains(fuellung)

    );

  }


  pruefen(

    "D01 – Aufgabenbalken korrekt aufgebaut",

    () => balkenGueltig(
      aufgabenId
    )

  );


  pruefen(

    "D02 – Lernzeitbalken korrekt aufgebaut",

    () => balkenGueltig(
      lernzeitId
    )

  );


  pruefen(

    "D03 – Menü-Lernzeitbalken korrekt aufgebaut",

    () => balkenGueltig(
      menuId
    )

  );


  pruefen(

    "D04 – Aufgabenbalken eindeutig beschriftet",

    () => element(

      aufgabenId + "Balken"

    ).getAttribute("aria-label") ===
      "Tagesziel Aufgaben Mathematik"

  );


  pruefen(

    "D05 – Lernzeitbalken eindeutig beschriftet",

    () => element(

      lernzeitId + "Balken"

    ).getAttribute("aria-label") ===
      "Lernzeitziel Mathematik"

  );


  pruefen(

    "D06 – Getrennte Fortschrittsbalken",

    () => element(

      aufgabenId + "Fuellung"

    ) !== element(

      lernzeitId + "Fuellung"

    )

  );


  /* -------------------------------------------------------
     23.6 – Testergebnis
     ------------------------------------------------------- */

  const bestanden = tests.filter(

    t => t.ok

  ).length;


  console.log(
    "========================================"
  );

  console.log(

    bestanden + "/" + tests.length +

    " HTML-Strukturtests bestanden."

  );

  console.log(
    "Tatsächliche HTML-Struktur geprüft."
  );

  console.log(
    "Keine HTML-Elemente verändert."
  );

  console.log(
    "Keine Serveranfragen ausgeführt."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );


  return {

    bestanden,

    gesamt: tests.length,

    fehler: tests.filter(
      t => !t.ok
    )

  };

}


/* =========================================================
   24 – TESTS DER FORTSCHRITTSFARBEN UND TRAININGSREIHENFOLGE
   ========================================================= */
function fortschrittsfarbenTesten() {
  const tests = [];
  const pruefen = (name, ok) => {
    tests.push({name, ok: Boolean(ok)});
    console.log((ok ? "✓ " : "✗ ") + name);
  };
  const balken = document.createElement("div");
  missionsBalkenErfolgSetzen(balken, false);
  pruefen("Offenes Ziel nicht grün", !balken.classList.contains("erreicht"));
  missionsBalkenErfolgSetzen(balken, true);
  pruefen("Erreichtes Ziel grün", balken.classList.contains("erreicht"));
  missionsBalkenErfolgSetzen(balken, false);
  pruefen("Erfolgsfarbe zurückgesetzt", !balken.classList.contains("erreicht"));
  missionsBalkenErfolgSetzen(balken, "true");
  pruefen("Nur bestätigter boolescher Erfolg", !balken.classList.contains("erreicht"));
  const zeit = document.getElementById("trainingLernzeitMathematik");
  const aufgaben = document.getElementById("fortschritt");
  pruefen("Beide Trainingsanzeigen vorhanden", zeit && aufgaben);
  pruefen("Gleiche Statistikkarte", zeit && aufgaben && zeit.parentElement === aufgaben.parentElement);
  pruefen("Lernzeit direkt vor Aufgabenfortschritt", zeit && zeit.nextElementSibling === aufgaben);
  pruefen("Lernzeitkennung unverändert", zeit && zeit.dataset.anzeige === "lernzeit");
  const probe = document.createElement("div");
  const selektor = '[style*="width: 100%"], [style*="width:100%"]';
  probe.style.width = "100%";
  pruefen("Voller Trainingsbalken erfüllt Farbselektor", probe.matches(selektor));
  probe.style.width = "99.9%";
  pruefen("Unvollständiger Trainingsbalken bleibt gold", !probe.matches(selektor));
  probe.style.width = "0%";
  pruefen("Bonus-Neustart bleibt gold", !probe.matches(selektor));
  const bestanden = tests.filter(t => t.ok).length;
  console.log(bestanden + "/" + tests.length + " Fortschrittsfarbentests bestanden.");
  return {bestanden, gesamt: tests.length, fehler: tests.filter(t => !t.ok)};
}

function fachListeAnwenden(liste) {
  if (!Array.isArray(liste)) return;
  const raster=document.querySelector('.faecherRaster');
  if (!raster) return;
  const kacheln=Array.from(raster.querySelectorAll('[data-fach-id]'));
  for(const fach of liste) {
    const k=kacheln.find(e=>e.dataset.fachId===fach.id);
    if(k){ k.hidden=!fach.sichtbar; raster.append(k); }
  }
}
