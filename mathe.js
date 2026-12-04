
/* =========================================================
   LERNTRAINER – MATHEMATIKMODUL
   VERSION 1.5.1

   INHALTSVERZEICHNIS

   01 – Konfiguration und Standardwerte
   02 – Allgemeine Hilfsfunktionen
   03 – Zahlenräume und Rechenarten
   04 – Aufgabenschlüssel
   05 – Gewichtete Zufallsauswahl
   06 – Aufgabenobjekt erstellen
   07 – Bekannte Aufgabe wiederherstellen
   08 – Normale Zufallsaufgabe
   09 – Intelligentes Schwächentraining
   10 – Zentrale Aufgabenauswahl
   11 – Lokale Antwortprüfung
   12 – Moduldiagnose

   ========================================================= */

"use strict";

const Mathe = {

  /* =======================================================
     01 – KONFIGURATION UND STANDARDWERTE
     ======================================================= */

  version: "1.5.1",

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


  /* =======================================================
     02 – ALLGEMEINE HILFSFUNKTIONEN
     ======================================================= */

  // -------------------------------------------------------
  // 02.1 – Ganzzahlige Zufallszahl
  // -------------------------------------------------------

  zufall(min, max) {

    return Math.floor(

      Math.random() * (max - min + 1)

    ) + min;

  },


  // -------------------------------------------------------
  // 02.2 – Zahlenwert überprüfen
  // -------------------------------------------------------

  zahl(wert, standard, min, max) {

    const n = Number(wert);

    if (
      !Number.isInteger(n) ||
      n < min ||
      n > max
    ) {

      return standard;

    }

    return n;

  },


  /* =======================================================
     03 – ZAHLENRÄUME UND RECHENARTEN
     ======================================================= */

  // -------------------------------------------------------
  // 03.1 – Zahlenräume aus Einstellungen übernehmen
  // -------------------------------------------------------

  grenzen(einstellungen = {}) {

    const config = {

      ...this.standard,

      ...einstellungen

    };

    const faktorMax = this.zahl(

      config.Einmaleins_Max,
      10,
      1,
      100

    );

    const divMax = this.zahl(

      config.Division_Max,
      100,
      3,
      10000

    );

    return {

      addMax: this.zahl(

        config.Zahlenraum_Addition,
        100,
        2,
        10000

      ),

      subMax: this.zahl(

        config.Zahlenraum_Subtraktion,
        100,
        1,
        10000

      ),

      faktorMin: this.zahl(

        config.Einmaleins_Min,
        1,
        1,
        faktorMax

      ),

      faktorMax: faktorMax,

      divMax: divMax,

      divisorMax: Math.min(

        divMax - 1,

        this.zahl(
          config.Divisor_Max,
          10,
          2,
          100
        )

      )

    };

  },


  // -------------------------------------------------------
  // 03.2 – Verfügbare Rechenarten ermitteln
  //
  // Tagestraining:
  // Nur aktivierte Rechenarten verwenden.
  //
  // Freies Üben:
  // Alle Rechenarten verwenden.
  // -------------------------------------------------------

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


  /* =======================================================
     04 – AUFGABENSCHLÜSSEL
     ======================================================= */

  // Eindeutige Kombination aus Rechenart und Aufgabe.
  //
  // Wird von training.js verwendet, um Wiederholungen
  // innerhalb der letzten drei Aufgaben zu vermeiden.

  aufgabenSchluessel(aufgabe) {

    return aufgabe.rechenart +

      "|" +

      aufgabe.aufgabe;

  },


  /* =======================================================
     05 – GEWICHTETE ZUFALLSAUSWAHL
     ======================================================= */

  // Elemente mit höherem Gewicht besitzen eine
  // entsprechend höhere Auswahlwahrscheinlichkeit.

  gewichtetWaehlen(liste, gewicht) {

    if (!liste.length) return null;

    const gewichte = liste.map(element => {

      const n = Number(gewicht(element));

      return Number.isFinite(n)

        ? Math.max(0, n)

        : 0;

    });

    const gesamt = gewichte.reduce(

      (summe, n) => summe + n,

      0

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


  /* =======================================================
     06 – AUFGABENOBJEKT ERSTELLEN
     ======================================================= */

  // -------------------------------------------------------
  // 06.1 – Ergebnis und Rechenzeichen bestimmen
  // -------------------------------------------------------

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


    // -----------------------------------------------------
    // 06.2 – Einheitliches Aufgabenobjekt zurückgeben
    //
    // Schnittstelle zu training.js:
    //
    // fach
    // rechenart
    // aufgabe
    // ergebnis
    // rest
    // restEingabe
    // -----------------------------------------------------

    return {

      fach: "Mathematik",

      rechenart: art,

      aufgabe: a + " " + zeichen + " " + b,

      ergebnis: ergebnis,

      rest: rest,

      restEingabe: art === "Division_mit_Rest"

    };

  },


  /* =======================================================
     07 – BEKANNTE AUFGABE WIEDERHERSTELLEN
     ======================================================= */

  bekannteAufgabe(eintrag, modus, config = {}) {

    if (!eintrag) return null;


    // -----------------------------------------------------
    // 07.1 – Rechenart überprüfen
    // -----------------------------------------------------

    const art = eintrag.rechenart;

    const arten = this.aktiveRechenarten(

      modus,

      config

    );

    if (!arten.includes(art)) return null;


    // -----------------------------------------------------
    // 07.2 – Gespeicherte Aufgabe zerlegen
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 07.3 – Aktuelle Zahlenräume überprüfen
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 07.4 – Gültige Aufgabe wiederherstellen
    // -----------------------------------------------------

    return this.aufgabeAusZahlen(

      art,

      a,

      b

    );

  },


  /* =======================================================
     08 – NORMALE ZUFALLSAUFGABE
     ======================================================= */

  zufallsAufgabe(
    modus,
    config = {},
    wunschArt = null
  ) {

    // -----------------------------------------------------
    // 08.1 – Rechenart auswählen
    // -----------------------------------------------------

    const arten = this.aktiveRechenarten(

      modus,

      config

    );

    const art = arten.includes(wunschArt)

      ? wunschArt

      : arten[this.zufall(0, arten.length - 1)];

    const g = this.grenzen(config);

    let a, b, ergebnis, rest;


    // -----------------------------------------------------
    // 08.2 – Zufallszahlen erzeugen
    // -----------------------------------------------------

    switch (art) {


      // Addition

      case "Addition":

        a = this.zufall(

          1,

          g.addMax - 1

        );

        b = this.zufall(

          1,

          g.addMax - a

        );

        break;


      // Subtraktion ohne negatives Ergebnis

      case "Subtraktion":

        a = this.zufall(

          1,

          g.subMax

        );

        b = this.zufall(

          1,

          a

        );

        break;


      // Multiplikation

      case "Multiplikation":

        a = this.zufall(

          g.faktorMin,

          g.faktorMax

        );

        b = this.zufall(

          g.faktorMin,

          g.faktorMax

        );

        break;


      // Division ohne Rest

      case "Division":

        b = this.zufall(

          2,

          g.divisorMax

        );

        ergebnis = this.zufall(

          1,

          Math.floor(g.divMax / b)

        );

        a = ergebnis * b;

        break;


      // Division mit Rest

      case "Division_mit_Rest":

        b = this.zufall(

          2,

          g.divisorMax

        );

        ergebnis = this.zufall(

          1,

          Math.floor((g.divMax - 1) / b)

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


    // -----------------------------------------------------
    // 08.3 – Aufgabenobjekt zurückgeben
    // -----------------------------------------------------

    return this.aufgabeAusZahlen(

      art,

      a,

      b

    );

  },


  /* =======================================================
     09 – INTELLIGENTES SCHWÄCHENTRAINING
     ======================================================= */

  schwaechenAufgabe(
    modus,
    config,
    statistik,
    letzteAufgaben
  ) {

    // -----------------------------------------------------
    // 09.1 – Verfügbare Schwächendaten übernehmen
    // -----------------------------------------------------

    const arten = this.aktiveRechenarten(

      modus,

      config

    );

    const bekannte = Array.isArray(

      statistik.aufgaben

    ) ? statistik.aufgaben : [];

    const rechenarten = Array.isArray(

      statistik.rechenarten

    ) ? statistik.rechenarten : [];

    const kandidaten = [];


    // -----------------------------------------------------
    // 09.2 – Geeignete Problemaufgaben sammeln
    // -----------------------------------------------------

    bekannte.forEach(eintrag => {

      const schwierigkeit =

        Number(eintrag.schwierigkeit) || 0;

      if (schwierigkeit <= 0) return;

      const aufgabe = this.bekannteAufgabe(

        eintrag,

        modus,

        config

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


    // -----------------------------------------------------
    // 09.3 – Schwache Rechenarten ermitteln
    // -----------------------------------------------------

    const schwacheArten = rechenarten.filter(

      eintrag =>

        arten.includes(eintrag.rechenart) &&

        Number(eintrag.schwierigkeit) > 0

    );


    // -----------------------------------------------------
    // 09.4 – Auswahlstrategie
    //
    // Wenn beide Möglichkeiten vorhanden sind:
    //
    // 70 % konkrete Schwächenaufgaben
    // 30 % Aufgaben einer schwachen Rechenart
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 09.5 – Aufgabe einer schwachen Rechenart
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 09.6 – Alternative Schwächenaufgabe
    // -----------------------------------------------------

    const auswahl = this.gewichtetWaehlen(

      kandidaten,

      eintrag => eintrag.schwierigkeit

    );

    return auswahl

      ? auswahl.aufgabe

      : null;

  },


  /* =======================================================
     10 – ZENTRALE AUFGABENAUSWAHL
     ======================================================= */

  // Schnittstelle zu training.js:
  //
  // Mathe.aufgabeErstellen(
  //   modus,
  //   einstellungen,
  //   {
  //     schwaeche,
  //     statistik,
  //     letzteAufgaben
  //   }
  // );
  //
  // Rückgabe:
  // Vollständiges Aufgabenobjekt mit zusätzlicher
  // Kennzeichnung der Auswahlart.

  aufgabeErstellen(
    modus,
    einstellungen = {},
    optionen = {}
  ) {

    // -----------------------------------------------------
    // 10.1 – Auswahlparameter vorbereiten
    // -----------------------------------------------------

    const letzteAufgaben = Array.isArray(

      optionen.letzteAufgaben

    ) ? optionen.letzteAufgaben.slice(-3) : [];

    const statistik =

      optionen.statistik || {};


    // -----------------------------------------------------
    // 10.2 – Gezielte Schwächenaufgabe
    // -----------------------------------------------------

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


    // -----------------------------------------------------
    // 10.3 – Zufallsaufgabe ohne Wiederholung
    // -----------------------------------------------------

    let aufgabe;

    for (let i = 0; i < 60; i++) {

      aufgabe = this.zufallsAufgabe(

        modus,

        einstellungen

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


    // -----------------------------------------------------
    // 10.4 – Rückfalllösung bei kleinen Zahlenräumen
    //
    // Wenn keine alternative Aufgabe gefunden wird,
    // darf eine Wiederholung stattfinden.
    // -----------------------------------------------------

    return {

      ...aufgabe,

      auswahl: "zufall"

    };

  },


  /* =======================================================
     11 – LOKALE ANTWORTPRÜFUNG
     ======================================================= */

  // Prüft eine Antwort ohne Serververbindung.
  //
  // Die verbindliche Prüfung für Speicherung und
  // Goldvergabe erfolgt weiterhin im Backend.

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


/* =========================================================
   12 – MODULDIAGNOSE
   ========================================================= */

console.log(

  "Mathematikmodul – Version " +

  Mathe.version +

  " geladen."

);


/* =========================================================
   ENDE – MATHEMATIKMODUL VERSION 1.5.1
   ========================================================= */
