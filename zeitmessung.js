
/* =========================================
   LERNTRAINER – ZEITERFASSUNG 1.5
   ========================================= */

"use strict";

const Zeitmessung = {

  aktiv: false,

  api: "",
  schluessel: "",

  sitzungsId: "",

  bereich: "menue",
  fach: "",
  kategorie: "",
  modus: "",

  letzterZeitpunkt: 0,
  letzteInteraktion: 0,

  inaktivNach: 300000,
  speicherIntervall: 30000,

  timer: null,
  speicherTimer: null,

  warteschlange: [],
  restzeiten: new Map(),

  speichert: false,
  sichtbar: true,
  angehalten: false,

  letzteSpeicherung: null,
  letzterFehler: "",


  /* =====================================
     INITIALISIERUNG
     ===================================== */

  starten(api, schluessel) {

    if (this.aktiv) return;

    if (!api || !schluessel) return;

    this.api = api;
    this.schluessel = schluessel;

    this.sitzungsId = this.idErstellen();

    this.bereich = "menue";
    this.fach = "";
    this.kategorie = "";
    this.modus = "";

    this.letzterZeitpunkt = Date.now();
    this.letzteInteraktion = Date.now();

    this.sichtbar = !document.hidden;
    this.angehalten = false;

    this.aktiv = true;

    this.ereignisseEinrichten();

    this.timer = setInterval(
      () => this.erfassen(),
      1000
    );

    this.speicherTimer = setInterval(
      () => this.speichern(),
      this.speicherIntervall
    );

    console.log(
      "Zeiterfassung 1.5 gestartet."
    );

  },


  /* =====================================
     EINDEUTIGE IDs
     ===================================== */

  idErstellen() {

    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {

      return crypto.randomUUID();

    }

    return Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2) +
      "-" +
      Math.random().toString(36).slice(2);

  },


  /* =====================================
     DATUM – DEUTSCHE ZEITZONE
     ===================================== */

  datumText(zeitpunkt = Date.now()) {

    const teile = new Intl.DateTimeFormat(
      "de-DE",
      {
        timeZone: "Europe/Berlin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(
      new Date(zeitpunkt)
    );

    const wert = typ =>
      teile.find(
        teil => teil.type === typ
      )?.value;

    return wert("year") +
      "-" +
      wert("month") +
      "-" +
      wert("day");

  },


  /* =====================================
     ZEITERFASSUNG
     ===================================== */

  erfassen() {

    if (!this.aktiv) return;

    const jetzt = Date.now();

    const vorher = this.letzterZeitpunkt;

    this.letzterZeitpunkt = jetzt;

    if (
      !this.sichtbar ||
      this.angehalten
    ) return;

    const differenz = jetzt - vorher;

    // Unplausible Zeitabstände ignorieren.
    // Verhindert lange Zeitbuchungen nach
    // Standby oder eingefrorenen Browsern.

    if (
      differenz <= 0 ||
      differenz > 5000
    ) return;

    const inaktivAb =
      this.letzteInteraktion +
      this.inaktivNach;

    const ende = Math.min(
      jetzt,
      inaktivAb
    );

    if (ende <= vorher) return;

    this.zeitAufteilen(
      vorher,
      ende
    );

  },


  /* =====================================
     TAGESWECHSEL BERÜCKSICHTIGEN
     ===================================== */

  zeitAufteilen(start, ende) {

    const startDatum =
      this.datumText(start);

    const endeDatum =
      this.datumText(ende);

    if (startDatum === endeDatum) {

      this.zeitHinzufuegen(
        startDatum,
        ende - start
      );

      return;

    }

    // Zeitpunkt des Tageswechsels suchen.

    let links = start;
    let rechts = ende;

    while (rechts - links > 1) {

      const mitte = Math.floor(
        (links + rechts) / 2
      );

      if (
        this.datumText(mitte) === startDatum
      ) {

        links = mitte;

      } else {

        rechts = mitte;

      }

    }

    this.zeitHinzufuegen(
      startDatum,
      rechts - start
    );

    this.zeitHinzufuegen(
      endeDatum,
      ende - rechts
    );

  },


  /* =====================================
     ZEITBLÖCKE SAMMELN
     ===================================== */

  zeitHinzufuegen(datum, millisekunden) {

    if (millisekunden <= 0) return;

    const daten = {

      datum: datum,
      fach: this.fach,
      kategorie: this.kategorie,
      modus: this.modus,
      bereich: this.bereich

    };

    const key = JSON.stringify(daten);

    const vorhanden =
      this.restzeiten.get(key);

    if (vorhanden) {

      vorhanden.millisekunden +=
        millisekunden;

    } else {

      this.restzeiten.set(
        key,
        {
          ...daten,
          millisekunden: millisekunden
        }
      );

    }

  },


  /* =====================================
     ZEITBLÖCKE ABSCHLIESSEN
     ===================================== */

  zeitbloeckeErstellen() {

    for (
      const [key, daten]
      of this.restzeiten
    ) {

      let sekunden = Math.floor(
        daten.millisekunden / 1000
      );

      if (sekunden < 1) continue;

      daten.millisekunden -=
        sekunden * 1000;

      while (sekunden > 0) {

        const blockSekunden = Math.min(
          sekunden,
          60
        );

        this.warteschlange.push({

          datum: daten.datum,

          sitzungsId: this.sitzungsId,

          zeitblockId: this.idErstellen(),

          fach: daten.fach,

          kategorie: daten.kategorie,

          modus: daten.modus,

          bereich: daten.bereich,

          sekunden: blockSekunden

        });

        sekunden -= blockSekunden;

      }

      if (daten.millisekunden === 0) {

        this.restzeiten.delete(key);

      }

    }

  },


  /* =====================================
     BEREICH WECHSELN
     ===================================== */

  bereichSetzen(
    bereich,
    fach = "",
    kategorie = "",
    modus = ""
  ) {

    if (!this.aktiv) return;

    if (
      !["menue", "training", "pause"]
        .includes(bereich)
    ) return;

    if (
      this.bereich === bereich &&
      this.fach === fach &&
      this.kategorie === kategorie &&
      this.modus === modus
    ) return;

    this.erfassen();

    this.bereich = bereich;
    this.fach = fach;
    this.kategorie = kategorie;
    this.modus = modus;

    this.letzterZeitpunkt = Date.now();

    this.zeitbloeckeErstellen();

  },


  /* =====================================
     MENÜZEIT
     ===================================== */

  menue(fach = "") {

    this.bereichSetzen(
      "menue",
      fach,
      "",
      ""
    );

  },


  /* =====================================
     AKTIVE LERNZEIT
     ===================================== */

  training(
    fach,
    kategorie,
    modus
  ) {

    this.bereichSetzen(
      "training",
      fach,
      kategorie,
      modus
    );

  },


  /* =====================================
     PAUSENZEIT
     ===================================== */

  pause(
    fach = this.fach,
    kategorie = this.kategorie,
    modus = this.modus
  ) {

    this.bereichSetzen(
      "pause",
      fach,
      kategorie,
      modus
    );

  },


  /* =====================================
     ERFASSUNG UNTERBRECHEN
     ===================================== */

  unterbrechen() {

    if (!this.aktiv) return;

    this.erfassen();

    this.angehalten = true;

    this.zeitbloeckeErstellen();

  },


  /* =====================================
     ERFASSUNG FORTSETZEN
     ===================================== */

  fortsetzen() {

    if (!this.aktiv) return;

    this.angehalten = false;

    this.letzterZeitpunkt = Date.now();

    this.letzteInteraktion = Date.now();

  },


  /* =====================================
     BENUTZERINTERAKTION
     ===================================== */

  interaktion() {

    if (!this.aktiv) return;

    this.erfassen();

    this.letzteInteraktion = Date.now();

  },


  /* =====================================
     ZEITDATEN SPEICHERN
     ===================================== */

  async speichern() {

    if (!this.aktiv) return;

    this.erfassen();

    this.zeitbloeckeErstellen();

    if (this.speichert) return;

    if (!this.warteschlange.length) return;

    this.speichert = true;

    const bloecke =
      this.warteschlange.slice(0, 100);

    const parameter =
      new URLSearchParams();

    parameter.set(
      "aktion",
      "zeit_speichern"
    );

    parameter.set(
      "schluessel",
      this.schluessel
    );

    parameter.set(
      "daten",
      JSON.stringify({
        bloecke: bloecke
      })
    );

    const controller =
      new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      45000
    );

    try {

      const antwort = await fetch(
        this.api,
        {

          method: "POST",

          body: parameter,

          cache: "no-store",

          credentials: "omit",

          referrerPolicy: "no-referrer",

          redirect: "follow",

          signal: controller.signal

        }
      );

      if (!antwort.ok) {

        throw new Error(
          "Zeitserver nicht erreichbar."
        );

      }

      const daten = await antwort.json();

      if (daten.status !== "OK") {

        throw new Error(
          daten.meldung ||
          "Zeitdaten nicht gespeichert."
        );

      }

      // Nur bestätigte Zeitblöcke entfernen.
      // Bei einem Fehler bleiben sie erhalten.

      const ids = new Set(
        bloecke.map(
          block => block.zeitblockId
        )
      );

      this.warteschlange =
        this.warteschlange.filter(
          block => !ids.has(
            block.zeitblockId
          )
        );

      this.letzteSpeicherung =
        new Date().toISOString();

      this.letzterFehler = "";

      console.log(
        "Zeitdaten gespeichert:",
        bloecke.length,
        "Zeitblöcke"
      );

    } catch (fehler) {

      this.letzterFehler =
        fehler.message;

      console.warn(
        "Zeitdaten warten auf Übertragung:",
        fehler.message
      );

    } finally {

      clearTimeout(timeout);

      this.speichert = false;

    }

  },


  /* =====================================
     SPEICHERUNG BEIM VERLASSEN
     ===================================== */

  beimVerlassenSpeichern() {

    if (!this.aktiv) return;

    this.erfassen();

    this.zeitbloeckeErstellen();

    if (!this.warteschlange.length) return;

    if (
      typeof navigator.sendBeacon !==
      "function"
    ) return;

    const parameter =
      new URLSearchParams();

    parameter.set(
      "aktion",
      "zeit_speichern"
    );

    parameter.set(
      "schluessel",
      this.schluessel
    );

    parameter.set(
      "daten",
      JSON.stringify({

        bloecke:
          this.warteschlange.slice(0, 100)

      })
    );

    try {

      navigator.sendBeacon(
        this.api,
        parameter
      );

      // Warteschlange nicht löschen:
      // sendBeacon bestätigt nur die Übergabe,
      // nicht die Speicherung im Backend.

    } catch {

      // Browser unterstützt Übertragung
      // beim Verlassen nicht zuverlässig.

    }

  },


  /* =====================================
     BROWSEREREIGNISSE
     ===================================== */

  ereignisseEinrichten() {

    const interaktion =
      () => this.interaktion();

    document.addEventListener(
      "pointerdown",
      interaktion,
      { passive: true }
    );

    document.addEventListener(
      "touchstart",
      interaktion,
      { passive: true }
    );

    document.addEventListener(
      "keydown",
      interaktion
    );

    document.addEventListener(
      "scroll",
      interaktion,
      { passive: true }
    );

    document.addEventListener(
      "visibilitychange",
      () => {

        if (!this.aktiv) return;

        if (document.hidden) {

          this.erfassen();

          this.sichtbar = false;

          this.beimVerlassenSpeichern();

        } else {

          this.sichtbar = true;

          this.letzterZeitpunkt =
            Date.now();

          this.letzteInteraktion =
            Date.now();

          this.speichern();

        }

      }
    );

    window.addEventListener(
      "pagehide",
      () => {

        this.beimVerlassenSpeichern();

        this.sichtbar = false;

      }
    );

    window.addEventListener(
      "pageshow",
      () => {

        if (!this.aktiv) return;

        this.sichtbar = !document.hidden;

        this.letzterZeitpunkt =
          Date.now();

        this.letzteInteraktion =
          Date.now();

      }
    );

    window.addEventListener(
      "online",
      () => this.speichern()
    );

  },


  /* =====================================
     DIAGNOSE UND FUNKTIONSTESTS
     ===================================== */

  status() {

    this.erfassen();

    const jetzt = Date.now();

    return {

      aktiv: this.aktiv,

      bereich: this.bereich,

      fach: this.fach,

      kategorie: this.kategorie,

      modus: this.modus,

      sichtbar: this.sichtbar,

      angehalten: this.angehalten,

      inaktiv:
        jetzt - this.letzteInteraktion >=
        this.inaktivNach,

      wartendeBloecke:
        this.warteschlange.length,

      wartendeSekunden:
        this.warteschlange.reduce(
          (summe, block) =>
            summe + block.sekunden,
          0
        ),

      nochNichtGebuchteSekunden:
        Math.floor(
          [...this.restzeiten.values()]
            .reduce(
              (summe, block) =>
                summe + block.millisekunden,
              0
            ) / 1000
        ),

      speichert: this.speichert,

      letzteSpeicherung:
        this.letzteSpeicherung,

      letzterFehler:
        this.letzterFehler

    };

  }

};

