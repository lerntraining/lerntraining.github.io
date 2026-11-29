
// ==========================================
// TRAININGSMODUL – VERSION 1.1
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


  // TRAINING STARTEN

  starten(modus, config) {

    this.beendenTimer();

    this.aktiv = true;
    this.modus = modus;
    this.config = config || {};

    this.versuch = 0;
    this.geloest = 0;
    this.erster = 0;
    this.zweiter = 0;
    this.dritter = 0;
    this.hilfe = 0;
    this.sekunden = 0;

    this.ergebnisse = [];
    this.wartet = false;
    this.loesungSichtbar = false;
    this.pausiert = false;
    this.naechsteAusstehend = false;

    document.getElementById("pausenseite")
      .hidden = true;

    this.ziel = Math.max(
      1,
      Math.floor(
        Number(this.config.Tagesziel) || 30
      )
    );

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
      this.pausiert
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

    document.getElementById("antwort")
      .classList.toggle(
        "aktivFeld",
        feld === "antwort"
      );

    document.getElementById("rest")
      .classList.toggle(
        "aktivFeld",
        feld === "rest"
      );

    this.tasteAktualisieren();

  },


  // BESCHRIFTUNG DER HAUPTTASTE

  tasteAktualisieren() {

    const taste =
      document.getElementById("pruefen");

    if (this.loesungSichtbar) {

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
      this.pausiert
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
      this.pausiert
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
      this.pausiert
    ) return;

    document.getElementById(
      this.eingabefeld
    ).value = "";

  },


  // HAUPTTASTE

  hauptTaste() {

    if (!this.aktiv || this.pausiert) return;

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

    if (!this.aktiv || this.pausiert) return;

    clearTimeout(this.wechselTimer);

    this.wechselTimer = null;
    this.naechsteAusstehend = false;

    this.aufgabe = Mathe.aufgabeErstellen(
      this.modus,
      this.config
    );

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


  // ANTWORT ÜBERPRÜFEN

  pruefen() {

    if (
      !this.aktiv ||
      this.wartet ||
      this.pausiert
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

    this.versuch++;

    const richtig = Mathe.antwortPruefen(
      this.aufgabe,
      antwort,
      rest
    );

    const hilfeNoetig =
      !richtig && this.versuch === 3;


    // JEDEN VERSUCH ERFASSEN

    this.ergebnisse.push({

      datum: new Date().toISOString(),
      modus: this.modus,
      fach: this.aufgabe.fach,
      rechenart: this.aufgabe.rechenart,
      aufgabe: this.aufgabe.aufgabe,

      soll: this.aufgabe.ergebnis,
      sollRest: this.aufgabe.rest,

      antwort: Number(antwort),
      rest: Number(rest),

      versuch: this.versuch,
      richtig: richtig,
      loesungAngezeigt: hilfeNoetig,

      zeit: Math.round(
        (this.zeit() - this.aufgabenStart) * 10
      ) / 10

    });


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

      feedback.textContent =
        lob[Math.floor(
          Math.random() * lob.length
        )];

      feedback.style.color = "#16a34a";

      this.wartet = true;

      document.getElementById("pruefen")
        .disabled = true;

      this.anzeigen();

      const aktuelleAufgabe = this.aufgabe;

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

      }, 1000);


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

      document.getElementById("pruefen")
        .disabled = false;

      this.tasteAktualisieren();

      this.anzeigen();


    // ERSTER ODER ZWEITER FEHLVERSUCH

    } else {

      feedback.textContent =
        this.versuch === 1
          ? "Fast! Versuch es noch einmal. 💪"
          : "Du hast noch einen Versuch! 🍀";

      feedback.style.color = "#d97706";

      document.getElementById("antwort")
        .value = "";

      document.getElementById("rest")
        .value = "";

      this.feldWaehlen("antwort");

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
      this.geloest >= this.ziel
    ) {

      this.beenden();

    } else {

      this.neueAufgabe();

    }

  },


  // LIVE-STATISTIK ANZEIGEN

  anzeigen() {

    document.getElementById("trainingszeit")
      .textContent = this.zeitText();

    document.getElementById("geloest")
      .textContent = this.geloest;

    document.getElementById("erster")
      .textContent = this.erster;

    document.getElementById("zweiter")
      .textContent = this.zweiter;

    document.getElementById("dritter")
      .textContent = this.dritter;

    document.getElementById("hilfe")
      .textContent = this.hilfe;

    const fortschritt =
      document.getElementById("fortschritt");

    fortschritt.hidden =
      this.modus !== "tag";

    if (this.modus === "tag") {

      const prozent = Math.min(
        100,
        this.geloest / this.ziel * 100
      );

      document.getElementById("balken")
        .style.width = prozent + "%";

      document.getElementById("fortschrittText")
        .textContent =
          this.geloest + " von " + this.ziel;

    }

  },


  // TRAINING BEENDEN

  beenden() {

    if (!this.aktiv) return;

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

    document.getElementById("abschlussTitel")
      .textContent =
        this.modus === "tag" &&
        this.geloest >= this.ziel
          ? "🏆 Tagesziel geschafft!"
          : "⭐ Super gemacht!";

    document.getElementById("abschlussAnzahl")
      .textContent = this.geloest;

    document.getElementById("abschlussZeit")
      .textContent = this.zeitText();

    document.getElementById("abschlussErster")
      .textContent = this.erster;

    document.getElementById("abschlussZweiter")
      .textContent = this.zweiter;

    document.getElementById("abschlussDritter")
      .textContent = this.dritter;

    document.getElementById("abschlussHilfe")
      .textContent = this.hilfe;

    const gesamt =
      this.geloest + this.hilfe;

    const quote = gesamt > 0
      ? Math.round(this.erster / gesamt * 100)
      : 0;

    document.getElementById("abschlussQuote")
      .textContent = quote + " %";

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
