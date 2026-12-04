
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
  beiAblauf: null,

  // Performance und Speicherung

  antwortenAufgenommen: 0,
  antwortenBestaetigt: 0,
  antwortenAbgelaufen: 0,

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

  // -------------------------------------------------------
  // 02.1 – Neue Sitzung vorbereiten
  // -------------------------------------------------------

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


    // -----------------------------------------------------
    // 02.2 – Rückmeldungen registrieren
    // -----------------------------------------------------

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

    this.beiAblauf =
      optionen.beiAblauf || null;


    // -----------------------------------------------------
    // 02.3 – Statistik zurücksetzen
    // -----------------------------------------------------

    this.antwortenAufgenommen = 0;
    this.antwortenBestaetigt = 0;
    this.antwortenAbgelaufen = 0;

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


  // -------------------------------------------------------
  // 02.4 – Warteschlangenlimit einstellen
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // 03.1 – Eindeutige Antwort-ID
  // -------------------------------------------------------

  antwortId(daten) {

    return (
      daten.trainingsId +
      "|" +
      daten.aufgabenId +
      "|" +
      daten.versuch
    );

  },


  // -------------------------------------------------------
  // 03.2 – Zustand der Warteschlange
  // -------------------------------------------------------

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


  // -------------------------------------------------------
  // 03.3 – Noch nicht bestätigte richtige Antworten
  // -------------------------------------------------------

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


  // -------------------------------------------------------
  // 03.4 – Rückmeldungen ausführen
  // -------------------------------------------------------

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

    // -----------------------------------------------------
    // 04.1 – Antwortdaten überprüfen
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 04.2 – Doppelte Aufnahme verhindern
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 04.3 – Unabhängige Antwortkopie speichern
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 04.4 – Übertragung starten
    // -----------------------------------------------------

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

  // -------------------------------------------------------
  // 06.1 – Wiederholung mit steigender Wartezeit
  //
  // 2, 4, 8, 16 und maximal 30 Sekunden
  // -------------------------------------------------------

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


  // -------------------------------------------------------
  // 06.2 – Sofortige Wiederholung
  // -------------------------------------------------------

  erneutVersuchen() {

    if (
      !this.aktiv ||
      this.speichert ||
      this.warteschlange.length === 0
    ) {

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

    // -----------------------------------------------------
    // 07.1 – Parallele Antwortanfragen verhindern
    // -----------------------------------------------------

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

      // ---------------------------------------------------
      // 07.2 – Serveranfrage vorbereiten
      // ---------------------------------------------------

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


      // ---------------------------------------------------
      // 07.3 – Paket übertragen
      // ---------------------------------------------------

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

      if (!ergebnis || !ergebnis.status) {

        throw new Error(
          "Ungültige Serverantwort."
        );

      }


      // ---------------------------------------------------
      // 07.4 – Vorübergehende Serverfehler
      // ---------------------------------------------------

      if (

        ergebnis.status === "FEHLER" ||

        ergebnis.status === "SERVER_BESCHAEFTIGT" ||

        ergebnis.status === "WIEDERHOLEN"

      ) {

        throw new Error(

          ergebnis.meldung ||

          "Vorübergehender Serverfehler."

        );

      }


      // ---------------------------------------------------
      // 07.5 – Dauerhaft abgelehntes Paket
      // ---------------------------------------------------

      if (

        ergebnis.status === "NEUER_TAG" ||

        ergebnis.status === "TAGESZIEL_ERLEDIGT" ||

        ergebnis.status === "VERWEIGERT" ||

        ergebnis.status === "UNGUELTIG"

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


      // ---------------------------------------------------
      // 07.6 – Serverbestätigung überprüfen
      // ---------------------------------------------------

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

      // ---------------------------------------------------
      // 07.7 – Anfrage abschließen
      // ---------------------------------------------------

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


      // ---------------------------------------------------
      // 07.8 – Nächstes Paket oder Wiederholung
      // ---------------------------------------------------

      if (erfolgreich) {

        if (this.warteschlange.length > 0) {

          this.speichern();

        } else if (this.istLeer()) {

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

    // -----------------------------------------------------
    // 08.1 – Vollständigkeit des Pakets
    // -----------------------------------------------------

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


      // ---------------------------------------------------
      // 08.2 – Eindeutige Zuordnung überprüfen
      // ---------------------------------------------------

      if (

        !server ||

        server.aufgabenId !==
          lokal.daten.aufgabenId ||

        server.versuch !==
          lokal.daten.versuch

      ) {

        throw new Error(
          "Antwortbestätigung nicht zuordenbar."
        );

      }


      // ---------------------------------------------------
      // 08.3 – Abgelaufene Tagestrainingsantwort
      // ---------------------------------------------------

      if (server.status === "ABGELAUFEN") {

        if (

          lokal.daten.modus !== "tag" ||

          server.goldNeu !== 0

        ) {

          this.blockiert = true;

          throw new Error(
            "Ungültige Ablaufbestätigung."
          );

        }

        // Diese Antwort wurde nicht gespeichert.
        // Keine Prüfung von richtig oder Hilfe nötig.

        continue;

      }


      // ---------------------------------------------------
      // 08.4 – Reguläre Antwortbestätigung
      // ---------------------------------------------------

      if (

        server.status !== "OK" ||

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


      // ---------------------------------------------------
      // 08.5 – Lokale und serverseitige Prüfung
      // ---------------------------------------------------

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

    // -----------------------------------------------------
    // 09.1 – Warteschlangenreihenfolge überprüfen
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 09.2 – Bestätigte und abgelaufene Antworten trennen
    // -----------------------------------------------------

    const rueckmeldungen = paket.map(

      (eintrag, i) => ({

        id: eintrag.id,

        daten: eintrag.daten,

        ergebnis: ergebnis.ergebnisse[i]

      })

    );

    const bestaetigungen =
      rueckmeldungen.filter(

        eintrag =>
          eintrag.ergebnis.status === "OK"

      );

    const abgelaufen =
      rueckmeldungen.filter(

        eintrag =>
          eintrag.ergebnis.status === "ABGELAUFEN"

      );


    // -----------------------------------------------------
    // 09.3 – Abgearbeitetes Paket entfernen
    // -----------------------------------------------------

    // Ausschließlich Antworten entfernen,
    // deren Serverstatus eindeutig geklärt ist.

    this.warteschlange.splice(
      0,
      paket.length
    );

    this.antwortenBestaetigt +=
      bestaetigungen.length;

    this.antwortenAbgelaufen +=
      abgelaufen.length;

    this.paketeBestaetigt++;

    this.doppelteAntworten +=

      bestaetigungen.filter(

        eintrag =>
          eintrag.ergebnis.doppelt === true

      ).length;


    // -----------------------------------------------------
    // 09.4 – Speicherzustand aktualisieren
    // -----------------------------------------------------

    this.aktuellesPaket = null;

    this.fehlerInFolge = 0;

    this.letzterFehler = "";

    this.blockiert = false;

    if (bestaetigungen.length > 0) {

      this.letzteSpeicherung =
        new Date().toISOString();

    }


    // -----------------------------------------------------
    // 09.5 – Abgelaufene Antworten melden
    // -----------------------------------------------------

    if (abgelaufen.length > 0) {

      console.log(

        "[Speicherung]",

        abgelaufen.length,

        "Antworten wegen Tageswechsel verfallen."

      );

      this.callbackAusfuehren(

        this.beiAblauf,

        abgelaufen,

        ergebnis.stand

      );

    }


    // -----------------------------------------------------
    // 09.6 – Bestätigte Antworten und Serverstand melden
    // -----------------------------------------------------

    // Der Serverstand wird auch dann übernommen,
    // wenn alle Antworten des Pakets verfallen sind.
    //
    // Abgelaufene Antworten gelangen nicht in die
    // reguläre Goldbestätigung.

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

    // Bei Übertragungsfehlern:
    //
    // Keine Antwort löschen.
    // Keine Goldbuchung lokal vornehmen.
    // Dasselbe Paket erneut übertragen.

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

  // -------------------------------------------------------
  // 12.1 – Aktueller Speicherstatus
  // -------------------------------------------------------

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

      antwortenAbgelaufen:
        this.antwortenAbgelaufen,

      fehlerInFolge: this.fehlerInFolge,

      letzterFehler: this.letzterFehler,

      letzteSpeicherung:
        this.letzteSpeicherung

    };

  },


  // -------------------------------------------------------
  // 12.2 – Performance-Statistik
  // -------------------------------------------------------

  performanceStatistik() {

    const abgearbeitet =

      this.antwortenBestaetigt +

      this.antwortenAbgelaufen;

    return {

      version: this.version,

      antwortenAufgenommen:
        this.antwortenAufgenommen,

      antwortenBestaetigt:
        this.antwortenBestaetigt,

      antwortenAbgelaufen:
        this.antwortenAbgelaufen,

      antwortenAbgearbeitet:
        abgearbeitet,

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

              abgearbeitet /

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

// ---------------------------------------------------------
// 13.1 – Internetverbindung wiederhergestellt
// ---------------------------------------------------------

window.addEventListener("online", () => {

  if (

    Speicherung.aktiv &&

    !Speicherung.blockiert &&

    !Speicherung.istLeer()

  ) {

    Speicherung.erneutVersuchen();

  }

});


// ---------------------------------------------------------
// 13.2 – Rückkehr in den Lerntrainer
// ---------------------------------------------------------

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


// ---------------------------------------------------------
// 13.3 – Warnung beim Verlassen der Seite
// ---------------------------------------------------------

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


// ---------------------------------------------------------
// 13.4 – Moduldiagnose
// ---------------------------------------------------------

console.log(
  "Speicherung – Version 1.5.1 geladen."
);


/* =========================================================
   ENDE – SPEICHERWARTESCHLANGE VERSION 1.5.1
   ========================================================= */
