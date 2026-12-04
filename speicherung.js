
/* =========================================================
   LERNTRAINER – SPEICHERWARTESCHLANGE
   VERSION 1.5.1

   INHALTSVERZEICHNIS

   01 – Variablen und Programmzustände
   02 – Speicherwarteschlange starten
   03 – Warteschlangenverwaltung
   04 – Antwort hinzufügen
   05 – Paketbildung
   06 – Automatische Wiederholung
   07 – Serverkommunikation
   08 – Serverbestätigung überprüfen
   09 – Paket bestätigen
   10 – Fehlerbehandlung
   11 – Speicherung abschließen
   12 – Status und Performance
   13 – Browserereignisse

   ========================================================= */

"use strict";

const Speicherung = {

  /* =======================================================
     01 – VARIABLEN UND PROGRAMMZUSTÄNDE
     ======================================================= */

  version: "1.5.1",

  aktiv: false,

  api: "",
  schluessel: "",

  warteschlange: [],

  maxOffen: 5,
  maxPaket: 10,

  speichert: false,
  blockiert: false,

  aktuellesPaket: null,

  wiederholungsTimer: null,

  wiederholungsIntervall: 2000,
  maxWiederholungsIntervall: 30000,

  fehlerInFolge: 0,
  letzterFehler: "",

  // Rückmeldungen an das Trainingsmodul

  beiBestaetigung: null,
  beiStatus: null,
  beiFehler: null,
  beiAblehnung: null,
  beiLeer: null,

  // Performance

  antwortenAufgenommen: 0,
  antwortenBestaetigt: 0,

  paketeGesendet: 0,
  paketeBestaetigt: 0,

  serverFehler: 0,
  doppelteAntworten: 0,

  serverMillisekunden: 0,
  letzteServerDauer: 0,

  maximaleWarteschlange: 0,

  letzteSpeicherung: null,


  /* =======================================================
     02 – SPEICHERWARTESCHLANGE STARTEN
     ======================================================= */

  starten(api, schluessel, optionen = {}) {

    if (
      this.speichert ||
      this.warteschlange.length > 0
    ) {

      throw new Error(
        "Es sind noch Antworten offen."
      );

    }

    clearTimeout(this.wiederholungsTimer);

    this.wiederholungsTimer = null;

    this.api = api;
    this.schluessel = schluessel;

    this.aktiv = true;
    this.blockiert = false;
    this.speichert = false;

    this.warteschlange = [];
    this.aktuellesPaket = null;

    this.fehlerInFolge = 0;
    this.letzterFehler = "";

    this.limitSetzen(
      optionen.maxOffen ?? 5
    );

    this.beiBestaetigung =
      optionen.beiBestaetigung || null;

    this.beiStatus =
      optionen.beiStatus || null;

    this.beiFehler =
      optionen.beiFehler || null;

    this.beiAblehnung =
      optionen.beiAblehnung || null;

    this.beiLeer =
      optionen.beiLeer || null;

    this.antwortenAufgenommen = 0;
    this.antwortenBestaetigt = 0;

    this.paketeGesendet = 0;
    this.paketeBestaetigt = 0;

    this.serverFehler = 0;
    this.doppelteAntworten = 0;

    this.serverMillisekunden = 0;
    this.letzteServerDauer = 0;

    this.maximaleWarteschlange = 0;
    this.letzteSpeicherung = null;

    this.statusMelden();

    console.log(
      "[Speicherung] Gestartet.",
      "Maximal offen:",
      this.maxOffen
    );

  },

  limitSetzen(wert) {

    const zahl = Number(wert);

    this.maxOffen = Number.isFinite(zahl)

      ? Math.max(
          1,
          Math.min(10, Math.floor(zahl))
        )

      : 5;

  },


  /* =======================================================
     03 – WARTESCHLANGENVERWALTUNG
     ======================================================= */

  antwortId(daten) {

    return (
      daten.trainingsId +
      "|" +
      daten.aufgabenId +
      "|" +
      daten.versuch
    );

  },

  offeneAntworten() {

    return this.warteschlange.length;

  },

  istLeer() {

    return (
      this.warteschlange.length === 0 &&
      !this.speichert
    );

  },

  istVoll() {

    return (
      this.warteschlange.length >=
      this.maxOffen
    );

  },

  kannAufnehmen() {

    return (
      this.aktiv &&
      !this.blockiert &&
      !this.istVoll()
    );

  },

  offeneRichtigeAntworten(modus = null) {

    return this.warteschlange.filter(
      eintrag =>

        eintrag.richtig === true &&

        (
          modus === null ||
          eintrag.daten.modus === modus
        )

    ).length;

  },

  callbackAusfuehren(callback, ...argumente) {

    if (typeof callback !== "function") {
      return;
    }

    try {

      callback(...argumente);

    } catch (fehler) {

      console.error(
        "[Speicherung] Callback-Fehler:",
        fehler
      );

    }

  },

  statusMelden() {

    this.callbackAusfuehren(
      this.beiStatus,
      this.status()
    );

  },


  /* =======================================================
     04 – ANTWORT HINZUFÜGEN
     ======================================================= */

  hinzufuegen(daten, lokalRichtig) {

    if (
      !daten ||
      !daten.trainingsId ||
      !daten.aufgabenId ||
      !Number.isInteger(daten.versuch) ||
      typeof lokalRichtig !== "boolean"
    ) {

      throw new Error(
        "Ungültige Antwort."
      );

    }

    const id = this.antwortId(daten);

    // Doppelte lokale Aufnahme verhindern.

    if (
      this.warteschlange.some(
        eintrag => eintrag.id === id
      )
    ) {

      return false;

    }

    if (!this.kannAufnehmen()) {
      return false;
    }

    // Unabhängige Kopie erstellen.
    // Die aktuelle Aufgabe darf sich ändern,
    // ohne gespeicherte Antworten zu verändern.

    const kopie = JSON.parse(
      JSON.stringify(daten)
    );

    this.warteschlange.push({

      id: id,

      daten: kopie,

      richtig: lokalRichtig,

      aufgenommen: Date.now()

    });

    this.antwortenAufgenommen++;

    this.maximaleWarteschlange = Math.max(

      this.maximaleWarteschlange,

      this.warteschlange.length

    );

    this.statusMelden();

    // Erste Antwort sofort übertragen.
    // Weitere Antworten werden gesammelt,
    // während die Anfrage läuft.

    this.speichern();

    return true;

  },


  /* =======================================================
     05 – PAKETBILDUNG
     ======================================================= */

  paketErstellen() {

    if (!this.warteschlange.length) {
      return [];
    }

    const erster =
      this.warteschlange[0].daten;

    const paket = [];

    for (const eintrag of this.warteschlange) {

      if (paket.length >= this.maxPaket) {
        break;
      }

      if (

        eintrag.daten.trainingsId !==
          erster.trainingsId ||

        eintrag.daten.modus !==
          erster.modus

      ) {

        break;

      }

      paket.push(eintrag);

    }

    return paket;

  },


  /* =======================================================
     06 – AUTOMATISCHE WIEDERHOLUNG
     ======================================================= */

  wiederholungPlanen() {

    if (

      !this.aktiv ||

      this.blockiert ||

      this.wiederholungsTimer !== null ||

      this.warteschlange.length === 0

    ) return;

    const dauer = Math.min(

      this.maxWiederholungsIntervall,

      this.wiederholungsIntervall *

      Math.pow(
        2,
        Math.min(
          4,
          Math.max(0, this.fehlerInFolge - 1)
        )
      )

    );

    this.wiederholungsTimer = setTimeout(

      () => {

        this.wiederholungsTimer = null;

        this.speichern();

      },

      dauer

    );

    console.log(

      "[Speicherung] Neuer Versuch in",

      dauer,

      "ms"

    );

  },

  erneutVersuchen() {

    if (!this.aktiv || this.speichert) {
      return;
    }

    clearTimeout(this.wiederholungsTimer);

    this.wiederholungsTimer = null;

    this.blockiert = false;

    this.speichern();

  },


  /* =======================================================
     07 – SERVERKOMMUNIKATION
     ======================================================= */

  async speichern() {

    if (

      !this.aktiv ||

      this.speichert ||

      this.blockiert ||

      this.wiederholungsTimer !== null ||

      this.warteschlange.length === 0

    ) return;

    // Bei einer fehlgeschlagenen Übertragung
    // exakt dasselbe Paket erneut verwenden.

    const paket = this.aktuellesPaket ||
      this.paketErstellen();

    if (!paket.length) return;

    this.aktuellesPaket = paket;

    this.speichert = true;

    this.paketeGesendet++;

    this.statusMelden();

    const startzeit = performance.now();

    const controller = new AbortController();

    const timeout = setTimeout(

      () => controller.abort(),

      45000

    );

    let erfolgreich = false;

    let ergebnis = null;

    try {

      const body = new URLSearchParams();

      body.set(
        "aktion",
        "antwortpaket_speichern"
      );

      body.set(
        "schluessel",
        this.schluessel
      );

      body.set(

        "daten",

        JSON.stringify({

          antworten: paket.map(
            eintrag => eintrag.daten
          )

        })

      );

      const antwort = await fetch(

        this.api,

        {

          method: "POST",

          body: body,

          cache: "no-store",

          credentials: "omit",

          referrerPolicy: "no-referrer",

          signal: controller.signal

        }

      );

      if (!antwort.ok) {

        throw new Error(
          "Server nicht erreichbar."
        );

      }

      ergebnis = await antwort.json();


      /* ---------------------------------------------------
         07.1 – Abgelehntes Paket
         --------------------------------------------------- */

      if (

        ergebnis.status === "NEUER_TAG" ||

        ergebnis.status === "TAGESZIEL_ERLEDIGT" ||

        ergebnis.status === "VERWEIGERT" ||

        ergebnis.status === "FEHLER"

      ) {

        this.blockiert = true;

        this.letzterFehler =

          ergebnis.meldung ||

          ergebnis.status;

        this.serverFehler++;

        this.callbackAusfuehren(

          this.beiAblehnung,

          ergebnis,

          paket.map(
            eintrag => eintrag.daten
          )

        );

        return;

      }


      /* ---------------------------------------------------
         07.2 – Bestätigung überprüfen
         --------------------------------------------------- */

      this.bestaetigungPruefen(
        paket,
        ergebnis
      );

      this.paketBestaetigen(
        paket,
        ergebnis
      );

      erfolgreich = true;

    } catch (fehler) {

      this.fehlerBehandeln(fehler);

    } finally {

      clearTimeout(timeout);

      this.speichert = false;

      this.letzteServerDauer =
        performance.now() - startzeit;

      this.serverMillisekunden +=
        this.letzteServerDauer;

      this.statusMelden();

      console.log(

        "[Speicherung] Paket:",

        paket.length,

        "Antworten,",

        Math.round(this.letzteServerDauer),

        "ms"

      );

      if (erfolgreich) {

        if (this.warteschlange.length > 0) {

          // Nächstes Paket ohne künstliche
          // Wartezeit übertragen.

          this.speichern();

        } else {

          this.callbackAusfuehren(
            this.beiLeer,
            this.status()
          );

        }

      } else if (!this.blockiert) {

        this.wiederholungPlanen();

      }

    }

  },


  /* =======================================================
     08 – SERVERBESTÄTIGUNG ÜBERPRÜFEN
     ======================================================= */

  bestaetigungPruefen(paket, ergebnis) {

    if (

      !ergebnis ||

      ergebnis.status !== "OK" ||

      !ergebnis.stand ||

      !Array.isArray(ergebnis.ergebnisse) ||

      ergebnis.ergebnisse.length !==
        paket.length

    ) {

      throw new Error(
        "Unvollständige Serverbestätigung."
      );

    }

    for (let i = 0; i < paket.length; i++) {

      const lokal = paket[i];

      const server =
        ergebnis.ergebnisse[i];

      if (

        !server ||

        server.status !== "OK" ||

        server.aufgabenId !==
          lokal.daten.aufgabenId ||

        server.versuch !==
          lokal.daten.versuch ||

        typeof server.richtig !== "boolean" ||

        typeof server.hilfe !== "boolean" ||

        typeof server.doppelt !== "boolean" ||

        !Number.isFinite(server.goldNeu) ||

        server.goldNeu < 0

      ) {

        throw new Error(
          "Ungültige Antwortbestätigung."
        );

      }

      // Lokale und serverseitige Prüfung
      // müssen übereinstimmen.

      if (server.richtig !== lokal.richtig) {

        this.blockiert = true;

        throw new Error(
          "Lokale und serverseitige " +
          "Antwortprüfung unterscheiden sich."
        );

      }

      const hilfeErwartet =

        !lokal.richtig &&

        lokal.daten.versuch === 3;

      if (server.hilfe !== hilfeErwartet) {

        this.blockiert = true;

        throw new Error(
          "Abweichende Hilfebewertung."
        );

      }

    }

  },


  /* =======================================================
     09 – PAKET BESTÄTIGEN
     ======================================================= */

  paketBestaetigen(paket, ergebnis) {

    // Zunächst sicherstellen, dass alle
    // bestätigten Antworten noch am Anfang
    // der Warteschlange stehen.

    for (let i = 0; i < paket.length; i++) {

      if (

        !this.warteschlange[i] ||

        this.warteschlange[i].id !==
          paket[i].id

      ) {

        this.blockiert = true;

        throw new Error(
          "Warteschlangenreihenfolge verändert."
        );

      }

    }

    const bestaetigungen = paket.map(

      (eintrag, i) => ({

        id: eintrag.id,

        daten: eintrag.daten,

        ergebnis: ergebnis.ergebnisse[i]

      })

    );

    // Ausschließlich bestätigte Antworten
    // aus der Warteschlange entfernen.

    this.warteschlange.splice(
      0,
      paket.length
    );

    this.antwortenBestaetigt +=
      paket.length;

    this.paketeBestaetigt++;

    this.doppelteAntworten +=

      bestaetigungen.filter(

        eintrag =>
          eintrag.ergebnis.doppelt

      ).length;

    this.aktuellesPaket = null;

    this.fehlerInFolge = 0;

    this.letzterFehler = "";

    this.letzteSpeicherung =
      new Date().toISOString();

    // Gold und Serverstand werden vom
    // Trainingsmodul übernommen.

    this.callbackAusfuehren(

      this.beiBestaetigung,

      bestaetigungen,

      ergebnis.stand

    );

  },


  /* =======================================================
     10 – FEHLERBEHANDLUNG
     ======================================================= */

  fehlerBehandeln(fehler) {

    this.serverFehler++;

    this.fehlerInFolge++;

    this.letzterFehler =

      fehler.message ||

      String(fehler);

    console.error(

      "[Speicherung] Fehler:",

      this.letzterFehler

    );

    // Keine Antwort löschen.
    // Keine Goldbuchung lokal vornehmen.

    this.callbackAusfuehren(

      this.beiFehler,

      this.letzterFehler,

      this.status()

    );

  },


  /* =======================================================
     11 – SPEICHERUNG ABSCHLIESSEN
     ======================================================= */

  abschliessen() {

    if (!this.istLeer()) {

      this.speichern();

      return false;

    }

    clearTimeout(this.wiederholungsTimer);

    this.wiederholungsTimer = null;

    this.aktiv = false;

    this.statusMelden();

    return true;

  },


  /* =======================================================
     12 – STATUS UND PERFORMANCE
     ======================================================= */

  status() {

    return {

      version: this.version,

      aktiv: this.aktiv,

      speichert: this.speichert,

      blockiert: this.blockiert,

      offen: this.offeneAntworten(),

      maximum: this.maxOffen,

      voll: this.istVoll(),

      leer: this.istLeer(),

      paketgroesse: this.aktuellesPaket

        ? this.aktuellesPaket.length

        : 0,

      fehlerInFolge: this.fehlerInFolge,

      letzterFehler: this.letzterFehler,

      letzteSpeicherung:
        this.letzteSpeicherung

    };

  },

  performanceStatistik() {

    return {

      version: this.version,

      antwortenAufgenommen:
        this.antwortenAufgenommen,

      antwortenBestaetigt:
        this.antwortenBestaetigt,

      paketeGesendet:
        this.paketeGesendet,

      paketeBestaetigt:
        this.paketeBestaetigt,

      serverFehler:
        this.serverFehler,

      doppelteAntworten:
        this.doppelteAntworten,

      durchschnittAntwortenProPaket:

        this.paketeBestaetigt > 0

          ? Math.round(

              this.antwortenBestaetigt /

              this.paketeBestaetigt * 100

            ) / 100

          : 0,

      durchschnittServerMillisekunden:

        this.paketeGesendet > 0

          ? Math.round(

              this.serverMillisekunden /

              this.paketeGesendet

            )

          : 0,

      letzteServerMillisekunden:

        Math.round(
          this.letzteServerDauer
        ),

      maximaleWarteschlange:
        this.maximaleWarteschlange,

      offeneAntworten:
        this.offeneAntworten(),

      letzteSpeicherung:
        this.letzteSpeicherung

    };

  }

};


/* =========================================================
   13 – BROWSEREREIGNISSE
   ========================================================= */

// Nach Wiederherstellung der Verbindung
// offene Antworten erneut übertragen.

window.addEventListener("online", () => {

  if (

    Speicherung.aktiv &&

    !Speicherung.blockiert &&

    !Speicherung.istLeer()

  ) {

    Speicherung.erneutVersuchen();

  }

});


// Bei Rückkehr in den Lerntrainer
// offene Übertragungen fortsetzen.

document.addEventListener(

  "visibilitychange",

  () => {

    if (

      !document.hidden &&

      Speicherung.aktiv &&

      !Speicherung.blockiert &&

      !Speicherung.istLeer()

    ) {

      Speicherung.erneutVersuchen();

    }

  }

);


// Warnung beim Verlassen der Seite,
// sofern der Browser diese unterstützt.

window.addEventListener(

  "beforeunload",

  event => {

    if (Speicherung.istLeer()) {
      return;
    }

    event.preventDefault();

    event.returnValue = "";

  }

);


console.log(
  "Speicherung – Version 1.5.1 geladen."
);


/* =========================================================
   ENDE – SPEICHERWARTESCHLANGE VERSION 1.5.1
   ========================================================= */

