
 // ==========================================
 // MATHEMODUL – VERSION 1.4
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


  // ==========================================
  // ZAHLENRÄUME UND RECHENARTEN
  // ==========================================

  grenzen(einstellungen = {}) {

    const config = {
      ...this.standard,
      ...einstellungen
    };

    const faktorMax = this.zahl(
      config.Einmaleins_Max, 10, 1, 100
    );

    const divMax = this.zahl(
      config.Division_Max, 100, 3, 10000
    );

    return {

      addMax: this.zahl(
        config.Zahlenraum_Addition, 100, 2, 10000
      ),

      subMax: this.zahl(
        config.Zahlenraum_Subtraktion, 100, 1, 10000
      ),

      faktorMin: this.zahl(
        config.Einmaleins_Min, 1, 1, faktorMax
      ),

      faktorMax: faktorMax,

      divMax: divMax,

      divisorMax: Math.min(
        divMax - 1,
        this.zahl(config.Divisor_Max, 10, 2, 100)
      )

    };

  },

  aktiveRechenarten(modus, config = {}) {

    let arten = this.rechenarten.slice();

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

    return arten;

  },


  // ==========================================
  // AUFGABENSCHLÜSSEL
  // ==========================================

  aufgabenSchluessel(aufgabe) {

    return aufgabe.rechenart +
      "|" +
      aufgabe.aufgabe;

  },


  // ==========================================
  // GEWICHTETE ZUFALLSAUSWAHL
  // ==========================================

  gewichtetWaehlen(liste, gewicht) {

    if (!liste.length) return null;

    const gewichte = liste.map(element => {

      const n = Number(gewicht(element));

      return Number.isFinite(n)
        ? Math.max(0, n)
        : 0;

    });

    const gesamt = gewichte.reduce(
      (summe, n) => summe + n, 0
    );

    if (gesamt <= 0) return null;

    let los = Math.random() * gesamt;

    for (let i = 0; i < liste.length; i++) {

      los -= gewichte[i];

      if (los < 0) {

        return liste[i];

      }

    }

    return liste[liste.length - 1];

  },


  // ==========================================
  // AUFGABENOBJEKT ERSTELLEN
  // ==========================================

  aufgabeAusZahlen(art, a, b) {

    let ergebnis;
    let rest = 0;
    let zeichen;

    switch (art) {

      case "Addition":

        ergebnis = a + b;
        zeichen = "+";
        break;

      case "Subtraktion":

        ergebnis = a - b;
        zeichen = "−";
        break;

      case "Multiplikation":

        ergebnis = a * b;
        zeichen = "×";
        break;

      case "Division":
      case "Division_mit_Rest":

        if (b === 0) return null;

        ergebnis = Math.floor(a / b);
        rest = a % b;
        zeichen = ":";
        break;

      default:

        return null;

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


  // ==========================================
  // BEKANNTE AUFGABE WIEDERHERSTELLEN
  // ==========================================

  bekannteAufgabe(eintrag, modus, config = {}) {

    if (!eintrag) return null;

    const art = eintrag.rechenart;

    const arten = this.aktiveRechenarten(
      modus, config
    );

    if (!arten.includes(art)) return null;

    const text = String(
      eintrag.aufgabe || ""
    );

    const teile = text.match(
      /^\s*(\d+)\s*([+\-−×x*÷:/·])\s*(\d+)\s*$/
    );

    if (!teile) return null;

    const a = Number(teile[1]);
    const b = Number(teile[3]);
    const zeichen = teile[2];

    if (
      !Number.isSafeInteger(a) ||
      !Number.isSafeInteger(b) ||
      a < 1 ||
      b < 1
    ) return null;

    const g = this.grenzen(config);

    switch (art) {

      case "Addition":

        if (
          zeichen !== "+" ||
          a + b > g.addMax
        ) return null;

        break;

      case "Subtraktion":

        if (
          !["-", "−"].includes(zeichen) ||
          a > g.subMax ||
          b > a
        ) return null;

        break;

      case "Multiplikation":

        if (
          !["×", "x", "*", "·"].includes(zeichen) ||
          a < g.faktorMin ||
          b < g.faktorMin ||
          a > g.faktorMax ||
          b > g.faktorMax
        ) return null;

        break;

      case "Division":
      case "Division_mit_Rest":

        if (
          ![":", "÷", "/"].includes(zeichen) ||
          a > g.divMax ||
          b < 2 ||
          b > g.divisorMax ||
          a < b
        ) return null;

        if (
          art === "Division" &&
          a % b !== 0
        ) return null;

        if (
          art === "Division_mit_Rest" &&
          a % b === 0
        ) return null;

        break;

    }

    return this.aufgabeAusZahlen(
      art, a, b
    );

  },


  // ==========================================
  // NORMALE ZUFALLSAUFGABE
  // ==========================================

  zufallsAufgabe(modus, config = {}, wunschArt = null) {

    const arten = this.aktiveRechenarten(
      modus, config
    );

    const art = arten.includes(wunschArt)

      ? wunschArt

      : arten[this.zufall(0, arten.length - 1)];

    const g = this.grenzen(config);

    let a, b, ergebnis, rest;

    switch (art) {

      case "Addition":

        a = this.zufall(1, g.addMax - 1);
        b = this.zufall(1, g.addMax - a);
        break;

      case "Subtraktion":

        a = this.zufall(1, g.subMax);
        b = this.zufall(1, a);
        break;

      case "Multiplikation":

        a = this.zufall(
          g.faktorMin, g.faktorMax
        );

        b = this.zufall(
          g.faktorMin, g.faktorMax
        );

        break;

      case "Division":

        b = this.zufall(2, g.divisorMax);

        ergebnis = this.zufall(
          1, Math.floor(g.divMax / b)
        );

        a = ergebnis * b;
        break;

      case "Division_mit_Rest":

        b = this.zufall(2, g.divisorMax);

        ergebnis = this.zufall(
          1, Math.floor((g.divMax - 1) / b)
        );

        rest = this.zufall(

          1,

          Math.min(
            b - 1,
            g.divMax - ergebnis * b
          )

        );

        a = ergebnis * b + rest;
        break;

    }

    return this.aufgabeAusZahlen(
      art, a, b
    );

  },


  // ==========================================
  // SCHWÄCHENAUFGABE AUSWÄHLEN
  // ==========================================

  schwaechenAufgabe(
    modus,
    config,
    statistik,
    letzteAufgaben
  ) {

    const arten = this.aktiveRechenarten(
      modus, config
    );

    const bekannte = Array.isArray(
      statistik.aufgaben
    ) ? statistik.aufgaben : [];

    const rechenarten = Array.isArray(
      statistik.rechenarten
    ) ? statistik.rechenarten : [];

    const kandidaten = [];

    bekannte.forEach(eintrag => {

      const schwierigkeit =
        Number(eintrag.schwierigkeit) || 0;

      if (schwierigkeit <= 0) return;

      const aufgabe = this.bekannteAufgabe(
        eintrag, modus, config
      );

      if (!aufgabe) return;

      if (letzteAufgaben.includes(
        this.aufgabenSchluessel(aufgabe)
      )) return;

      kandidaten.push({

        aufgabe: aufgabe,
        schwierigkeit: schwierigkeit

      });

    });

    const schwacheArten = rechenarten.filter(
      eintrag =>

        arten.includes(eintrag.rechenart) &&
        Number(eintrag.schwierigkeit) > 0
    );


    // Bei vorhandenen Möglichkeiten:
    // 70 % konkrete Schwächenaufgaben
    // 30 % Aufgaben einer schwachen Rechenart

    const konkreteAufgabe =

      kandidaten.length > 0 &&

      (
        schwacheArten.length === 0 ||
        Math.random() < 0.7
      );

    if (konkreteAufgabe) {

      const auswahl = this.gewichtetWaehlen(

        kandidaten,

        eintrag => eintrag.schwierigkeit

      );

      if (auswahl) return auswahl.aufgabe;

    }

    const schwacheArt = this.gewichtetWaehlen(

      schwacheArten,

      eintrag => eintrag.schwierigkeit

    );

    if (schwacheArt) {

      for (let i = 0; i < 30; i++) {

        const aufgabe = this.zufallsAufgabe(

          modus,
          config,
          schwacheArt.rechenart

        );

        if (!letzteAufgaben.includes(
          this.aufgabenSchluessel(aufgabe)
        )) {

          return aufgabe;

        }

      }

    }

    const auswahl = this.gewichtetWaehlen(

      kandidaten,

      eintrag => eintrag.schwierigkeit

    );

    return auswahl
      ? auswahl.aufgabe
      : null;

  },


  // ==========================================
  // HAUPTFUNKTION AUFGABENAUSWAHL
  // ==========================================

  aufgabeErstellen(
    modus,
    einstellungen = {},
    optionen = {}
  ) {

    const letzteAufgaben = Array.isArray(
      optionen.letzteAufgaben
    ) ? optionen.letzteAufgaben.slice(-3) : [];

    const statistik =
      optionen.statistik || {};

    if (optionen.schwaeche === true) {

      const aufgabe = this.schwaechenAufgabe(

        modus,
        einstellungen,
        statistik,
        letzteAufgaben

      );

      if (aufgabe) {

        return {
          ...aufgabe,
          auswahl: "schwaeche"
        };

      }

    }


    // Zufallsaufgabe ohne Wiederholung suchen

    let aufgabe;

    for (let i = 0; i < 60; i++) {

      aufgabe = this.zufallsAufgabe(
        modus, einstellungen
      );

      if (!letzteAufgaben.includes(
        this.aufgabenSchluessel(aufgabe)
      )) {

        return {
          ...aufgabe,
          auswahl: "zufall"
        };

      }

    }


    // Bei sehr kleinen Zahlenräumen
    // Wiederholung notfalls zulassen

    return {
      ...aufgabe,
      auswahl: "zufall"
    };

  },


  // ==========================================
  // ANTWORT PRÜFEN
  // ==========================================

  antwortPruefen(aufgabe, antwort, rest = 0) {

    if (String(antwort).trim() === "") {

      return false;

    }

    if (
      aufgabe.restEingabe &&
      String(rest).trim() === ""
    ) {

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
