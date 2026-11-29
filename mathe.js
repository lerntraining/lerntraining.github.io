
// ==========================================
// MATHEMODUL – VERSION 1.0
// ==========================================

const Mathe = {

  rechenarten: [
    "Addition",
    "Subtraktion",
    "Multiplikation",
    "Division",
    "Division_mit_Rest"
  ],

  standard: {
    Zahlenraum_Addition: 100,
    Zahlenraum_Subtraktion: 100,
    Einmaleins_Min: 1,
    Einmaleins_Max: 10,
    Division_Max: 100,
    Divisor_Max: 10
  },

  zufall(min, max) {
    return Math.floor(
      Math.random() * (max - min + 1)
    ) + min;
  },

  zahl(wert, standard, min, max) {
    const n = Number(wert);

    if (!Number.isInteger(n) || n < min || n > max) {
      return standard;
    }

    return n;
  },

  aufgabeErstellen(modus, einstellungen = {}) {

    const config = {
      ...this.standard,
      ...einstellungen
    };

    let arten = this.rechenarten.slice();

    // Beim Tagesziel nur aktivierte Rechenarten
    if (modus === "tag") {
      arten = arten.filter(
        art => config[art] === true
      );
    }

    if (arten.length === 0) {
      throw new Error(
        "Keine Rechenart aktiviert."
      );
    }

    const art = arten[
      this.zufall(0, arten.length - 1)
    ];

    let a, b, ergebnis;
    let rest = 0;
    let zeichen;

    const addMax = this.zahl(
      config.Zahlenraum_Addition, 100, 2, 10000
    );

    const subMax = this.zahl(
      config.Zahlenraum_Subtraktion, 100, 1, 10000
    );

    const faktorMax = this.zahl(
      config.Einmaleins_Max, 10, 1, 100
    );

    const faktorMin = this.zahl(
      config.Einmaleins_Min, 1, 1, faktorMax
    );

    const divMax = this.zahl(
      config.Division_Max, 100, 3, 10000
    );

    const divisorMax = Math.min(
      divMax - 1,
      this.zahl(config.Divisor_Max, 10, 2, 100)
    );

    switch (art) {

      case "Addition":

        a = this.zufall(1, addMax - 1);
        b = this.zufall(1, addMax - a);

        ergebnis = a + b;
        zeichen = "+";
        break;


      case "Subtraktion":

        a = this.zufall(1, subMax);
        b = this.zufall(1, a);

        ergebnis = a - b;
        zeichen = "−";
        break;


      case "Multiplikation":

        a = this.zufall(faktorMin, faktorMax);
        b = this.zufall(faktorMin, faktorMax);

        ergebnis = a * b;
        zeichen = "×";
        break;


      case "Division":

        b = this.zufall(2, divisorMax);

        ergebnis = this.zufall(
          1, Math.floor(divMax / b)
        );

        a = ergebnis * b;
        zeichen = ":";
        break;


      case "Division_mit_Rest":

        b = this.zufall(2, divisorMax);

        ergebnis = this.zufall(
          1, Math.floor((divMax - 1) / b)
        );

        rest = this.zufall(
          1, Math.min(b - 1, divMax - ergebnis * b)
        );

        a = ergebnis * b + rest;
        zeichen = ":";
        break;

    }

    return {
      fach: "Mathematik",
      rechenart: art,
      aufgabe: a + " " + zeichen + " " + b,
      ergebnis: ergebnis,
      rest: rest,
      restEingabe: art === "Division_mit_Rest"
    };

  },

  antwortPruefen(aufgabe, antwort, rest = 0) {

    if (String(antwort).trim() === "") {
      return false;
    }

    if (aufgabe.restEingabe &&
        String(rest).trim() === "") {
      return false;
    }

    const ergebnisRichtig =
      Number(antwort) === aufgabe.ergebnis;

    const restRichtig =
      !aufgabe.restEingabe ||
      Number(rest) === aufgabe.rest;

    return ergebnisRichtig && restRichtig;

  }

};

