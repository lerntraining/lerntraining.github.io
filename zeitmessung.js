
/* =========================================
   LERNTRAINER – ZEITERFASSUNG 1.5
   Vorläufige und bestätigte Nutzungszeit
   ========================================= */

"use strict";

const Zeitmessung = {

  aktiv: false,

  api: "",
  schluessel: "",

  sitzungsId: "",
  intervallId: "",

  bereich: "menue",
  fach: "",
  kategorie: "",
  modus: "",

  inaktivNach: 300000,
  speicherIntervall: 30000,

  letzterZeitpunkt: 0,
  letzteInteraktion: 0,

  sichtbar: true,
  angehalten: false,
  inaktiv: false,

  timer: null,
  speicherTimer: null,

  speichert: false,

  zeitbloecke: new Map(),
  warteschlange: new Map(),

  letzteSpeicherung: null,
  letzterFehler: "",

  beiInaktivitaet: null,


  /* =====================================
     INITIALISIERUNG
     ===================================== */

  starten(api, schluessel, optionen = {}) {

    if (this.aktiv) return;
    if (!api || !schluessel) return;

    this.api = api;
    this.schluessel = schluessel;

    this.sitzungsId = this.idErstellen();
    this.intervallId = this.idErstellen();

    this.inaktivitaetsgrenzeSetzen(
      optionen.inaktivitaetsgrenze ?? 5
    );

    this.beiInaktivitaet =
      typeof optionen.beiInaktivitaet === "function"
        ? optionen.beiInaktivitaet
        : null;

    this.letzterZeitpunkt = Date.now();
    this.letzteInteraktion = Date.now();

    this.sichtbar = !document.hidden;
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
     EINSTELLUNGEN
     ===================================== */

  inaktivitaetsgrenzeSetzen(minuten) {

    const wert = Number(minuten);

    const grenze = Number.isFinite(wert)
      ? Math.max(1, Math.min(15, wert))
      : 5;

    this.inaktivNach =
      grenze * 60000;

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
     DATUM
     ===================================== */

  datumText(zeitpunkt) {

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
     ZEIT ERFASSEN
     ===================================== */

  erfassen() {

    if (!this.aktiv) return;

    const jetzt = Date.now();

    const vorher = this.letzterZeitpunkt;

    this.letzterZeitpunkt = jetzt;

    if (
      !this.sichtbar ||
      this.angehalten ||
      this.inaktiv
    ) return;

    const differenz = jetzt - vorher;

    const inaktivAb =
      this.letzteInteraktion +
      this.inaktivNach;

    if (
      differenz > 0 &&
      differenz <= 5000
    ) {

      const ende = Math.min(
        jetzt,
        inaktivAb
      );

      if (ende > vorher) {

        this.zeitAufteilen(
          vorher,
          ende
        );

      }

    }

    if (jetzt >= inaktivAb) {

      this.inaktivitaetAusloesen();

    }

  },


  /* =====================================
     TAGESWECHSEL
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
     VORLÄUFIGE ZEITBLÖCKE
     ===================================== */

  zeitHinzufuegen(datum, millisekunden) {

    if (millisekunden <= 0) return;

    const key = JSON.stringify([

      this.intervallId,
      datum,
      this.bereich,
      this.fach,
      this.kategorie,
      this.modus

    ]);

    let block = this.zeitbloecke.get(key);

    if (!block) {

      block = {

        datum: datum,

        sitzungsId: this.sitzungsId,

        intervallId: this.intervallId,

        zeitblockId: this.idErstellen(),

        fach: this.fach,

        kategorie: this.kategorie,

        modus: this.modus,

        bereich: this.bereich,

        millisekunden: 0,

        status: "vorlaeufig",

        revision: 0

      };

      this.zeitbloecke.set(
        key,
        block
      );

    }

    block.millisekunden += millisekunden;

    this.blockVormerken(block);

  },


  /* =====================================
     SPEICHERWARTESCHLANGE
     ===================================== */

  blockVormerken(block) {

    block.revision++;

    const sekunden = Math.round(
      block.millisekunden / 100
    ) / 10;

    this.warteschlange.set(
      block.zeitblockId,
      {

        datum: block.datum,

        sitzungsId: block.sitzungsId,

        intervallId: block.intervallId,

        zeitblockId: block.zeitblockId,

        fach: block.fach,

        kategorie: block.kategorie,

        modus: block.modus,

        bereich: block.bereich,

        sekunden: sekunden,

        status: block.status,

        revision: block.revision

      }
    );

  },


  /* =====================================
     ZEIT BESTÄTIGEN
     ===================================== */

  intervallBestaetigen() {

    for (
      const [key, block]
      of this.zeitbloecke
    ) {

      if (
        block.intervallId !== this.intervallId
      ) continue;

      block.status = "bestaetigt";

      this.blockVormerken(block);

      this.zeitbloecke.delete(key);

    }

    this.intervallId =
      this.idErstellen();

  },


  /* =====================================
     INAKTIVE ZEIT VERWERFEN
     ===================================== */

  intervallVerwerfen() {

    let millisekunden = 0;
    let trainingMillisekunden = 0;

    for (
      const [key, block]
      of this.zeitbloecke
    ) {

      if (
        block.intervallId !== this.intervallId
      ) continue;

      millisekunden += block.millisekunden;

      if (block.bereich === "training") {

        trainingMillisekunden +=
          block.millisekunden;

      }

      block.status = "verworfen";

      this.blockVormerken(block);

      this.zeitbloecke.delete(key);

    }

    this.intervallId =
      this.idErstellen();

    return {

      sekunden: millisekunden / 1000,

      trainingSekunden:
        trainingMillisekunden / 1000

    };

  },


  /* =====================================
     AUTOMATISCHE INAKTIVITÄT
     ===================================== */

  inaktivitaetAusloesen() {

    if (this.inaktiv) return;

    const bereich = this.bereich;

    this.inaktiv = true;

    const korrektur =
      this.intervallVerwerfen();

    console.log(

      "Inaktivität erkannt:",

      korrektur.sekunden,

      "Sekunden verworfen."

    );

    if (
      bereich === "training" &&
      this.beiInaktivitaet
    ) {

      this.beiInaktivitaet(
        korrektur.trainingSekunden
      );

    }

    this.speichern();

  },


  /* =====================================
     BENUTZERINTERAKTION
     ===================================== */

  interaktion() {

    if (
      !this.aktiv ||
      !this.sichtbar ||
      this.angehalten
    ) return;

    this.erfassen();

    if (this.angehalten) return;

    if (this.inaktiv) {

      // Automatische Trainingspause
      // darf nur bewusst beendet werden.

      if (this.bereich === "training") {

        return;

      }

      this.inaktiv = false;

    } else {

      this.intervallBestaetigen();

    }

    this.letzteInteraktion = Date.now();

    this.letzterZeitpunkt = Date.now();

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

  },


  /* =====================================
     MENÜ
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
     TRAINING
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
     MANUELLE PAUSE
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
     AUTOMATISCHE PAUSE
     ===================================== */

  automatischePause() {

    this.angehalten = true;

  },


  /* =====================================
     BEWUSST FORTSETZEN
     ===================================== */

  fortsetzen() {

    if (!this.aktiv) return;

    this.erfassen();

    this.angehalten = false;
    this.inaktiv = false;

    this.letzteInteraktion = Date.now();

    this.letzterZeitpunkt = Date.now();

  },


  /* =====================================
     ERFASSUNG UNTERBRECHEN
     ===================================== */

  unterbrechen() {

    if (!this.aktiv) return;

    this.erfassen();

    if (!this.inaktiv) {

      this.intervallBestaetigen();

    }

    this.angehalten = true;

    this.speichern();

  },


  /* =====================================
     SERVERPARAMETER
     ===================================== */

  parameterErstellen(bloecke) {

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

    return parameter;

  },


  /* =====================================
     REGELMÄSSIGE SPEICHERUNG
     ===================================== */

  async speichern() {

    if (!this.aktiv) return;

    this.erfassen();

    if (this.speichert) return;

    if (!this.warteschlange.size) return;

    this.speichert = true;

    const bloecke =
      [...this.warteschlange.values()]
        .slice(0, 100);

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

          body:
            this.parameterErstellen(bloecke),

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

      for (const block of bloecke) {

        const aktuell =
          this.warteschlange.get(
            block.zeitblockId
          );

        // Neuere Änderungen dürfen durch
        // alte Serverantworten nicht
        // aus der Warteschlange verschwinden.

        if (
          aktuell &&
          aktuell.revision === block.revision
        ) {

          this.warteschlange.delete(
            block.zeitblockId
          );

        }

      }

      this.letzteSpeicherung =
        new Date().toISOString();

      this.letzterFehler = "";

      console.log(

        "Zeitdaten gespeichert:",

        bloecke.length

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

    if (!this.inaktiv) {

      this.intervallBestaetigen();

    }

    if (!this.warteschlange.size) return;

    if (
      typeof navigator.sendBeacon !==
      "function"
    ) {

      this.speichern();

      return;

    }

    const bloecke =
      [...this.warteschlange.values()]
        .slice(0, 100);

    try {

      const angenommen =
        navigator.sendBeacon(

          this.api,

          this.parameterErstellen(bloecke)

        );

      if (!angenommen) {

        this.speichern();

      }

    } catch {

      this.speichern();

    }

  },


  /* =====================================
     BROWSEREREIGNISSE
     ===================================== */

  ereignisseEinrichten() {

        const interaktion = event => {

      if (!event.isTrusted) return;

      this.interaktion();

      if (
        typeof Training !== "undefined" &&
        Training.aktiv &&
        !Training.pausiert &&
        !this.inaktiv &&
        !this.angehalten &&
        !document.hidden
      ) {

        Training.zeitstandBestaetigen();

      }

    };

    if ("PointerEvent" in window) {

      document.addEventListener(

        "pointerdown",

        interaktion,

        { passive: true, capture: true }

      );

    } else {

      document.addEventListener(

        "touchstart",

        interaktion,

        { passive: true, capture: true }

      );

      document.addEventListener(

        "mousedown",

        interaktion,

        { passive: true, capture: true }

      );

    }

    document.addEventListener(

      "keydown",

      interaktion,

      { capture: true }

    );

    document.addEventListener(

      "wheel",

      interaktion,

      { passive: true, capture: true }

    );

         // APP VERLÄSST DEN VORDERGRUND

    const hintergrund = () => {

      if (!this.aktiv || !this.sichtbar) return;

      this.beimVerlassenSpeichern();

      this.sichtbar = false;

      if (
        typeof Training !== "undefined" &&
        Training.aktiv
      ) {

        if (!Training.pausiert) {

          Training.pauseAktivieren(
            "hintergrund"
          );

        }

        Training.automatischPausiert = true;

        this.automatischePause();

      }

    };


    // APP KEHRT IN DEN VORDERGRUND ZURÜCK

    const vordergrund = () => {

      if (!this.aktiv || document.hidden) return;

      if (this.sichtbar) return;

      this.sichtbar = true;

      this.letzterZeitpunkt = Date.now();

      this.letzteInteraktion = Date.now();

      if (
        typeof Training !== "undefined" &&
        Training.aktiv
      ) {

        // Training bleibt pausiert,
        // bis bewusst fortgesetzt wird.

        this.automatischePause();

      } else {

        // Menü darf wieder erfasst werden.

        this.fortsetzen();

      }

      this.speichern();

    };


    document.addEventListener(

      "visibilitychange",

      () => {

        if (document.hidden) {

          hintergrund();

        } else {

          vordergrund();

        }

      }

    );


    window.addEventListener(

      "pagehide",

      hintergrund

    );


    window.addEventListener(

      "pageshow",

      vordergrund

    );

       window.addEventListener(

      "online",

      () => this.speichern()

    );

  },

  /* =====================================
     DIAGNOSE
     ===================================== */

  status() {

    this.erfassen();

    return {

      aktiv: this.aktiv,

      sitzungsId: this.sitzungsId,

      intervallId: this.intervallId,

      bereich: this.bereich,

      fach: this.fach,

      kategorie: this.kategorie,

      modus: this.modus,

      sichtbar: this.sichtbar,

      angehalten: this.angehalten,

      inaktiv: this.inaktiv,

      inaktivitaetsgrenze:
        this.inaktivNach / 60000,

      sekundenSeitInteraktion:
        Math.floor(

          (Date.now() -
            this.letzteInteraktion) / 1000

        ),

      vorlaeufigeSekunden:

        [...this.zeitbloecke.values()]

          .reduce(

            (summe, block) =>

              summe +
              block.millisekunden / 1000,

            0

          ),

      wartendeBloecke:
        this.warteschlange.size,

      speichert: this.speichert,

      letzteSpeicherung:
        this.letzteSpeicherung,

      letzterFehler:
        this.letzterFehler

    };

  }

};
