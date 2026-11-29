
// ==========================================
// TRAININGSMODUL – VERSION 1.4
// Intelligentes Schwächentraining
// ==========================================

const Training = {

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
  naechsteAusstehend: false,

  // SPEICHERUNG UND GOLD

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

  // NEU IN VERSION 1.4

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


  // EINDEUTIGE ID ERSTELLEN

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


  // OPTIONALE ANZEIGEFELDER

  textSetzen(id, text) {

    const feld = document.getElementById(id);

    if (feld) {

      feld.textContent = text;

    }

  },


  // SCHWÄCHENANTEIL AUS EINSTELLUNGEN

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

    return Math.max(
      0,
      Math.min(100, zahl)
    );

  },


  // SCHWÄCHENAUFGABEN GLEICHMÄSSIG VERTEILEN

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


  // SERVERSTAND ÜBERNEHMEN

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


    // AKTUELLE SCHWÄCHENSTATISTIK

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


  // TRAINING STARTEN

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
    this.naechsteAusstehend = false;
    this.speichert = false;
    this.offeneSpeicherung = null;
    this.tagesende = false;


    // SCHWÄCHENTRAINING VORBEREITEN

    this.statistik = {

      aufgaben: [],
      rechenarten: []

    };

    this.aufgabenAnzahl = 0;
    this.schwaechenAnzahl = 0;
    this.zufallsAnzahl = 0;

    this.schwaechenanteil =
      this.schwaechenanteilLesen();

    // Zufälliger Startpunkt verhindert,
    // dass kurze Übungseinheiten immer
    // mit demselben Aufgabentyp beginnen.

    this.schwaechenPuffer =
      Math.floor(Math.random() * 100);

    this.standUebernehmen(stand);

    console.log(

      "Training gestartet:",
      this.modus,
      "Schwächenanteil:",
      this.schwaechenanteil + "%"

    );

    document.getElementById("pausenseite")
      .hidden = true;

    this.zeitStart = document.hidden
      ? null
      : Date.now();

    this.timer = setInterval(() => {

      if (!this.pausiert) {

        this.anzeigen();

      }

    }, 250);

    this.neueAufgabe();

    if (document.hidden) {

      this.pauseAktivieren();

    }

  },


  // ZEITMESSUNG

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


  // PAUSENBILDSCHIRM

  pauseAktivieren() {

    if (!this.aktiv || this.pausiert) return;

    this.pausiert = true;

    this.pause();

    if (this.wechselTimer !== null) {

      clearTimeout(this.wechselTimer);

      this.wechselTimer = null;
      this.naechsteAusstehend = true;

    }

    document.getElementById("pausenzeit")
      .textContent = this.zeitText();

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

    document.getElementById("pausenseite")
      .hidden = true;

    document.getElementById("trainingsseite")
      .hidden = false;

    if (this.tagesende) {

      this.beenden();
      return;

    }

    this.fortsetzen();

    if (this.naechsteAusstehend) {

      this.naechsteAusstehend = false;

      this.aufgabeAbschliessen();

    }

    if (this.aktiv) {

      this.anzeigen();

    }

  },


  // EINGABEFELDER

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


  // BESCHRIFTUNG DER HAUPTTASTE

  tasteAktualisieren() {

    const taste =
      document.getElementById("pruefen");

    if (this.speichert) {

      taste.textContent =
        "Wird gespeichert ...";

    } else if (this.offeneSpeicherung) {

      taste.textContent =
        "Erneut speichern";

    } else if (this.loesungSichtbar) {

      taste.textContent =
        "Nächste Aufgabe →";

    } else if (
      this.aufgabe.restEingabe &&
      this.eingabefeld === "antwort"
    ) {

      taste.textContent =
        "Weiter zum Rest →";

    } else {

      taste.textContent =
        "Überprüfen ✓";

    }

  },


  // INTEGRIERTER ZAHLENBLOCK

  ziffer(zahl) {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    if (!/^[0-9]$/.test(String(zahl))) {

      return;

    }

    const feld = document.getElementById(
      this.eingabefeld
    );

    if (feld.value.length < 6) {

      feld.value += String(zahl);

    }

  },

  loeschen() {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    const feld = document.getElementById(
      this.eingabefeld
    );

    feld.value = feld.value.slice(0, -1);

  },

  feldLeeren() {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    document.getElementById(
      this.eingabefeld
    ).value = "";

  },


  // HAUPTTASTE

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

      this.neueAufgabe();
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

        const feedback =
          document.getElementById("feedback");

        feedback.textContent =
          "Gib zuerst das Ergebnis ein.";

        feedback.style.color = "#d97706";

        return;

      }

      this.feldWaehlen("rest");

      return;

    }

    this.pruefen();

  },


  // NEUE AUFGABE ERSTELLEN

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


    // INTELLIGENTE AUFGABENAUSWAHL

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


    // WIEDERHOLUNGEN VERMEIDEN

    const schluessel =
      Mathe.aufgabenSchluessel(
        this.aufgabe
      );

    this.letzteAufgaben.push(schluessel);

    this.letzteAufgaben =
      this.letzteAufgaben.slice(-3);


    // INTERNE AUSWAHLSTATISTIK

    this.aufgabenAnzahl++;

    if (
      this.aufgabe.auswahl === "schwaeche"
    ) {

      this.schwaechenAnzahl++;

    } else {

      this.zufallsAnzahl++;

    }

    console.log(

      "Aufgabe " + this.aufgabenAnzahl,

      this.aufgabe.aufgabe,

      "Auswahl:",
      this.aufgabe.auswahl,

      "Schwächen:",
      this.schwaechenAnzahl,

      "Zufall:",
      this.zufallsAnzahl

    );


    // AUFGABE ANZEIGEN

    this.versuch = 0;
    this.wartet = false;
    this.loesungSichtbar = false;
    this.aufgabenStart = this.zeit();

    document.getElementById("rechenaufgabe")
      .textContent =
        this.aufgabe.aufgabe + " = ?";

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

    this.anzeigen();

  },


  // ANTWORT ERFASSEN

  pruefen() {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert ||
      this.speichert ||
      this.offeneSpeicherung
    ) return;

    const antwort = document
      .getElementById("antwort").value.trim();

    const rest = this.aufgabe.restEingabe
      ? document.getElementById("rest")
          .value.trim()
      : "0";

    const feedback =
      document.getElementById("feedback");

    if (
      !/^\d+$/.test(antwort) ||
      !/^\d+$/.test(rest)
    ) {

      feedback.textContent =
        "Bitte gib eine Zahl ein.";

      feedback.style.color = "#d97706";

      return;

    }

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

        (this.zeit() - this.aufgabenStart) * 10

      ) / 10

    };

    this.antwortSpeichern();

  },


  // ANTWORT AN GOOGLE SHEETS SENDEN

  async antwortSpeichern() {

    if (
      !this.aktiv ||
      this.speichert ||
      !this.offeneSpeicherung
    ) return;

    const daten = this.offeneSpeicherung;

    const feedback =
      document.getElementById("feedback");

    const taste =
      document.getElementById("pruefen");

    this.speichert = true;
    this.wartet = true;

    this.pause();

    taste.disabled = true;

    this.tasteAktualisieren();

    feedback.textContent =
      "Deine Antwort wird gespeichert ...";

    feedback.style.color = "#64748b";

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
        cache: "no-store"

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

      this.speichert = false;

      feedback.textContent =
        "Verbindung unterbrochen. " +
        "Bitte erneut speichern.";

      feedback.style.color = "#b91c1c";

      taste.disabled = false;

      this.tasteAktualisieren();

      console.error(fehler);

      return;

    }


    // SPEICHERUNG BESTÄTIGT

    this.speichert = false;
    this.offeneSpeicherung = null;

    // Enthält jetzt auch die neu berechnete
    // Schwächenstatistik des Servers.

    this.standUebernehmen(ergebnis.stand);


    // TAGESWECHSEL ODER TAGESZIEL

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


    // ERGEBNIS ÜBERNEHMEN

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

    this.fortsetzen();


    // RICHTIGE ANTWORT

    if (richtig) {

      this.geloest++;

      if (this.versuch === 1) {

        this.erster++;

      } else if (this.versuch === 2) {

        this.zweiter++;

      } else {

        this.dritter++;

      }

      const lob = [

        "Super gemacht! ⭐",
        "Klasse! 🎉",
        "Genau richtig! 👍",
        "Weiter so! 🚀",
        "Spitze! 🤖"

      ];

      let lobText = lob[Math.floor(

        Math.random() * lob.length

      )];

      if (goldNeu > 0) {

        lobText += " +" + goldNeu + " Gold!";

      }

      feedback.textContent = lobText;
      feedback.style.color = "#16a34a";

      this.wartet = true;

      taste.disabled = true;

      this.anzeigen();

      const aktuelleAufgabe = this.aufgabe;

      if (this.pausiert) {

        this.naechsteAusstehend = true;

        return;

      }

      this.wechselTimer = setTimeout(() => {

        this.wechselTimer = null;

        if (
          !this.aktiv ||
          this.aufgabe !== aktuelleAufgabe
        ) return;

        if (this.pausiert) {

          this.naechsteAusstehend = true;
          return;

        }

        this.aufgabeAbschliessen();

      }, goldNeu > 0 ? 1400 : 1000);


    // DRITTER FEHLVERSUCH

    } else if (hilfeNoetig) {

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

      feedback.textContent =
        "Die richtige Lösung ist: " + loesung;

      feedback.style.color = "#2563eb";

      document.getElementById("antwort")
        .value = this.aufgabe.ergebnis;

      document.getElementById("rest")
        .value = this.aufgabe.rest;

      document.getElementById("zahlenblock")
        .hidden = true;

      taste.disabled = false;

      this.tasteAktualisieren();

      this.anzeigen();


    // ERSTER ODER ZWEITER FEHLVERSUCH

    } else {

      this.wartet = false;

      feedback.textContent =
        this.versuch === 1
          ? "Fast! Versuch es noch einmal. 💪"
          : "Du hast noch einen Versuch! 🍀";

      feedback.style.color = "#d97706";

      document.getElementById("antwort")
        .value = "";

      document.getElementById("rest")
        .value = "";

      this.eingabefeld = "antwort";

      taste.disabled = false;

      this.feldAnzeigeAktualisieren();

      this.anzeigen();

    }

  },


  // AUFGABENWECHSEL UND TAGESZIEL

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


  // LIVE-STATISTIK ANZEIGEN

  anzeigen() {

    this.textSetzen(
      "trainingszeit",
      this.zeitText()
    );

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


    // TAGESTRAINING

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


    // FREIES ÜBEN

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


  // INTERNE SCHWÄCHENSTATISTIK
  // Für Funktionstests in der Browserkonsole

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


  // TRAINING BEENDEN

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


    // AUSWAHLSTATISTIK FÜR FUNKTIONSTESTS

    console.log(

      "Training beendet – Auswahlstatistik:",

      this.auswahlStatistik()

    );

  }

};


// ==========================================
// AUTOMATISCHE PAUSE IM HINTERGRUND
// ==========================================

document.addEventListener(

  "visibilitychange",

  () => {

    if (!Training.aktiv) return;

    if (document.hidden) {

      Training.pauseAktivieren();

    }

  }

);
// ==========================================
// ZEITSTEUERUNG – VERSION 1.5
// ==========================================

Training.automatischPausiert = false;
Training.zeitBestaetigt = 0;
Training.aufgabenZeitBestaetigt = 0;

Training.zeitmodulVerfuegbar = function () {

  return (
    typeof Zeitmessung !== "undefined" &&
    Zeitmessung.aktiv
  );

};

Training.zeitstandBestaetigen = function () {

  if (!this.aktiv || this.pausiert) return;

  this.zeitBestaetigt = this.zeit();

  this.aufgabenZeitBestaetigt = Math.max(
    0,
    this.zeitBestaetigt - this.aufgabenStart
  );

};


// ==========================================
// AUTOMATISCHE INAKTIVITÄTSPAUSE
// ==========================================

Training.inaktivitaetPause = function () {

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

};


// ==========================================
// BESTEHENDE FUNKTIONEN ERWEITERN
// ==========================================

(function () {

  const originalStarten = Training.starten;
  const originalNeueAufgabe = Training.neueAufgabe;
  const originalPauseAktivieren = Training.pauseAktivieren;
  const originalPauseBeenden = Training.pauseBeenden;
  const originalBeenden = Training.beenden;
  const originalPruefen = Training.pruefen;


  // TRAINING STARTEN

  Training.starten = function (
    modus,
    config,
    stand
  ) {

    this.automatischPausiert = false;
    this.zeitBestaetigt = 0;
    this.aufgabenZeitBestaetigt = 0;

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.inaktivitaetsgrenzeSetzen(
        config?.Inaktivitaetsgrenze ?? 5
      );

      Zeitmessung.beiInaktivitaet = () => {

        this.inaktivitaetPause();

      };

      Zeitmessung.fortsetzen();

    }

    return originalStarten.call(
      this,
      modus,
      config,
      stand
    );

  };


  // NEUE AUFGABE

  Training.neueAufgabe = function () {

    const vorherigeId = this.aufgabenId;

    const ergebnis =
      originalNeueAufgabe.call(this);

    if (
      this.aktiv &&
      this.aufgabe &&
      this.aufgabenId !== vorherigeId
    ) {

      this.aufgabenZeitBestaetigt = 0;

      if (this.zeitmodulVerfuegbar()) {

        Zeitmessung.training(
          "mathematik",
          this.aufgabe.rechenart,
          this.modus
        );

      }

    }

    return ergebnis;

  };


  // PAUSE AKTIVIEREN

  Training.pauseAktivieren = function (
    grund = "manuell"
  ) {

    if (!this.aktiv || this.pausiert) return;

    const automatisch =
      grund === "automatisch" ||
      grund === "hintergrund" ||
      document.hidden;

    this.automatischPausiert =
      automatisch;

    if (this.zeitmodulVerfuegbar()) {

      if (automatisch) {

        if (
          grund !== "automatisch"
        ) {

          Zeitmessung.unterbrechen();

        }

        Zeitmessung.automatischePause();

      } else {

        Zeitmessung.pause(
          "mathematik",
          this.aufgabe?.rechenart || "",
          this.modus
        );

      }

    }

    return originalPauseAktivieren.call(
      this
    );

  };


  // PAUSE BEENDEN

  Training.pauseBeenden = function () {

    if (
      !this.aktiv ||
      !this.pausiert ||
      document.hidden
    ) return;

    this.automatischPausiert = false;

    if (this.zeitmodulVerfuegbar()) {

      Zeitmessung.training(
        "mathematik",
        this.aufgabe?.rechenart || "",
        this.modus
      );

      Zeitmessung.fortsetzen();

    }

    const ergebnis =
      originalPauseBeenden.call(this);

    this.zeitstandBestaetigen();

    return ergebnis;

  };


  // ANTWORT ÜBERPRÜFEN

  Training.pruefen = function () {

    this.zeitstandBestaetigen();

    return originalPruefen.call(this);

  };


  // TRAINING BEENDEN

  Training.beenden = function () {

    const warAktiv = this.aktiv;

    const ergebnis =
      originalBeenden.call(this);

    if (warAktiv && !this.aktiv) {

      this.automatischPausiert = false;

      if (this.zeitmodulVerfuegbar()) {

        Zeitmessung.menue("mathematik");

        Zeitmessung.fortsetzen();

        Zeitmessung.speichern();

      }

    }

    return ergebnis;

  };

})();


// ==========================================
// BENUTZERINTERAKTIONEN BESTÄTIGEN
// ==========================================

function trainingInteraktionBestaetigen() {

  if (!Training.aktiv) return;
  if (Training.pausiert) return;
  if (document.hidden) return;

  if (Training.zeitmodulVerfuegbar()) {

    Zeitmessung.interaktion();

  }

  if (!Training.pausiert) {

    Training.zeitstandBestaetigen();

  }

}

if ("PointerEvent" in window) {

  document.addEventListener(
    "pointerdown",
    trainingInteraktionBestaetigen,
    true
  );

} else {

  document.addEventListener(
    "touchstart",
    trainingInteraktionBestaetigen,
    true
  );

  document.addEventListener(
    "mousedown",
    trainingInteraktionBestaetigen,
    true
  );

}

document.addEventListener(
  "keydown",
  trainingInteraktionBestaetigen,
  true
);

document.addEventListener(
  "scroll",
  trainingInteraktionBestaetigen,
  true
);

console.log(
  "Training – Zeitsteuerung 1.5 geladen."
);
