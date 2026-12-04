
/* =========================================================
   LERNTRAINER – TRAININGSMODUL
   VERSION 1.5.1

   INHALTSVERZEICHNIS

   01 – Variablen und Programmzustände
   02 – Hilfsfunktionen
   03 – Intelligentes Schwächentraining
   04 – Serverstand
   05 – Training starten
   06 – Zeitmessung
   07 – Automatische Inaktivität
   08 – Pausensteuerung
   09 – Eingabefelder
   10 – Zahlenblock
   11 – Haupttaste
   12 – Neue Aufgabe
   13 – Antwortprüfung
   14 – Serverkoordination
   15 – Antwort speichern
   16 – Ergebnisverarbeitung
   17 – Aufgabenwechsel
   18 – Live-Statistik
   19 – Diagnose
   20 – Training beenden
   21 – Browserereignisse

   ========================================================= */

"use strict";

const Training = {

  /* =======================================================
     01 – VARIABLEN UND PROGRAMMZUSTÄNDE
     ======================================================= */

  version: "1.5.1",

  aktiv: false,
  modus: "",
  aufgabe: null,
  versuch: 0,

  geloest: 0,
  erster: 0,
  zweiter: 0,
  dritter: 0,
  hilfe: 0,

  ziel: 30,
  sekunden: 0,

  timer: null,
  wechselTimer: null,
  zeitStart: null,
  aufgabenStart: 0,

  ergebnisse: [],
  config: {},

  wartet: false,
  loesungSichtbar: false,
  eingabefeld: "antwort",

  pausiert: false,
  automatischPausiert: false,
  naechsteAusstehend: false,

  // Speicherung und Gold

  trainingsId: "",
  aufgabenId: "",
  trainingstag: "",

  tagesfortschritt: 0,
  uebungsfortschritt: 0,
  uebungsziel: 25,
  uebungsbonus: 25,
  goldVerdient: 0,

  speichert: false,
  offeneSpeicherung: null,
  serverStand: null,
  tagesende: false,

  // Zeitsteuerung

  zeitBestaetigt: 0,
  aufgabenZeitBestaetigt: 0,

  // Schwächentraining

  statistik: {
    aufgaben: [],
    rechenarten: []
  },

  letzteAufgaben: [],
  schwaechenanteil: 0,
  schwaechenPuffer: 0,

  aufgabenAnzahl: 0,
  schwaechenAnzahl: 0,
  zufallsAnzahl: 0,

  // Performance

  serverAnfragen: 0,
  serverFehler: 0,
  serverMillisekunden: 0,
  letzteServerDauer: 0,
  letzteRueckmeldungDauer: 0,


  /* =======================================================
     02 – HILFSFUNKTIONEN
     ======================================================= */

  idErstellen() {

    if (
      window.crypto &&
      typeof window.crypto.randomUUID === "function"
    ) {
      return window.crypto.randomUUID();
    }

    return Date.now().toString(36) +
      "-" +
      Math.random().toString(36).substring(2) +
      "-" +
      Math.random().toString(36).substring(2);

  },

  textSetzen(id, text) {

    const feld = document.getElementById(id);

    if (feld && feld.textContent !== String(text)) {
      feld.textContent = text;
    }

  },

  feedbackSetzen(text, farbe) {

    const feedback =
      document.getElementById("feedback");

    feedback.textContent = text;
    feedback.style.color = farbe;

  },

  zeitmodulVerfuegbar() {

    return (
      typeof Zeitmessung !== "undefined" &&
      Zeitmessung.aktiv
    );

  },


  /* =======================================================
     03 – INTELLIGENTES SCHWÄCHENTRAINING
     ======================================================= */

  schwaechenanteilLesen() {

    const name = this.modus === "tag"
      ? "Schwaechenanteil"
      : "Schwaechenanteil_Ueben";

    const standard = this.modus === "tag"
      ? 40
      : 20;

    const wert = this.config[name];

    if (
      wert === undefined ||
      wert === null ||
      wert === ""
    ) {
      return standard;
    }

    const zahl = Number(wert);

    if (!Number.isFinite(zahl)) {
      return standard;
    }

    return Math.max(0, Math.min(100, zahl));

  },

  schwaecheEinplanen() {

    if (this.schwaechenanteil <= 0) {
      return false;
    }

    if (this.schwaechenanteil >= 100) {
      return true;
    }

    this.schwaechenPuffer +=
      this.schwaechenanteil;

    if (this.schwaechenPuffer >= 100) {

      this.schwaechenPuffer -= 100;

      return true;

    }

    return false;

  },


  /* =======================================================
     04 – SERVERSTAND
     ======================================================= */

  standUebernehmen(stand) {

    if (!stand) return;

    this.serverStand = stand;

    this.ziel = Math.max(
      1,
      Number(stand.tagesziel) || 30
    );

    this.tagesfortschritt =
      Number(stand.tagesfortschritt) || 0;

    this.uebungsfortschritt =
      Number(stand.uebungsfortschritt) || 0;

    this.uebungsziel = Math.max(
      1,
      Number(stand.uebungsziel) || 25
    );

    this.uebungsbonus =
      Number(stand.uebungsbonus) || 0;

    if (
      stand.statistik &&
      typeof stand.statistik === "object"
    ) {

      this.statistik = {

        aufgaben: Array.isArray(
          stand.statistik.aufgaben
        )
          ? stand.statistik.aufgaben
          : [],

        rechenarten: Array.isArray(
          stand.statistik.rechenarten
        )
          ? stand.statistik.rechenarten
          : []

      };

    }

    if (
      typeof serverStandAktualisieren === "function"
    ) {

      serverStandAktualisieren(stand);

    }

  },


  /* =======================================================
     05 – TRAINING STARTEN
     ======================================================= */

  starten(modus, config, stand) {

    if (!stand || !stand.datum) {

      throw new Error(
        "Der Lernfortschritt konnte nicht geladen werden."
      );

    }

    if (
      modus === "tag" &&
      stand.tageszielAbgeschlossen
    ) {

      throw new Error(
        "Dein Tagestraining ist bereits geschafft!"
      );

    }

    this.beendenTimer();

    this.aktiv = true;
    this.modus = modus;
    this.config = config || {};

    this.trainingsId = this.idErstellen();
    this.trainingstag = stand.datum;

    this.versuch = 0;
    this.geloest = 0;
    this.erster = 0;
    this.zweiter = 0;
    this.dritter = 0;
    this.hilfe = 0;
    this.sekunden = 0;
    this.goldVerdient = 0;

    this.ergebnisse = [];
    this.wartet = false;
    this.loesungSichtbar = false;

    this.pausiert = false;
    this.automatischPausiert = false;
    this.naechsteAusstehend = false;

    this.speichert = false;
    this.offeneSpeicherung = null;
    this.tagesende = false;

    this.zeitBestaetigt = 0;
    this.aufgabenZeitBestaetigt = 0;

    this.statistik = {
      aufgaben: [],
      rechenarten: []
    };

    this.aufgabenAnzahl = 0;
    this.schwaechenAnzahl = 0;
    this.zufallsAnzahl = 0;

    this.schwaechenanteil =
      this.schwaechenanteilLesen();

    this.schwaechenPuffer =
      Math.floor(Math.random() * 100);

    this.standUebernehmen(stand);

    // Zeiterfassung vorbereiten

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.inaktivitaetsgrenzeSetzen(
        this.config.Inaktivitaetsgrenze ?? 5
      );

      Zeitmessung.beiInaktivitaet = () => {
        this.inaktivitaetPause();
      };

      Zeitmessung.fortsetzen();

    }

    document.getElementById("pausenseite")
      .hidden = true;

    this.zeitStart = document.hidden
      ? null
      : Date.now();

    // Nur die Uhr regelmäßig aktualisieren.
    // Die Statistik wird bei Änderungen aktualisiert.

    this.timer = setInterval(() => {

      if (!this.pausiert) {
        this.uhrAktualisieren();
      }

    }, 250);

    this.neueAufgabe();

    if (document.hidden) {
      this.pauseAktivieren("hintergrund");
    }

    console.log(
      "[Training] Gestartet:",
      this.modus,
      "Schwächenanteil:",
      this.schwaechenanteil + "%"
    );

  },


  /* =======================================================
     06 – ZEITMESSUNG
     ======================================================= */

  zeit() {

    const laufend = this.zeitStart === null
      ? 0
      : (Date.now() - this.zeitStart) / 1000;

    return this.sekunden + laufend;

  },

  zeitText() {

    const gesamt = Math.floor(this.zeit());
    const min = Math.floor(gesamt / 60);
    const sek = gesamt % 60;

    return String(min).padStart(2, "0") +
      ":" +
      String(sek).padStart(2, "0");

  },

  uhrAktualisieren() {

    this.textSetzen(
      "trainingszeit",
      this.zeitText()
    );

  },

  pause() {

    if (this.zeitStart !== null) {

      this.sekunden = this.zeit();
      this.zeitStart = null;

    }

  },

  fortsetzen() {

    if (
      this.aktiv &&
      !this.pausiert &&
      !this.speichert &&
      !this.offeneSpeicherung &&
      !document.hidden &&
      this.zeitStart === null
    ) {

      this.zeitStart = Date.now();

    }

  },

  beendenTimer() {

    this.pause();

    clearInterval(this.timer);
    clearTimeout(this.wechselTimer);

    this.timer = null;
    this.wechselTimer = null;

  },

  zeitstandBestaetigen() {

    if (
      !this.aktiv ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    this.zeitBestaetigt = this.zeit();

    this.aufgabenZeitBestaetigt = Math.max(
      0,
      this.zeitBestaetigt - this.aufgabenStart
    );

  },


  /* =======================================================
     07 – AUTOMATISCHE INAKTIVITÄT
     ======================================================= */

  inaktivitaetPause() {

    if (!this.aktiv || this.pausiert) return;

    this.pause();

    this.sekunden = Math.min(
      this.sekunden,
      this.zeitBestaetigt
    );

    this.aufgabenStart =
      this.sekunden -
      this.aufgabenZeitBestaetigt;

    this.automatischPausiert = true;

    if (this.zeitmodulVerfuegbar()) {
      Zeitmessung.automatischePause();
    }

    this.pauseAktivieren("automatisch");

  },


  /* =======================================================
     08 – PAUSENSTEUERUNG
     ======================================================= */

  pauseAktivieren(grund = "manuell") {

    if (!this.aktiv || this.pausiert) return;

    const automatisch =
      grund === "automatisch" ||
      grund === "hintergrund" ||
      document.hidden;

    this.automatischPausiert = automatisch;
    this.pausiert = true;

    this.pause();

    if (this.zeitmodulVerfuegbar()) {

      if (automatisch) {

        if (grund !== "automatisch") {
          Zeitmessung.unterbrechen();
        }

        Zeitmessung.automatischePause();

      } else {

        Zeitmessung.pause(
          "mathematik",
          this.aufgabe?.rechenart || "",
          this.modus
        );

        Zeitmessung.fortsetzen();

      }

    }

    if (this.wechselTimer !== null) {

      clearTimeout(this.wechselTimer);

      this.wechselTimer = null;
      this.naechsteAusstehend = true;

    }

    this.textSetzen(
      "pausenzeit",
      this.zeitText()
    );

    document.getElementById("trainingsseite")
      .hidden = true;

    document.getElementById("pausenseite")
      .hidden = false;

  },

  pauseBeenden() {

    if (
      !this.aktiv ||
      !this.pausiert ||
      document.hidden
    ) return;

    this.pausiert = false;
    this.automatischPausiert = false;

    document.getElementById("pausenseite")
      .hidden = true;

    document.getElementById("trainingsseite")
      .hidden = false;

    if (this.tagesende) {

      this.beenden();
      return;

    }

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.training(
        "mathematik",
        this.aufgabe?.rechenart || "",
        this.modus
      );

      if (
        !this.speichert &&
        !this.offeneSpeicherung
      ) {

        Zeitmessung.fortsetzen();

      } else {

        Zeitmessung.automatischePause();

      }

    }

    this.fortsetzen();

    if (this.naechsteAusstehend) {

      this.naechsteAusstehend = false;
      this.aufgabeAbschliessen();

    }

    if (this.aktiv) {

      this.zeitstandBestaetigen();
      this.anzeigen();

    }

  },


  /* =======================================================
     09 – EINGABEFELDER
     ======================================================= */

  feldWaehlen(feld) {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    if (
      feld !== "antwort" &&
      feld !== "rest"
    ) return;

    if (
      feld === "rest" &&
      !this.aufgabe.restEingabe
    ) return;

    this.eingabefeld = feld;

    this.feldAnzeigeAktualisieren();

  },

  feldAnzeigeAktualisieren() {

    document.getElementById("antwort")
      .classList.toggle(
        "aktivFeld",
        this.eingabefeld === "antwort"
      );

    document.getElementById("rest")
      .classList.toggle(
        "aktivFeld",
        this.eingabefeld === "rest"
      );

    this.tasteAktualisieren();

  },

  tasteAktualisieren() {

    const taste =
      document.getElementById("pruefen");

    if (this.speichert) {

      taste.textContent = "Wird gespeichert ...";

    } else if (this.offeneSpeicherung) {

      taste.textContent = "Erneut speichern";

    } else if (this.loesungSichtbar) {

      taste.textContent = "Nächste Aufgabe →";

    } else if (
      this.aufgabe.restEingabe &&
      this.eingabefeld === "antwort"
    ) {

      taste.textContent = "Weiter zum Rest →";

    } else {

      taste.textContent = "Überprüfen ✓";

    }

  },


  /* =======================================================
     10 – ZAHLENBLOCK
     ======================================================= */

  eingabeErlaubt() {

    return (
      this.aktiv &&
      !this.wartet &&
      !this.pausiert &&
      !this.speichert &&
      !this.offeneSpeicherung
    );

  },

  ziffer(zahl) {

    if (!this.eingabeErlaubt()) return;

    if (!/^[0-9]$/.test(String(zahl))) return;

    const feld = document.getElementById(
      this.eingabefeld
    );

    if (feld.value.length < 6) {
      feld.value += String(zahl);
    }

  },

  loeschen() {

    if (!this.eingabeErlaubt()) return;

    const feld = document.getElementById(
      this.eingabefeld
    );

    feld.value = feld.value.slice(0, -1);

  },

  feldLeeren() {

    if (!this.eingabeErlaubt()) return;

    document.getElementById(
      this.eingabefeld
    ).value = "";

  },


  /* =======================================================
     11 – HAUPTTASTE
     ======================================================= */

  hauptTaste() {

    if (
      !this.aktiv ||
      this.pausiert ||
      this.speichert
    ) return;

    if (this.offeneSpeicherung) {

      this.antwortSpeichern();
      return;

    }

    if (this.loesungSichtbar) {

      this.aufgabeAbschliessen();
      return;

    }

    if (this.wartet) return;

    if (
      this.aufgabe.restEingabe &&
      this.eingabefeld === "antwort"
    ) {

      const antwort = document
        .getElementById("antwort").value;

      if (antwort === "") {

        this.feedbackSetzen(
          "Gib zuerst das Ergebnis ein.",
          "#d97706"
        );

        return;

      }

      this.feldWaehlen("rest");

      return;

    }

    this.pruefen();

  },


  /* =======================================================
     12 – NEUE AUFGABE
     ======================================================= */

  neueAufgabe() {

    if (
      !this.aktiv ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    if (
      this.modus === "tag" &&
      this.tagesfortschritt >= this.ziel
    ) {

      this.beenden();
      return;

    }

    clearTimeout(this.wechselTimer);

    this.wechselTimer = null;
    this.naechsteAusstehend = false;

    this.aufgabenId = this.idErstellen();

    // Intelligente Aufgabenauswahl

    const schwaeche =
      this.schwaecheEinplanen();

    this.aufgabe = Mathe.aufgabeErstellen(
      this.modus,
      this.config,
      {
        schwaeche: schwaeche,
        statistik: this.statistik,
        letzteAufgaben:
          this.letzteAufgaben.slice(-3)
      }
    );

    // Wiederholungen vermeiden

    const schluessel =
      Mathe.aufgabenSchluessel(this.aufgabe);

    this.letzteAufgaben.push(schluessel);

    this.letzteAufgaben =
      this.letzteAufgaben.slice(-3);

    this.aufgabenAnzahl++;

    if (this.aufgabe.auswahl === "schwaeche") {

      this.schwaechenAnzahl++;

    } else {

      this.zufallsAnzahl++;

    }

    // Aufgabe vorbereiten

    this.versuch = 0;
    this.wartet = false;
    this.loesungSichtbar = false;

    this.aufgabenStart = this.zeit();
    this.aufgabenZeitBestaetigt = 0;
    this.zeitBestaetigt = this.aufgabenStart;

    document.getElementById("rechenaufgabe")
      .textContent = this.aufgabe.aufgabe + " = ?";

    document.getElementById("antwort")
      .value = "";

    document.getElementById("rest")
      .value = "";

    document.getElementById("restbereich")
      .hidden = !this.aufgabe.restEingabe;

    document.getElementById("rechenart")
      .textContent = this.aufgabe.rechenart
        .replace(/_/g, " ");

    document.getElementById("feedback")
      .textContent = "";

    document.getElementById("pruefen")
      .disabled = false;

    document.getElementById("zahlenblock")
      .hidden = false;

    this.feldWaehlen("antwort");

    // Zeiterfassung der neuen Aufgabe

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.training(
        "mathematik",
        this.aufgabe.rechenart,
        this.modus
      );

      if (!document.hidden) {
        Zeitmessung.fortsetzen();
      }

    }

    this.fortsetzen();
    this.anzeigen();

    console.log(
      "[Training] Aufgabe",
      this.aufgabenAnzahl,
      this.aufgabe.aufgabe,
      "Auswahl:",
      this.aufgabe.auswahl
    );

  },


  /* =======================================================
     13 – ANTWORTPRÜFUNG
     ======================================================= */

  pruefen() {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    const startzeit = performance.now();

    const antwort = document
      .getElementById("antwort").value.trim();

    const rest = this.aufgabe.restEingabe
      ? document.getElementById("rest")
          .value.trim()
      : "0";

    if (
      !/^\d+$/.test(antwort) ||
      !/^\d+$/.test(rest)
    ) {

      this.feedbackSetzen(
        "Bitte gib eine Zahl ein.",
        "#d97706"
      );

      return;

    }

    // Rechenzeit vor Serveranfrage beenden.

    this.zeitstandBestaetigen();
    this.pause();

    this.offeneSpeicherung = {

      trainingsId: this.trainingsId,
      aufgabenId: this.aufgabenId,
      trainingstag: this.trainingstag,

      datum: new Date().toISOString(),

      modus: this.modus,
      fach: this.aufgabe.fach,
      rechenart: this.aufgabe.rechenart,
      aufgabe: this.aufgabe.aufgabe,

      soll: this.aufgabe.ergebnis,
      sollRest: this.aufgabe.rest,

      antwort: Number(antwort),
      rest: Number(rest),

      versuch: this.versuch + 1,

      zeit: Math.round(
        Math.max(
          0,
          this.zeit() - this.aufgabenStart
        ) * 10
      ) / 10

    };

    // Sofortige lokale Rückmeldung

    this.lokaleRueckmeldung(
      this.offeneSpeicherung
    );

    this.letzteRueckmeldungDauer =
      performance.now() - startzeit;

    this.antwortSpeichern();

  },

  lokaleRueckmeldung(daten) {

    const richtig =
      Number(daten.antwort) ===
        Number(daten.soll) &&
      Number(daten.rest) ===
        Number(daten.sollRest ?? 0);

    if (richtig) {

      this.feedbackSetzen(
        "Richtig! ⭐",
        "#16a34a"
      );

    } else {

      this.feedbackSetzen(
        "Leider nicht richtig.",
        "#d97706"
      );

    }

    return richtig;

  },


  /* =======================================================
     14 – SERVERKOORDINATION
     ======================================================= */

  serverSpeicherungBeginnen() {

    if (!this.zeitmodulVerfuegbar()) return;

    Zeitmessung.antwortSpeicherungBeginnen();

    // Bisherige Lernzeit erfassen und bestätigen.
    // Die anschließende Serverwartezeit ausschließen.

    Zeitmessung.erfassen();

    if (!Zeitmessung.inaktiv) {
      Zeitmessung.intervallBestaetigen();
    }

    Zeitmessung.automatischePause();

  },

  serverSpeicherungBeenden() {

    if (!this.zeitmodulVerfuegbar()) return;

    Zeitmessung.antwortSpeicherungBeenden();

  },

  lernzeitFortsetzen() {

    if (
      !this.aktiv ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung ||
      document.hidden
    ) return;

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.training(
        "mathematik",
        this.aufgabe?.rechenart || "",
        this.modus
      );

      Zeitmessung.fortsetzen();

    }

    this.fortsetzen();
    this.zeitstandBestaetigen();

  },


  /* =======================================================
     15 – ANTWORT SPEICHERN
     ======================================================= */

  async antwortSpeichern() {

    if (
      !this.aktiv ||
      this.speichert ||
      !this.offeneSpeicherung
    ) return;

    const daten = this.offeneSpeicherung;

    const taste =
      document.getElementById("pruefen");

    this.speichert = true;
    this.wartet = true;

    this.pause();

    taste.disabled = true;

    this.tasteAktualisieren();

    // Auch beim erneuten Speichern sofort
    // die lokale Rückmeldung anzeigen.

    this.lokaleRueckmeldung(daten);

    this.serverSpeicherungBeginnen();

    const startzeit = performance.now();

    this.serverAnfragen++;

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      45000
    );

    let ergebnis;

    try {

      const body = new URLSearchParams();

      body.set("schluessel", zugang);

      body.set(
        "daten",
        JSON.stringify(daten)
      );

      const antwort = await fetch(API, {

        method: "POST",
        body: body,
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal

      });

      if (!antwort.ok) {

        throw new Error(
          "Server nicht erreichbar."
        );

      }

      ergebnis = await antwort.json();

      if (
        ![
          "OK",
          "TAGESZIEL_ERLEDIGT",
          "NEUER_TAG"
        ].includes(ergebnis.status)
      ) {

        throw new Error(
          ergebnis.meldung ||
          "Speicherung fehlgeschlagen."
        );

      }

      if (!ergebnis.stand) {

        throw new Error(
          "Serverstand fehlt."
        );

      }

      if (
        ergebnis.status === "OK" &&
        typeof ergebnis.richtig !== "boolean"
      ) {

        throw new Error(
          "Ungültige Serverantwort."
        );

      }

    } catch (fehler) {

      this.serverFehler++;

      this.feedbackSetzen(
        "Verbindung unterbrochen. " +
        "Bitte erneut speichern.",
        "#b91c1c"
      );

      taste.disabled = false;

      console.error(
        "[Training] Speicherfehler:",
        fehler
      );

      // Offene Speicherung bleibt erhalten.
      // Kein Gold und kein Aufgabenwechsel.

      return;

    } finally {

      clearTimeout(timeout);

      this.speichert = false;

      this.letzteServerDauer =
        performance.now() - startzeit;

      this.serverMillisekunden +=
        this.letzteServerDauer;

      this.serverSpeicherungBeenden();

      this.tasteAktualisieren();

      console.log(
        "[Training] Serverantwort:",
        Math.round(this.letzteServerDauer),
        "ms"
      );

    }

    // Erst jetzt ist die Antwort bestätigt.

    this.offeneSpeicherung = null;

    this.ergebnisVerarbeiten(
      daten,
      ergebnis
    );

  },


  /* =======================================================
     16 – ERGEBNISVERARBEITUNG
     ======================================================= */

  ergebnisVerarbeiten(daten, ergebnis) {

    this.standUebernehmen(ergebnis.stand);

    // Tageswechsel oder bereits erreichtes Tagesziel

    if (
      ergebnis.status === "NEUER_TAG" ||
      ergebnis.status === "TAGESZIEL_ERLEDIGT"
    ) {

      this.tagesende = true;

      if (!this.pausiert) {
        this.beenden();
      }

      return;

    }

    this.versuch = daten.versuch;

    const richtig = ergebnis.richtig;

    const hilfeNoetig =
      !richtig && this.versuch === 3;

    const goldNeu =
      Number(ergebnis.goldNeu) || 0;

    this.goldVerdient += goldNeu;

    this.ergebnisse.push(
      Object.assign({}, daten, {
        richtig: richtig,
        loesungAngezeigt: hilfeNoetig,
        gold: goldNeu,
        auswahl: this.aufgabe.auswahl
      })
    );

    if (richtig) {

      this.richtigeAntwort(goldNeu);

    } else if (hilfeNoetig) {

      this.loesungAnzeigen();

    } else {

      this.falscheAntwort();

    }

  },


  // -------------------------------------------------------
  // 16.1 – Richtige Antwort
  // -------------------------------------------------------

  richtigeAntwort(goldNeu) {

    this.geloest++;

    if (this.versuch === 1) {

      this.erster++;

    } else if (this.versuch === 2) {

      this.zweiter++;

    } else {

      this.dritter++;

    }

    this.wartet = true;

    this.anzeigen();

    if (this.pausiert || document.hidden) {

      this.naechsteAusstehend = true;

      if (!this.pausiert) {
        this.pauseAktivieren("hintergrund");
      }

      return;

    }

    // Kein zusätzlicher Wechsel-Timer.
    // Sofort nach bestätigter Speicherung wechseln.

    this.aufgabeAbschliessen();

    if (this.aktiv && goldNeu > 0) {

      this.feedbackSetzen(
        "Super! +" + goldNeu + " Gold! ⭐",
        "#16a34a"
      );

    }

  },


  // -------------------------------------------------------
  // 16.2 – Erster oder zweiter Fehlversuch
  // -------------------------------------------------------

  falscheAntwort() {

    this.wartet = false;

    this.feedbackSetzen(

      this.versuch === 1

        ? "Fast! Versuch es noch einmal. 💪"

        : "Du hast noch einen Versuch! 🍀",

      "#d97706"

    );

    document.getElementById("antwort")
      .value = "";

    document.getElementById("rest")
      .value = "";

    this.eingabefeld = "antwort";

    document.getElementById("pruefen")
      .disabled = false;

    this.feldAnzeigeAktualisieren();

    this.lernzeitFortsetzen();

    this.anzeigen();

  },


  // -------------------------------------------------------
  // 16.3 – Dritter Fehlversuch
  // -------------------------------------------------------

  loesungAnzeigen() {

    this.hilfe++;
    this.wartet = true;
    this.loesungSichtbar = true;

    let loesung =
      this.aufgabe.aufgabe +
      " = " +
      this.aufgabe.ergebnis;

    if (this.aufgabe.restEingabe) {

      loesung +=
        " Rest " + this.aufgabe.rest;

    }

    this.feedbackSetzen(
      "Die richtige Lösung ist: " + loesung,
      "#2563eb"
    );

    document.getElementById("antwort")
      .value = this.aufgabe.ergebnis;

    document.getElementById("rest")
      .value = this.aufgabe.rest;

    document.getElementById("zahlenblock")
      .hidden = true;

    document.getElementById("pruefen")
      .disabled = false;

    this.tasteAktualisieren();

    this.lernzeitFortsetzen();

    this.anzeigen();

  },


  /* =======================================================
     17 – AUFGABENWECHSEL
     ======================================================= */

  aufgabeAbschliessen() {

    if (!this.aktiv) return;

    if (this.pausiert) {

      this.naechsteAusstehend = true;
      return;

    }

    if (
      this.modus === "tag" &&
      this.tagesfortschritt >= this.ziel
    ) {

      this.beenden();

    } else {

      this.neueAufgabe();

    }

  },


  /* =======================================================
     18 – LIVE-STATISTIK
     ======================================================= */

  anzeigen() {

    this.uhrAktualisieren();

    this.textSetzen("geloest", this.geloest);
    this.textSetzen("erster", this.erster);
    this.textSetzen("zweiter", this.zweiter);
    this.textSetzen("dritter", this.dritter);
    this.textSetzen("hilfe", this.hilfe);

    this.textSetzen(
      "trainingGold",
      this.goldVerdient
    );

    const fortschritt =
      document.getElementById("fortschritt");

    fortschritt.hidden = false;

    const balken =
      document.getElementById("balken");

    // Tagestraining

    if (this.modus === "tag") {

      const prozent = Math.min(
        100,
        this.tagesfortschritt /
        this.ziel * 100
      );

      balken.style.width = prozent + "%";

      this.textSetzen(
        "fortschrittText",
        this.tagesfortschritt +
        " von " +
        this.ziel +
        " Tagesaufgaben"
      );

      this.textSetzen(
        "fortschrittTitel",
        "Deine tägliche Mission"
      );

      this.textSetzen(
        "fortschrittHinweis",

        this.tagesfortschritt >= this.ziel

          ? "Tagesziel geschafft!"

          : "Noch " +
            (this.ziel - this.tagesfortschritt) +
            " Aufgaben!"
      );

    // Freies Üben

    } else {

      const prozent = Math.min(
        100,
        this.uebungsfortschritt /
        this.uebungsziel * 100
      );

      balken.style.width = prozent + "%";

      this.textSetzen(
        "fortschrittText",
        this.uebungsfortschritt +
        " von " +
        this.uebungsziel +
        " Aufgaben"
      );

      this.textSetzen(
        "fortschrittTitel",
        "Dein nächster Bonus-Schatz"
      );

      this.textSetzen(
        "fortschrittHinweis",
        "Noch " +
        Math.max(
          0,
          this.uebungsziel -
          this.uebungsfortschritt
        ) +
        " Aufgaben für " +
        this.uebungsbonus +
        " Gold!"
      );

    }

  },


  /* =======================================================
     19 – DIAGNOSE
     ======================================================= */

  auswahlStatistik() {

    return {

      modus: this.modus,

      vorgabe: this.schwaechenanteil,

      aufgaben: this.aufgabenAnzahl,

      schwaechen: this.schwaechenAnzahl,

      zufall: this.zufallsAnzahl,

      tatsaechlicherAnteil:

        this.aufgabenAnzahl > 0

          ? Math.round(
              this.schwaechenAnzahl /
              this.aufgabenAnzahl * 100
            )

          : 0,

      bekannteSchwaechen:
        this.statistik.aufgaben.length,

      schwacheRechenarten:
        this.statistik.rechenarten

    };

  },

  performanceStatistik() {

    return {

      version: this.version,

      serverAnfragen: this.serverAnfragen,

      serverFehler: this.serverFehler,

      durchschnittServerMillisekunden:

        this.serverAnfragen > 0

          ? Math.round(
              this.serverMillisekunden /
              this.serverAnfragen
            )

          : 0,

      letzteServerMillisekunden:
        Math.round(this.letzteServerDauer),

      letzteRueckmeldungMillisekunden:
        Math.round(this.letzteRueckmeldungDauer),

      offeneSpeicherung:
        this.offeneSpeicherung !== null,

      speichert: this.speichert

    };

  },


  /* =======================================================
     20 – TRAINING BEENDEN
     ======================================================= */

  beenden() {

    if (!this.aktiv) return;

    if (
      this.speichert ||
      this.offeneSpeicherung
    ) {

      if (this.pausiert && !document.hidden) {
        this.pauseBeenden();
      }

      this.textSetzen(

        "feedback",

        this.speichert

          ? "Bitte warte, bis gespeichert wurde."

          : "Bitte speichere zuerst deine Antwort."

      );

      return;

    }

    this.aktiv = false;

    this.beendenTimer();

    this.pausiert = false;
    this.automatischPausiert = false;
    this.naechsteAusstehend = false;

    document.getElementById("pausenseite")
      .hidden = true;

    document.getElementById("trainingsseite")
      .hidden = true;

    document.getElementById("abschlussseite")
      .hidden = false;

    document.getElementById("beendenDialog")
      .hidden = true;

    let titel = "⭐ Super gemacht!";

    if (
      this.modus === "tag" &&
      this.tagesfortschritt >= this.ziel
    ) {

      titel = "🏆 Tagesziel geschafft!";

    } else if (
      this.modus === "tag" &&
      this.serverStand &&
      this.serverStand.datum !== this.trainingstag
    ) {

      titel = "Ein neuer Trainingstag beginnt!";

    }

    this.textSetzen("abschlussTitel", titel);

    this.textSetzen(
      "abschlussAnzahl",
      this.geloest
    );

    this.textSetzen(
      "abschlussZeit",
      this.zeitText()
    );

    this.textSetzen(
      "abschlussErster",
      this.erster
    );

    this.textSetzen(
      "abschlussZweiter",
      this.zweiter
    );

    this.textSetzen(
      "abschlussDritter",
      this.dritter
    );

    this.textSetzen(
      "abschlussHilfe",
      this.hilfe
    );

    this.textSetzen(
      "abschlussGold",
      this.goldVerdient
    );

    this.textSetzen(

      "abschlussGoldGesamt",

      this.serverStand
        ? this.serverStand.goldGesamt
        : 0

    );

    const gesamt =
      this.geloest + this.hilfe;

    const quote = gesamt > 0

      ? Math.round(
          this.erster / gesamt * 100
        )

      : 0;

    this.textSetzen(
      "abschlussQuote",
      quote + " %"
    );

    // Abschlussseite zählt zur Menüzeit.

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.menue("mathematik");

      if (!document.hidden) {
        Zeitmessung.fortsetzen();
      }

      Zeitmessung.speichern();

    }

    console.log(
      "[Training] Auswahlstatistik:",
      this.auswahlStatistik()
    );

    console.log(
      "[Training] Performance:",
      this.performanceStatistik()
    );

  }

};


/* =========================================================
   21 – BROWSEREREIGNISSE
   ========================================================= */

document.addEventListener(

  "visibilitychange",

  () => {

    if (!Training.aktiv) return;

    if (document.hidden) {

      Training.pauseAktivieren("hintergrund");

    }

  }

);

console.log(
  "Training – Version 1.5.1 geladen."
);


/* =========================================================
   ENDE – TRAININGSMODUL VERSION 1.5.1
   ========================================================= */
