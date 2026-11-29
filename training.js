
// ==========================================
// TRAININGSMODUL – VERSION 1.0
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
  ziel: 30,
  sekunden: 0,
  timer: null,
  zeitStart: null,
  aufgabenStart: 0,
  ergebnisse: [],
  config: {},
  wartet: false,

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
    this.sekunden = 0;
    this.ergebnisse = [];
    this.wartet = false;

    this.ziel = Math.max(
      1, Math.floor(Number(this.config.Tagesziel) || 30)
    );

    this.zeitStart = document.hidden
      ? null : Date.now();

    this.timer = setInterval(() => {
      this.anzeigen();
    }, 250);

    this.neueAufgabe();

  },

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

    if (this.aktiv && this.zeitStart === null) {
      this.zeitStart = Date.now();
    }

  },

  beendenTimer() {

    this.pause();
    clearInterval(this.timer);
    this.timer = null;

  },

  neueAufgabe() {

    if (!this.aktiv) return;

    this.aufgabe = Mathe.aufgabeErstellen(
      this.modus,
      this.config
    );

    this.versuch = 0;
    this.wartet = false;
    this.aufgabenStart = this.zeit();

    document.getElementById("rechenaufgabe")
      .textContent = this.aufgabe.aufgabe + " = ?";

    document.getElementById("antwort").value = "";
    document.getElementById("rest").value = "";

    document.getElementById("restbereich")
      .hidden = !this.aufgabe.restEingabe;

    document.getElementById("rechenart")
      .textContent = this.aufgabe.rechenart
        .replace(/_/g, " ");

    document.getElementById("feedback")
      .textContent = "";

    document.getElementById("pruefen")
      .disabled = false;

    this.anzeigen();

  },

  pruefen() {

    if (!this.aktiv || this.wartet) return;

    const antwort = document
      .getElementById("antwort").value.trim();

    const rest = this.aufgabe.restEingabe
      ? document.getElementById("rest").value.trim()
      : "0";

    const feedback =
      document.getElementById("feedback");

    if (!/^\d+$/.test(antwort) ||
        !/^\d+$/.test(rest)) {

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
      zeit: Math.round(
        (this.zeit() - this.aufgabenStart) * 10
      ) / 10
    });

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
        lob[Math.floor(Math.random() * lob.length)];

      feedback.style.color = "#16a34a";

      this.wartet = true;

      document.getElementById("pruefen")
        .disabled = true;

      this.anzeigen();

      const aktuelleAufgabe = this.aufgabe;

      setTimeout(() => {

        if (!this.aktiv ||
            this.aufgabe !== aktuelleAufgabe) return;

        if (this.modus === "tag" &&
            this.geloest >= this.ziel) {

          this.beenden();

        } else {

          this.neueAufgabe();

        }

      }, 1000);

    } else {

      feedback.textContent =
        "Fast! Versuch es noch einmal. 💪";

      feedback.style.color = "#d97706";

      document.getElementById("antwort").value = "";
      document.getElementById("rest").value = "";

    }

  },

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

    const fortschritt =
      document.getElementById("fortschritt");

    fortschritt.hidden = this.modus !== "tag";

    if (this.modus === "tag") {

      const prozent = Math.min(
        100, this.geloest / this.ziel * 100
      );

      document.getElementById("balken")
        .style.width = prozent + "%";

      document.getElementById("fortschrittText")
        .textContent =
          this.geloest + " von " + this.ziel;

    }

  },

  beenden() {

    this.aktiv = false;
    this.beendenTimer();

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

    const quote = this.geloest > 0
      ? Math.round(this.erster / this.geloest * 100)
      : 0;

    document.getElementById("abschlussQuote")
      .textContent = quote + " %";

  }

};

document.addEventListener("visibilitychange", () => {

  if (!Training.aktiv) return;

  if (document.hidden) {
    Training.pause();
  } else {
    Training.fortsetzen();
  }

});

