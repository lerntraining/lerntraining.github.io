/* =========================================================
   LERNTRAINER – TRAININGSMODUL
   VERSION 1.5.1

   01 – Variablen und Programmzustände
   02 – Hilfsfunktionen
   03 – Intelligentes Schwächentraining
   04 – Serverstand und lokaler Fortschritt
   05 – Training starten
   06 – Zeitmessung
   07 – Automatische Inaktivität
   08 – Pausensteuerung
   09 – Eingabefelder
   10 – Zahlenblock
   11 – Haupttaste
   12 – Neue Aufgabe
   13 – Antwortprüfung
        13.1 – Ausstehende Antwort übernehmen
        13.2 – Automatische Antwortübernahme planen
   14 – Speicherwarteschlange
   15 – Serverbestätigungen
        15.1 – Gespeicherte Antworten bestätigen
        15.2 – Abgelaufene Antworten verarbeiten
        15.3 – Speicherung abgeschlossen
   16 – Ergebnisverarbeitung
        16.1 – Richtige Antwort
        16.2 – Erster oder zweiter Fehlversuch
        16.3 – Dritter Fehlversuch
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

  maxOffeneAntworten: 5,

  speicherBlockiert: false,
  speicherWartezeit: false,
  speicherFehler: "",

  ausstehendeAntwort: null,
  antwortUebernahmeGeplant: false,

  beendenAngefordert: false,

  wechselDauer: 350,

  bestaetigteAntworten: new Set(),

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

  
letzteRueckmeldungDauer: 0,

letzteSpeicherwarteDauer: 0,



  /* =======================================================
     02 – HILFSFUNKTIONEN
     ======================================================= */

  berlinZeitformat: new Intl.DateTimeFormat(
    "de-DE",
    {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }
  ),

  berlinZeitLesen() {

    const teile =
      this.berlinZeitformat.formatToParts(
        new Date()
      );

    const werte = Object.fromEntries(

      teile.map(teil => [
        teil.type,
        teil.value
      ])

    );

    return {

      datum:
        werte.year + "-" +
        werte.month + "-" +
        werte.day,

      stunde: Number(werte.hour),

      minute: Number(werte.minute)

    };

  },

  tagestrainingGesperrt() {

    const zeit = this.berlinZeitLesen();

    return (

      zeit.stunde === 23 &&

      zeit.minute === 59

    );

  },

  tagesgrenzeErreicht() {

    if (this.modus !== "tag") {
      return false;
    }

    const zeit = this.berlinZeitLesen();

    return (

      zeit.datum !== this.trainingstag ||

      (
        zeit.stunde === 23 &&
        zeit.minute === 59
      )

    );

  },

  tagesgrenzePruefen() {

    if (!this.aktiv) return false;

    if (!this.tagesgrenzeErreicht()) {
      return false;
    }

    this.tagesende = true;

    if (!this.beendenAngefordert) {

      this.beenden();

    }

    return true;

  },
   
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

    if (!feedback) return;

    feedback.textContent = text;
    feedback.style.color = farbe;

  },

  zeitmodulVerfuegbar() {

    return (
      typeof Zeitmessung !== "undefined" &&
      Zeitmessung.aktiv
    );

  },

  speichermodulVerfuegbar() {

    return (
      typeof Speicherung !== "undefined"
    );

  },

  offeneAntworten() {

    return this.speichermodulVerfuegbar()

      ? Speicherung.offeneAntworten()

      : 0;

  },

    speicherLeer() {

    if (this.ausstehendeAntwort) {
      return false;
    }

    return this.speichermodulVerfuegbar()

      ? Speicherung.istLeer()

      : true;

  },

  maxOffenLesen() {

    const wert =
      this.config.Max_Offene_Antworten;

    if (
      wert === undefined ||
      wert === null ||
      wert === ""
    ) return 5;

    const zahl = Number(wert);

    if (!Number.isFinite(zahl)) return 5;

    return Math.max(
      1,
      Math.min(10, Math.floor(zahl))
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
     04 – SERVERSTAND UND LOKALER FORTSCHRITT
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

  lokalerTagesfortschritt() {

    const offen =
      this.speichermodulVerfuegbar()

        ? Speicherung.offeneRichtigeAntworten(
            "tag"
          )

        : 0;

    return Math.min(

      this.ziel,

      this.tagesfortschritt + offen

    );

  },

  lokalerUebungsfortschritt() {

    const offen =
      this.speichermodulVerfuegbar()

        ? Speicherung.offeneRichtigeAntworten(
            "frei"
          )

        : 0;

    return (

      this.uebungsfortschritt + offen

    ) % this.uebungsziel;

  },

  tageszielLokalErreicht() {

    return (

      this.modus === "tag" &&

      this.lokalerTagesfortschritt() >=
        this.ziel

    );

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

    if (!this.speichermodulVerfuegbar()) {

      throw new Error(
        "Das Speichermodul konnte nicht geladen werden."
      );

    }

    if (!Speicherung.istLeer()) {

      throw new Error(
        "Es sind noch Antworten offen."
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

        // Tagestraining während der letzten
    // Minute des Tages nicht mehr starten.

    if (modus === "tag") {

      const zeit = this.berlinZeitLesen();

      if (

        zeit.stunde === 23 &&

        zeit.minute === 59

      ) {

        throw new Error(

          "Dein neuer Trainingstag " +
          "beginnt um 00:00 Uhr."

        );

      }

      if (stand.datum !== zeit.datum) {

        throw new Error(

          "Ein neuer Trainingstag hat begonnen. " +
          "Bitte starte das Training erneut."

        );

      }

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

    this.speicherBlockiert = false;
    this.speicherWartezeit = false;
    this.speicherFehler = "";

    this.ausstehendeAntwort = null;
    this.antwortUebernahmeGeplant = false;

    this.beendenAngefordert = false;

    this.bestaetigteAntworten = new Set();

    this.maxOffeneAntworten =
      this.maxOffenLesen();

    this.zeitBestaetigt = 0;
    this.aufgabenZeitBestaetigt = 0;

    this.statistik = {
      aufgaben: [],
      rechenarten: []
    };

    this.aufgabenAnzahl = 0;
    this.schwaechenAnzahl = 0;
    this.zufallsAnzahl = 0;

    
this.letzteRueckmeldungDauer = 0;

this.letzteSpeicherwarteDauer = 0;


    this.schwaechenanteil =
      this.schwaechenanteilLesen();

    this.schwaechenPuffer =
      Math.floor(Math.random() * 100);

    this.standUebernehmen(stand);

    // Speicherwarteschlange vorbereiten

    Speicherung.starten(

      API,

      zugang,

      {

        maxOffen:
          this.maxOffeneAntworten,

        beiBestaetigung:
          (antworten, stand) => {

            this.serverBestaetigung(
              antworten,
              stand
            );

          },

        beiStatus:
          status => {

            this.speicherStatusAktualisieren(
              status
            );

          },

        beiFehler:
          (fehler, status) => {

            this.speicherFehlerBehandeln(
              fehler,
              status
            );

          },

        beiAblehnung:
          (ergebnis, antworten) => {

            this.speicherAblehnungBehandeln(
              ergebnis,
              antworten
            );

          },

         beiAblauf:
          (antworten, stand) => {

            this.serverAblauf(
              antworten,
              stand
            );

          },

        beiLeer:
          () => {

            this.speicherungAbgeschlossen();

          }

      }

    );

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

        this.timer = setInterval(() => {

      // Tagesgrenze unabhängig vom Pausenmodus prüfen.

      if (this.tagesgrenzePruefen()) {
        return;
      }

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

      this.schwaechenanteil + "%",

      "Maximal offene Antworten:",

      this.maxOffeneAntworten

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

      !this.speicherWartezeit &&

      !this.speicherBlockiert &&

      !this.beendenAngefordert &&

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

      this.speicherWartezeit ||

      this.speicherBlockiert ||

      this.beendenAngefordert

    ) return;

    this.zeitBestaetigt = this.zeit();

    this.aufgabenZeitBestaetigt = Math.max(

      0,

      this.zeitBestaetigt -
        this.aufgabenStart

    );

  },

  lernzeitAnhalten() {

    this.pause();

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.erfassen();

      if (!Zeitmessung.inaktiv) {
        Zeitmessung.intervallBestaetigen();
      }

      Zeitmessung.automatischePause();

    }

  },

  lernzeitFortsetzen() {

    if (

      !this.aktiv ||

      this.pausiert ||

      this.speicherWartezeit ||

      this.speicherBlockiert ||

      this.beendenAngefordert ||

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

  },


  /* =======================================================
     07 – AUTOMATISCHE INAKTIVITÄT
     ======================================================= */

  inaktivitaetPause() {

    if (

      !this.aktiv ||

      this.pausiert ||

      this.beendenAngefordert ||

      this.speicherWartezeit ||

      this.speicherBlockiert

    ) return;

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

    if (

      !this.aktiv ||

      this.pausiert ||

      this.beendenAngefordert

    ) return;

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

   if (this.tagesgrenzePruefen()) {
      return;
    }
     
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

    if (

      this.tagesende ||

      this.beendenAngefordert

    ) {

      this.beenden();
      return;

    }

    if (this.speicherBlockiert) {

      this.lernzeitAnhalten();

      this.feedbackSetzen(

        "Speicherung angehalten. " +
        "Bitte einen Erwachsenen holen.",

        "#b91c1c"

      );

      this.tasteAktualisieren();

      return;

    }

    // Bereits abgegebene Antwort nach
    // einer Pause automatisch übernehmen.

    if (this.ausstehendeAntwort) {

      this.antwortUebernahmePlanen();

      this.tasteAktualisieren();

      this.anzeigen();

      return;

    }
     
    if (this.naechsteAusstehend) {

      this.naechsteAusstehend = false;

      this.aufgabeAbschliessen();

    } else {

      this.lernzeitFortsetzen();

    }

    if (this.aktiv) {

      this.zeitstandBestaetigen();
      this.tasteAktualisieren();
      this.anzeigen();

    }

  },


  /* =======================================================
     09 – EINGABEFELDER
     ======================================================= */

  feldWaehlen(feld) {

    if (!this.eingabeErlaubt()) return;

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

    if (!taste) return;

    if (this.speicherBlockiert) {

      taste.textContent = "Erneut speichern";

      taste.disabled = this.speichert;

    } else if (this.beendenAngefordert) {

      taste.textContent = "Wird gespeichert ...";

      taste.disabled = true;

    } else if (this.ausstehendeAntwort) {

      taste.textContent = "Einen Moment ...";

      taste.disabled = true;

    } else if (this.loesungSichtbar) {

      taste.textContent = "Nächste Aufgabe →";

      taste.disabled = false;

    } else if (this.wartet) {

      taste.textContent = "Richtig! ✓";

      taste.disabled = true;

    } else if (

      this.aufgabe?.restEingabe &&

      this.eingabefeld === "antwort"

    ) {

      taste.textContent = "Weiter zum Rest →";

      taste.disabled = false;

    } else {

      taste.textContent = "Überprüfen ✓";

      taste.disabled = false;

    }

  },


  /* =======================================================
     10 – ZAHLENBLOCK
     ======================================================= */

  eingabeErlaubt() {

    if (this.tagesgrenzePruefen()) {
      return false;
    }

    return (

      this.aktiv &&

      !this.wartet &&

      !this.pausiert &&

      !this.speicherBlockiert &&

      !this.speicherWartezeit &&

      !this.ausstehendeAntwort &&

      !this.beendenAngefordert &&

      !document.hidden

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

      !this.beendenAngefordert &&

      this.tagesgrenzePruefen()

    ) return;

    if (

      !this.aktiv ||

      this.pausiert ||

      document.hidden

    ) return;

    // Erneute Speicherung auch während
    // des Trainingsabschlusses ermöglichen.

    if (this.speicherBlockiert) {

      Speicherung.erneutVersuchen();

      return;

    }

    if (

      this.beendenAngefordert ||

      this.speicherWartezeit ||

      this.ausstehendeAntwort

    ) return;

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

    if (this.tagesgrenzePruefen()) {
      return;
    }

    if (

      !this.aktiv ||

      this.pausiert ||

      this.speicherBlockiert ||

      this.beendenAngefordert

    ) return;

    if (this.tageszielLokalErreicht()) {

      this.beenden();

      return;

    }

    clearTimeout(this.wechselTimer);

    this.wechselTimer = null;
    this.naechsteAusstehend = false;

    this.aufgabenId = this.idErstellen();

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

    document.getElementById("zahlenblock")
      .hidden = false;

    this.eingabefeld = "antwort";

    this.feldAnzeigeAktualisieren();

    this.lernzeitFortsetzen();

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

    if (!this.eingabeErlaubt()) return;

    if (this.ausstehendeAntwort) return;

    const startzeit = performance.now();

    const antwort = document
      .getElementById("antwort").value.trim();

    const rest = this.aufgabe.restEingabe

      ? document.getElementById("rest")
          .value.trim()

      : "0";

    if (

      !/^\d+$/.test(antwort) ||
      !/^\d+$/.test(rest) ||
      Number(antwort) > 999999 ||
      Number(rest) > 999999

    ) {

      this.feedbackSetzen(
        "Bitte gib eine gültige Zahl ein.",
        "#d97706"
      );

      return;

    }

    this.zeitstandBestaetigen();

    const daten = {

      trainingsId: this.trainingsId,
      aufgabenId: this.aufgabenId,
      trainingstag: this.trainingstag,
      datum: new Date().toISOString(),

      modus: this.modus,
      fach: this.aufgabe.fach,
      rechenart: this.aufgabe.rechenart,
      aufgabe: this.aufgabe.aufgabe,

      soll: this.aufgabe.ergebnis,
      sollRest: this.aufgabe.rest ?? 0,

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

    const richtig =

      daten.antwort === Number(daten.soll) &&

      daten.rest === Number(daten.sollRest);

    // Antwort unveränderlich zwischenspeichern.

    this.ausstehendeAntwort = {

      daten: daten,
      richtig: richtig,
      auswahl: this.aufgabe.auswahl,
      startzeit: startzeit

    };

    this.ausstehendeAntwortUebernehmen();

  },


  // -------------------------------------------------------
  // 13.1 – Ausstehende Antwort übernehmen
  // -------------------------------------------------------

  ausstehendeAntwortUebernehmen() {

    if (!this.aktiv) return;

    if (!this.ausstehendeAntwort) return;

    if (this.speicherBlockiert) return;

    if (

      !this.beendenAngefordert &&

      (this.pausiert || document.hidden)

    ) return;

    if (!Speicherung.kannAufnehmen()) {

      this.speicherWartezeit = true;

      this.lernzeitAnhalten();

      this.feedbackSetzen(

        "Einen Moment, deine Antworten " +
        "werden gespeichert.",

        "#d97706"

      );

      this.tasteAktualisieren();

      Speicherung.speichern();

      return;

    }

    const eintrag = this.ausstehendeAntwort; 
    const verarbeitungsStart = performance.now();

      this.letzteSpeicherwarteDauer =

  verarbeitungsStart - eintrag.startzeit;


    const daten = eintrag.daten;
    const richtig = eintrag.richtig;

    // Vor der Übergabe entfernen, damit synchrone
    // Statusmeldungen keine doppelte Übergabe auslösen.

    this.ausstehendeAntwort = null;

    const aufgenommen = Speicherung.hinzufuegen(

      daten,

      richtig

    );

    if (!aufgenommen) {

      this.ausstehendeAntwort = eintrag;

      this.speicherWartezeit = true;

      this.lernzeitAnhalten();

      this.tasteAktualisieren();

      return;

    }

    this.speicherWartezeit = false;

    this.versuch = daten.versuch;

    this.ergebnisse.push({

      ...daten,

      richtig: richtig,

      loesungAngezeigt:

        !richtig && daten.versuch === 3,

      gold: 0,

      bestaetigt: false,

      abgelaufen: false,

      auswahl: eintrag.auswahl

    });

    // Beim Beenden keine weitere Aufgabe erzeugen.

    if (this.beendenAngefordert) {

      this.speicherAnzeigeAktualisieren();

      this.tasteAktualisieren();

      return;

    }

    this.lernzeitFortsetzen();

    if (richtig) {

      this.richtigeAntwort();

    } else if (this.versuch === 3) {

      this.loesungAnzeigen();

    } else {

      this.falscheAntwort();

    }


   this.letzteRueckmeldungDauer =

     performance.now() - verarbeitungsStart;


  },


  // -------------------------------------------------------
  // 13.2 – Automatische Antwortübernahme planen
  // -------------------------------------------------------

  antwortUebernahmePlanen() {

    if (!this.aktiv) return;

    if (!this.ausstehendeAntwort) return;

    if (this.antwortUebernahmeGeplant) return;

    this.antwortUebernahmeGeplant = true;

    const trainingsId = this.trainingsId;

    queueMicrotask(() => {

      if (this.trainingsId !== trainingsId) return;

      this.antwortUebernahmeGeplant = false;

      if (!this.aktiv) return;

      this.tagesgrenzePruefen();

      if (!this.aktiv) return;

      this.ausstehendeAntwortUebernehmen();

    });

  },




  /* =======================================================
     14 – SPEICHERWARTESCHLANGE
     ======================================================= */

  speicherStatusAktualisieren(status) {

    this.speichert = status.speichert;

    // Kompatibilität mit bisherigen Modulen

    this.offeneSpeicherung =

      status.offen > 0

        ? { anzahl: status.offen }

        : null;

    if (!this.aktiv) return;

    if (this.zeitmodulVerfuegbar()) {

      if (status.speichert) {

        Zeitmessung.antwortSpeicherungBeginnen();

      } else {

        Zeitmessung.antwortSpeicherungBeenden();

      }

    }

    this.speicherBlockiert =
      status.blockiert;

    if (status.blockiert) {

      this.lernzeitAnhalten();

    }

    // Ausstehende Antwort automatisch übernehmen,
    // sobald wieder Speicherplatz vorhanden ist.

    if (

      this.ausstehendeAntwort &&

      !status.voll &&

      !status.blockiert

    ) {

      this.antwortUebernahmePlanen();

    }

    this.speicherAnzeigeAktualisieren();

    this.tasteAktualisieren();

  },


  speicherAnzeigeAktualisieren() {

    if (!this.speichermodulVerfuegbar()) {
      return;
    }

    const feld =
      document.getElementById("speicherStatus");

    if (!feld) return;

    const status = Speicherung.status();

    let text = "";
    let farbe = "";


    // Anzahl der offenen Antworten.

    let warteschlange =

      "Speicherung: " +

      status.offen +

      " / " +

      status.maximum;


    // Zusätzlich vorgemerkte Antwort.

    if (this.ausstehendeAntwort) {

      warteschlange += " + 1 wartend";

    }


    // Speicherung dauerhaft angehalten.

    if (status.blockiert) {

      text =

        "Speicherung angehalten · " +

        warteschlange;

      farbe = "#ef4444";


    // Vorübergehender Verbindungsfehler.

    } else if (status.fehlerInFolge > 0) {

      text =

        "Verbindung wird geprüft … · " +

        warteschlange;

      farbe = "#f59e0b";


    // Warteschlange voll.

    } else if (this.ausstehendeAntwort) {

      text = warteschlange;

      farbe = "#f59e0b";


    // Normale Speicherung.

    } else if (

      status.offen > 0 ||

      status.speichert

    ) {

      text = warteschlange;

      farbe = "#94a3b8";


    // Alle Antworten bestätigt.

    } else {

      text = "Alles gespeichert ✓";

      farbe = "#22c55e";

    }


    feld.hidden = false;

    feld.style.color = farbe;

    this.textSetzen(

      "speicherStatus",

      text

    );

  },


  speicherAblehnungBehandeln(
    ergebnis,
    antworten
  ) {

    this.speicherBlockiert = true;

    this.speicherFehler =

      ergebnis.meldung ||

      ergebnis.status;

    this.lernzeitAnhalten();

    clearTimeout(this.wechselTimer);

    if (this.wechselTimer !== null) {

      this.naechsteAusstehend = true;

    }

    this.wechselTimer = null;

    let meldung =

      "Speicherung angehalten. " +
      "Bitte einen Erwachsenen holen.";

    if (ergebnis.status === "NEUER_TAG") {

      meldung =

        "Ein neuer Trainingstag hat begonnen. " +
        "Es sind noch alte Antworten offen.";

    } else if (

      ergebnis.status === "TAGESZIEL_ERLEDIGT"

    ) {

      meldung =

        "Das Tagesziel wurde bereits erreicht. " +
        "Offene Antworten müssen geprüft werden.";

    }

    this.feedbackSetzen(

      meldung,

      "#b91c1c"

    );

    this.speicherAnzeigeAktualisieren();

    this.tasteAktualisieren();

    console.error(

      "[Training] Paket abgelehnt:",

      ergebnis.status,

      "Antworten:",

      antworten.length

    );

  },


  /* =======================================================
     15 – SERVERBESTÄTIGUNGEN
     ======================================================= */

  // -------------------------------------------------------
  // 15.1 – Gespeicherte Antworten bestätigen
  // -------------------------------------------------------
  serverBestaetigung(antworten, stand) {

    if (!this.aktiv) return;

    let goldNeuGesamt = 0;

    for (const bestaetigung of antworten) {

      const id = bestaetigung.id;

      if (
        this.bestaetigteAntworten.has(id)
      ) continue;

      this.bestaetigteAntworten.add(id);

      const daten = bestaetigung.daten;

      const ergebnis = bestaetigung.ergebnis;

      const goldNeu =

        Number(ergebnis.goldNeu) || 0;

      this.goldVerdient += goldNeu;

      goldNeuGesamt += goldNeu;

      const lokal = this.ergebnisse.find(

        eintrag =>

          eintrag.aufgabenId ===
            daten.aufgabenId &&

          eintrag.versuch ===
            daten.versuch

      );

      if (lokal) {

        lokal.bestaetigt = true;

        lokal.gold = goldNeu;

        lokal.richtig = ergebnis.richtig;

        lokal.loesungAngezeigt =
          ergebnis.hilfe;

      }

    }

    this.standUebernehmen(stand);

    this.speicherFehler = "";

    this.speicherBlockiert = false;

    // Gold anzeigen, ohne die Rückmeldung
    // der aktuellen Aufgabe zu überschreiben.

    if (goldNeuGesamt > 0) {

      console.log(

        "[Training] Gold bestätigt:",

        goldNeuGesamt

      );

    }

    if (

      this.modus === "tag" &&

      stand.datum !== this.trainingstag

    ) {

      this.tagesende = true;

      this.beenden();

      return;

    }

    this.anzeigen();

    if (

      this.tageszielLokalErreicht() &&

      !this.beendenAngefordert &&

      this.wechselTimer === null

    ) {

      this.beenden();

    }

  },

  // -------------------------------------------------------
  // 15.2 – Abgelaufene Antworten verarbeiten
  // -------------------------------------------------------

  serverAblauf(antworten, stand) {

    if (!this.aktiv) return;

    for (const abgelaufen of antworten) {

      const daten = abgelaufen.daten;

      const lokal = this.ergebnisse.find(

        eintrag =>

          eintrag.aufgabenId ===
            daten.aufgabenId &&

          eintrag.versuch ===
            daten.versuch

      );

      if (lokal && !lokal.bestaetigt) {

        lokal.abgelaufen = true;

        lokal.gold = 0;

      }

    }

    this.standUebernehmen(stand);

    console.warn(

      "[Training] Abgelaufene Antworten:",

      antworten.length

    );

    if (this.modus === "tag") {

      this.tagesende = true;

      this.beenden();

    }

  },

  // -------------------------------------------------------
  // 15.3 – Speicherung abgeschlossen
  // -------------------------------------------------------  

  speicherungAbgeschlossen() {

    if (!this.aktiv) return;

    this.speichert = false;

    this.offeneSpeicherung = null;

    this.speicherFehler = "";

    this.speicherBlockiert = false;


    // Eine separat wartende Antwort muss
    // zuerst übernommen werden.

    if (this.ausstehendeAntwort) {

      this.antwortUebernahmePlanen();

      this.speicherAnzeigeAktualisieren();

      this.tasteAktualisieren();

      return;

    }


    this.speicherWartezeit = false;


    // Angefordertes Trainingsende abschließen.

    if (this.beendenAngefordert) {

      this.abschlussAnzeigen();

      return;

    }


    // Tagesgrenze beachten.

    if (this.tagesgrenzePruefen()) {

      return;

    }


    // Erreichtes Tagesziel abschließen.

    if (this.tageszielLokalErreicht()) {

      this.beenden();

      return;

    }


    // Ausstehenden Aufgabenwechsel durchführen.

    if (

      this.naechsteAusstehend &&

      !this.pausiert &&

      !document.hidden

    ) {

      this.naechsteAusstehend = false;

      this.aufgabeAbschliessen();

    }


    // Angehaltene Lernzeit nach erfolgreicher
    // Speicherung wieder aufnehmen.
    //
    // Manuelle und automatische Pausen
    // bleiben weiterhin bestehen.

    if (

      this.aktiv &&

      this.zeitStart === null &&

      !this.pausiert &&

      !this.automatischPausiert &&

      !this.speicherBlockiert &&

      !this.speicherWartezeit &&

      !this.beendenAngefordert &&

      !this.ausstehendeAntwort &&

      !document.hidden

    ) {

      this.lernzeitFortsetzen();

    }


    this.speicherAnzeigeAktualisieren();

    this.tasteAktualisieren();

    this.anzeigen();

  },



  /* =======================================================
     16 – ERGEBNISVERARBEITUNG
     ======================================================= */

  // -------------------------------------------------------
  // 16.1 – Richtige Antwort
  // -------------------------------------------------------

  richtigeAntwort() {

    this.geloest++;

    if (this.versuch === 1) {

      this.erster++;

    } else if (this.versuch === 2) {

      this.zweiter++;

    } else {

      this.dritter++;

    }

    this.wartet = true;

    this.feedbackSetzen(

      "Richtig! ⭐",

      "#16a34a"

    );

    this.tasteAktualisieren();

    this.anzeigen();

    if (this.pausiert || document.hidden) {

      this.naechsteAusstehend = true;

      if (!this.pausiert) {
        this.pauseAktivieren("hintergrund");
      }

      return;

    }

    // Kurze sichtbare Rückmeldung.
    // Kein Warten auf die Serverbestätigung.

    clearTimeout(this.wechselTimer);

    this.wechselTimer = setTimeout(

      () => {

        this.wechselTimer = null;

        this.aufgabeAbschliessen();

      },

      this.wechselDauer

    );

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

        " Rest " +

        this.aufgabe.rest;

    }

    this.feedbackSetzen(

      "Die richtige Lösung ist: " + loesung,

      "#2563eb"

    );

    document.getElementById("antwort")
      .value = this.aufgabe.ergebnis;

    document.getElementById("rest")
      .value = this.aufgabe.rest ?? 0;

    document.getElementById("zahlenblock")
      .hidden = true;

    this.tasteAktualisieren();

    this.lernzeitFortsetzen();

    this.anzeigen();

  },


  /* =======================================================
     17 – AUFGABENWECHSEL
     ======================================================= */

  aufgabeAbschliessen() {

    if (!this.aktiv) return;

    if (this.beendenAngefordert) return;

    if (this.tagesgrenzePruefen()) {
      return;
    }

    if (

      this.pausiert ||

      this.speicherBlockiert ||

      this.speicherWartezeit ||

      this.ausstehendeAntwort ||

      document.hidden

    ) {

      this.naechsteAusstehend = true;

      return;

    }

    if (this.tageszielLokalErreicht()) {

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

    // Ausschließlich bestätigtes Gold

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

      const lokal =
        this.lokalerTagesfortschritt();

      const prozent = Math.min(

        100,

        lokal / this.ziel * 100

      );

      balken.style.width = prozent + "%";

      this.textSetzen(

        "fortschrittText",

        lokal +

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

        lokal >= this.ziel

          ? (

              this.speicherLeer()

                ? "Tagesziel geschafft!"

                : "Tagesziel geschafft! " +
                  "Wird gespeichert ..."

            )

          : "Noch " +

            (this.ziel - lokal) +

            " Aufgaben!"

      );

    // Freies Üben

    } else {

      const lokal =
        this.lokalerUebungsfortschritt();

      const prozent = Math.min(

        100,

        lokal / this.uebungsziel * 100

      );

      balken.style.width = prozent + "%";

      this.textSetzen(

        "fortschrittText",

        lokal +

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

          this.uebungsziel - lokal

        ) +

        " Aufgaben für " +

        this.uebungsbonus +

        " Gold!"

      );

    }

    this.speicherAnzeigeAktualisieren();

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

    const speicherStatistik =

      this.speichermodulVerfuegbar()

        ? Speicherung.performanceStatistik()

        : {};

    return {

      version: this.version,

      ...speicherStatistik,

      
letzteRueckmeldungMillisekunden:

  Math.round(
    this.letzteRueckmeldungDauer
  ),

letzteSpeicherwarteMillisekunden:

  Math.round(
    this.letzteSpeicherwarteDauer
  ),

      lokalGeloest:
        this.geloest,

      bestaetigteAntworten:
        this.bestaetigteAntworten.size,

      goldVerdient:
        this.goldVerdient,

      offeneSpeicherung:
        this.offeneAntworten(),

      speichert:
        this.speichert,

      speicherBlockiert:
        this.speicherBlockiert,

      speicherWartezeit:
        this.speicherWartezeit,

      beendenAngefordert:
        this.beendenAngefordert

    };

  },


  /* =======================================================
     20 – TRAINING BEENDEN
     ======================================================= */

  beenden() {

    if (!this.aktiv) return;

    this.beendenAngefordert = true;

    this.beendenTimer();

    this.lernzeitAnhalten();

    document.getElementById("beendenDialog")
      .hidden = true;

    this.pausiert = false;

    document.getElementById("pausenseite")
      .hidden = true;

    document.getElementById("trainingsseite")
      .hidden = false;

    document.getElementById("zahlenblock")
      .hidden = true;

    // Bereits abgegebene Antworten auch
    // während des Trainingsabschlusses übernehmen.

    if (this.ausstehendeAntwort) {

      this.antwortUebernahmePlanen();

    }

    if (!this.speicherLeer()) {

      if (this.speicherBlockiert) {

        this.feedbackSetzen(

          "Es sind noch Antworten offen. " +
          "Bitte einen Erwachsenen holen.",

          "#b91c1c"

        );

      } else {

        this.feedbackSetzen(

          "Deine Antworten werden gespeichert. " +
          "Gleich hast du es geschafft!",

          "#16a34a"

        );

        Speicherung.speichern();

      }

      this.tasteAktualisieren();

      return;

    }

    this.abschlussAnzeigen();

  },

  abschlussAnzeigen() {

    if (!this.aktiv) return;

    if (!this.speicherLeer()) return;

    if (!Speicherung.abschliessen()) return;

        this.aktiv = false;

    this.beendenTimer();

    // Abschlussstatistik ausschließlich aus
    // bestätigten Serverergebnissen berechnen.

    const bestaetigt = this.ergebnisse.filter(

      eintrag =>

        eintrag.bestaetigt === true &&

        eintrag.abgelaufen !== true

    );

    const richtig = bestaetigt.filter(

      eintrag => eintrag.richtig === true

    );

    this.geloest = richtig.length;

    this.erster = richtig.filter(

      eintrag => eintrag.versuch === 1

    ).length;

    this.zweiter = richtig.filter(

      eintrag => eintrag.versuch === 2

    ).length;

    this.dritter = richtig.filter(

      eintrag => eintrag.versuch === 3

    ).length;

    this.hilfe = bestaetigt.filter(

      eintrag =>
        eintrag.loesungAngezeigt === true

    ).length;

    this.goldVerdient = bestaetigt.reduce(

      (summe, eintrag) =>

        summe + (Number(eintrag.gold) || 0),

      0

    );

    this.pausiert = false;
    this.automatischPausiert = false;
    this.naechsteAusstehend = false;

    this.beendenAngefordert = false;

    document.getElementById("pausenseite")
      .hidden = true;

    document.getElementById("trainingsseite")
      .hidden = true;

    document.getElementById("abschlussseite")
      .hidden = false;

    document.getElementById("beendenDialog")
      .hidden = true;

    let titel = "⭐ Super gemacht!";

    if (this.modus === "tag") {

      if (

        this.serverStand?.datum ===
          this.trainingstag &&

        this.tagesfortschritt >= this.ziel

      ) {

        titel = "🏆 Tagesziel geschafft!";

      } else if (

        this.serverStand?.datum !==
          this.trainingstag

      ) {

        titel = "Ein neuer Trainingstag beginnt!";

      } else if (this.tagesende) {

        titel = "Dein Trainingstag ist beendet!";

      }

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

      Zeitmessung.antwortSpeicherungBeenden();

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

    if (Training.tagesgrenzePruefen()) {
      return;
    }

    if (document.hidden) {

      Training.pauseAktivieren("hintergrund");

    }

  }

);


/* =========================================================
   ENDE – TRAININGSMODUL VERSION 1.5.1
   ========================================================= */
