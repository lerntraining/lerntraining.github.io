
/* =====================================================
   ELTERNZENTRALE – TAGESZIELE
   Version 1.5.2
   =====================================================

   INHALTSVERZEICHNIS

   01 – Modul und Datum
   02 – Sichtbarkeit der Tagesziele
   03 – Zeitformatierung
   04 – Aufgabenfortschritt
   05 – Lernzeitfortschritt
   06 – Tagesziele je Schulfach
   07 – Fortschrittsanzeige erstellen
   08 – Tagesziele darstellen
   09 – Automatische Tests

   ===================================================== */

const ElternTagesziele = {

  version: "1.5.2",


  /* =====================================================
     01 – DATUM
     ===================================================== */

  heute() {

    const teile = new Intl.DateTimeFormat(
      "de-DE",
      {
        timeZone: "Europe/Berlin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(new Date());

    const wert = typ =>
      teile.find(t => t.type === typ).value;

    return (

      wert("year") + "-" +
      wert("month") + "-" +
      wert("day")

    );

  },


  /* =====================================================
     02 – SICHTBARKEIT DER TAGESZIELE
     ===================================================== */

  sichtbar(
    daten,
    zeitraum,
    heute = this.heute()
  ) {

    if (!daten || !daten.tagesziele) {

      return false;

    }

    if (
      zeitraum !== "heute" &&
      zeitraum !== "tag"
    ) {

      return false;

    }

    const ziele = daten.tagesziele;

    if (

      ziele.version !== this.version ||

      ziele.datum !== heute ||

      !ziele.faecher ||

      typeof ziele.faecher !== "object" ||

      Array.isArray(ziele.faecher)

    ) {

      return false;

    }

    if (daten.kalender) {

      return (

        daten.kalender.zeitraum === "tag" &&

        daten.kalender.bezugsdatum === heute &&

        daten.kalender.start === heute &&

        daten.kalender.ende === heute

      );

    }

    return (

      daten.zeiten?.start === heute &&

      daten.zeiten?.ende === heute

    );

  },


  /* =====================================================
     03 – ZEITFORMATIERUNG
     ===================================================== */

  zeitText(sekunden, aufrunden = false) {

    if (

      typeof sekunden !== "number" ||

      !Number.isFinite(sekunden) ||

      sekunden < 0

    ) {

      throw new Error(
        "Ungültige Lernzeit."
      );

    }

    const s = aufrunden
      ? Math.ceil(sekunden)
      : Math.floor(sekunden);

    const minuten = Math.floor(s / 60);

    const rest = String(s % 60)
      .padStart(2, "0");

    return minuten + ":" + rest;

  },


  /* =====================================================
     04 – AUFGABENFORTSCHRITT
     ===================================================== */

  aufgabenBerechnen(aufgaben) {

    if (

      !aufgaben ||

      !Number.isSafeInteger(aufgaben.ziel) ||

      aufgaben.ziel < 1 ||

      !Number.isSafeInteger(aufgaben.erledigt) ||

      aufgaben.erledigt < 0

    ) {

      return null;

    }

    const ziel = aufgaben.ziel;

    const erledigt = aufgaben.erledigt;

    const rest = Math.max(
      0,
      ziel - erledigt
    );

    const erreicht = erledigt >= ziel;

    return {

      typ: "aufgaben",

      titel: "Tagesziel Aufgaben",

      wert: erledigt + " / " + ziel,

      aktiv: true,

      erreicht,

      prozent: Math.min(
        100,
        erledigt / ziel * 100
      ),

      hinweis: erreicht

        ? "Tagesziel erreicht"

        : rest === 1

          ? "Noch 1 Aufgabe"

          : "Noch " + rest + " Aufgaben"

    };

  },


  /* =====================================================
     05 – LERNZEITFORTSCHRITT
     ===================================================== */

  lernzeitBerechnen(lernzeit) {

    if (!lernzeit) return null;

    const sekunden = lernzeit.sekunden;

    const ziel = lernzeit.zielMinuten;

    if (

      typeof sekunden !== "number" ||

      !Number.isFinite(sekunden) ||

      sekunden < 0 ||

      !Number.isInteger(ziel) ||

      ziel < 0 ||

      ziel > 60

    ) {

      return null;

    }

    const zielSekunden = ziel * 60;

    const aktiv = ziel > 0;

    const erreicht =

      aktiv && sekunden >= zielSekunden;

    const rest = Math.max(

      0,

      zielSekunden - sekunden

    );

    return {

      typ: "lernzeit",

      titel: "Tagesziel Lernzeit",

      wert: aktiv

        ? this.zeitText(sekunden) +
          " / " + ziel + " Min."

        : this.zeitText(sekunden) +
          " Min.",

      aktiv,

      erreicht,

      prozent: aktiv

        ? Math.min(
            100,
            sekunden / zielSekunden * 100
          )

        : 0,

      hinweis: !aktiv

        ? "Kein Lernzeitziel festgelegt"

        : erreicht

          ? "Lernzeitziel erreicht"

          : "Noch " +
            this.zeitText(rest, true) +
            " Min."

    };

  },


  /* =====================================================
     06 – TAGESZIELE JE SCHULFACH
     ===================================================== */

  fachBerechnen(
    daten,
    fachId,
    zeitraum,
    heute = this.heute()
  ) {

    if (

      !this.sichtbar(
        daten,
        zeitraum,
        heute
      )

    ) {

      return [];

    }

    if (

      typeof fachId !== "string" ||

      !Object.prototype.hasOwnProperty.call(
        daten.tagesziele.faecher,
        fachId
      )

    ) {

      return [];

    }

    const fach =
      daten.tagesziele.faecher[fachId];

    if (!fach || fach.id !== fachId) {

      return [];

    }

    const ergebnis = [];

    const aufgaben =
      this.aufgabenBerechnen(fach.aufgaben);

    const lernzeit =
      this.lernzeitBerechnen(fach.lernzeit);

    if (aufgaben) {

      ergebnis.push(aufgaben);

    }

    if (lernzeit) {

      ergebnis.push(lernzeit);

    }

    return ergebnis;

  },


  /* =====================================================
     07 – FORTSCHRITTSANZEIGE ERSTELLEN
     ===================================================== */

  zielErstellen(ziel) {

    const eintrag = elementErstellen(

      "div",

      "tagesziel-eintrag" +

      (ziel.erreicht ? " erreicht" : "") +

      (!ziel.aktiv ? " ohne-ziel" : "")

    );

    eintrag.dataset.zieltyp = ziel.typ;

    const kopf = elementErstellen(
      "div",
      "tagesziel-kopf"
    );

    const titel = elementErstellen(
      "span",
      "tagesziel-titel",
      ziel.titel
    );

    const wert = elementErstellen(
      "strong",
      "tagesziel-wert",
      ziel.wert
    );

    kopf.append(titel, wert);

    eintrag.appendChild(kopf);

    if (ziel.aktiv) {

      const balken = elementErstellen(
        "div",
        "tagesziel-balken"
      );

      balken.setAttribute(
        "role",
        "progressbar"
      );

      balken.setAttribute(
        "aria-label",
        ziel.titel
      );

      balken.setAttribute(
        "aria-valuemin",
        "0"
      );

      balken.setAttribute(
        "aria-valuemax",
        "100"
      );

      balken.setAttribute(
        "aria-valuenow",
        String(ziel.prozent)
      );

      balken.setAttribute(
        "aria-valuetext",
        ziel.wert
      );

      const fuellung = elementErstellen(
        "div",
        "tagesziel-fuellung"
      );

      fuellung.style.width =
        ziel.prozent + "%";

      balken.appendChild(fuellung);

      eintrag.appendChild(balken);

    }

    const hinweis = elementErstellen(

      "div",

      "tagesziel-hinweis",

      (ziel.erreicht ? "✓ " : "") +
      ziel.hinweis

    );

    eintrag.appendChild(hinweis);

    return eintrag;

  },


  /* =====================================================
     08 – TAGESZIELE DARSTELLEN
     ===================================================== */

  anzeigen(
    container,
    fachId,
    daten,
    zeitraum,
    heute = this.heute()
  ) {

    if (!container) return false;

    // Vorhandene Anzeige entfernen.
    // Verhindert doppelte Tageszielkarten.

    for (const element of
      [...container.children]) {

      if (
        element.classList.contains(
          "tagesziele"
        )
      ) {

        element.remove();

      }

    }

    const ziele = this.fachBerechnen(

      daten,

      fachId,

      zeitraum,

      heute

    );

    if (!ziele.length) return false;

    const karte = elementErstellen(
      "div",
      "tagesziele"
    );

    karte.dataset.fach = fachId;

    for (const ziel of ziele) {

      karte.appendChild(
        this.zielErstellen(ziel)
      );

    }

    container.appendChild(karte);

    return true;

  }

};


/* =====================================================
   09 – AUTOMATISCHE TESTS
   ===================================================== */

function elternTageszieleTesten() {

  let bestanden = 0;

  let gesamt = 0;

  const modul = ElternTagesziele;

  const heute = "2026-12-06";

  function pruefen(name, test) {

    gesamt++;

    try {

      if (test() !== true) {

        throw new Error(
          "Prüfung fehlgeschlagen."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name +
        " – " + fehler.message

      );

    }

  }

  function datenErstellen() {

    return {

      version: "1.5.2",

      kalender: {

        zeitraum: "tag",

        bezugsdatum: heute,

        start: heute,

        ende: heute

      },

      zeiten: {

        start: heute,

        ende: heute

      },

      tagesziele: {

        version: "1.5.2",

        datum: heute,

        faecher: {

          mathematik: {

            id: "mathematik",

            name: "Mathematik",

            aufgaben: {

              ziel: 30,

              erledigt: 24,

              erreicht: false

            },

            lernzeit: {

              sekunden: 1104,

              zielMinuten: 30

            }

          }

        }

      }

    };

  }

  function fach(daten) {

    return daten.tagesziele
      .faecher.mathematik;

  }

  function berechnen(daten) {

    return modul.fachBerechnen(

      daten,

      "mathematik",

      "heute",

      heute

    );

  }


  /* =====================================================
     09.1 – SICHTBARKEIT
     ===================================================== */

  console.log("===== SICHTBARKEIT =====");

  pruefen("Aktueller Tag sichtbar", () =>

    modul.sichtbar(
      datenErstellen(), "heute", heute
    )

  );

  pruefen("Zeitraum tag unterstützt", () =>

    modul.sichtbar(
      datenErstellen(), "tag", heute
    )

  );

  for (const zeitraum of [

    "woche",
    "monat",
    "jahr",
    "gesamt"

  ]) {

    pruefen(
      zeitraum + " ohne Tagesziele",
      () => !modul.sichtbar(
        datenErstellen(),
        zeitraum,
        heute
      )
    );

  }

  pruefen("Historischer Tag ausgeblendet", () => {

    const d = datenErstellen();

    d.kalender.bezugsdatum = "2026-12-05";

    return !modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Veraltete Tagesziele ausgeblendet", () => {

    const d = datenErstellen();

    d.tagesziele.datum = "2026-12-05";

    return !modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Altes Backend ohne Tagesziele", () => {

    const d = datenErstellen();

    delete d.tagesziele;

    return !modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Fehlende Dashboard-Daten", () =>

    !modul.sichtbar(
      null, "heute", heute
    )

  );

  pruefen("Falsche Tageszielversion", () => {

    const d = datenErstellen();

    d.tagesziele.version = "1.4";

    return !modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Fehlende Schulfächer", () => {

    const d = datenErstellen();

    delete d.tagesziele.faecher;

    return !modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Dashboard ohne Kalender unterstützt", () => {

    const d = datenErstellen();

    delete d.kalender;

    return modul.sichtbar(
      d, "heute", heute
    );

  });

  pruefen("Falscher Zeitraum ohne Kalender", () => {

    const d = datenErstellen();

    delete d.kalender;

    d.zeiten.start = "2026-12-05";

    return !modul.sichtbar(
      d, "heute", heute
    );

  });


  /* =====================================================
     09.2 – AUFGABENFORTSCHRITT
     ===================================================== */

  console.log("===== AUFGABEN =====");

  pruefen("24 von 30 Aufgaben", () => {

    const z = berechnen(datenErstellen())[0];

    return (

      z.wert === "24 / 30" &&

      z.prozent === 80 &&

      !z.erreicht &&

      z.hinweis === "Noch 6 Aufgaben"

    );

  });

  pruefen("Keine Aufgabe erledigt", () => {

    const d = datenErstellen();

    fach(d).aufgaben.erledigt = 0;

    return berechnen(d)[0].prozent === 0;

  });

  pruefen("Noch genau eine Aufgabe", () => {

    const d = datenErstellen();

    fach(d).aufgaben.erledigt = 29;

    return berechnen(d)[0].hinweis ===
      "Noch 1 Aufgabe";

  });

  pruefen("Aufgabenziel erreicht", () => {

    const d = datenErstellen();

    fach(d).aufgaben.erledigt = 30;

    const z = berechnen(d)[0];

    return z.erreicht && z.prozent === 100;

  });

  pruefen("Aufgabenziel überschritten", () => {

    const d = datenErstellen();

    fach(d).aufgaben.erledigt = 35;

    const z = berechnen(d)[0];

    return (

      z.erreicht &&

      z.prozent === 100 &&

      z.wert === "35 / 30"

    );

  });

  pruefen("Aufgabenziel erhöht", () => {

    const d = datenErstellen();

    fach(d).aufgaben.ziel = 40;

    return berechnen(d)[0].prozent === 60;

  });

  pruefen("Aufgabenziel reduziert", () => {

    const d = datenErstellen();

    fach(d).aufgaben.ziel = 20;

    return berechnen(d)[0].erreicht;

  });

  pruefen("Ungültiges Aufgabenziel", () =>

    modul.aufgabenBerechnen({
      ziel: 0,
      erledigt: 5
    }) === null

  );

  pruefen("Negative Aufgabenzahl", () =>

    modul.aufgabenBerechnen({
      ziel: 30,
      erledigt: -1
    }) === null

  );

  pruefen("Dezimale Aufgabenzahl", () =>

    modul.aufgabenBerechnen({
      ziel: 30,
      erledigt: 2.5
    }) === null

  );


  /* =====================================================
     09.3 – LERNZEITFORTSCHRITT
     ===================================================== */

  console.log("===== LERNZEIT =====");

  pruefen("18:24 Minuten korrekt", () => {

    const z = berechnen(datenErstellen())[1];

    return (

      z.wert === "18:24 / 30 Min." &&

      z.hinweis === "Noch 11:36 Min." &&

      Math.abs(
        z.prozent - 61.3333333333
      ) < 0.000001

    );

  });

  pruefen("Lernzeitziel deaktiviert", () => {

    const d = datenErstellen();

    fach(d).lernzeit.zielMinuten = 0;

    const z = berechnen(d)[1];

    return (

      !z.aktiv &&

      !z.erreicht &&

      z.prozent === 0 &&

      z.wert === "18:24 Min."

    );

  });

  pruefen("Noch keine Lernzeit", () => {

    const d = datenErstellen();

    fach(d).lernzeit.sekunden = 0;

    const z = berechnen(d)[1];

    return (

      z.prozent === 0 &&

      z.wert === "0:00 / 30 Min."

    );

  });

  pruefen("Lernzeitziel exakt erreicht", () => {

    const d = datenErstellen();

    fach(d).lernzeit.sekunden = 1800;

    const z = berechnen(d)[1];

    return z.erreicht && z.prozent === 100;

  });

  pruefen("Lernzeitziel überschritten", () => {

    const d = datenErstellen();

    fach(d).lernzeit.sekunden = 2100;

    const z = berechnen(d)[1];

    return (

      z.erreicht &&

      z.prozent === 100 &&

      z.wert === "35:00 / 30 Min."

    );

  });

  pruefen("Knapp vor Ziel nicht erreicht", () => {

    const d = datenErstellen();

    fach(d).lernzeit.sekunden = 1799.999;

    const z = berechnen(d)[1];

    return (

      !z.erreicht &&

      z.prozent < 100 &&

      z.hinweis === "Noch 0:01 Min."

    );

  });

  pruefen("Lernzeitziel erhöht", () => {

    const d = datenErstellen();

    fach(d).lernzeit.zielMinuten = 40;

    return berechnen(d)[1].prozent === 46;

  });

  pruefen("Lernzeitziel reduziert", () => {

    const d = datenErstellen();

    fach(d).lernzeit.zielMinuten = 10;

    return berechnen(d)[1].erreicht;

  });

  pruefen("Negative Lernzeit abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: -1,
      zielMinuten: 30
    }) === null

  );

  pruefen("Unendliche Lernzeit abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: Infinity,
      zielMinuten: 30
    }) === null

  );

  pruefen("NaN-Lernzeit abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: NaN,
      zielMinuten: 30
    }) === null

  );

  pruefen("Negatives Lernzeitziel abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: 60,
      zielMinuten: -1
    }) === null

  );

  pruefen("Lernzeitziel über 60 abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: 60,
      zielMinuten: 61
    }) === null

  );

  pruefen("Dezimales Lernzeitziel abgelehnt", () =>

    modul.lernzeitBerechnen({
      sekunden: 60,
      zielMinuten: 15.5
    }) === null

  );

  pruefen("Zeichenkette nicht als Ziel akzeptiert", () =>

    modul.lernzeitBerechnen({
      sekunden: 60,
      zielMinuten: "30"
    }) === null

  );


  /* =====================================================
     09.4 – ZEITFORMATIERUNG
     ===================================================== */

  console.log("===== ZEITFORMAT =====");

  pruefen("Null Sekunden", () =>

    modul.zeitText(0) === "0:00"

  );

  pruefen("Sekunden zweistellig", () =>

    modul.zeitText(65) === "1:05"

  );

  pruefen("Sekunden abgerundet", () =>

    modul.zeitText(65.999) === "1:05"

  );

  pruefen("Restzeit aufgerundet", () =>

    modul.zeitText(0.001, true) === "0:01"

  );

  pruefen("Mehr als eine Stunde", () =>

    modul.zeitText(3665) === "61:05"

  );


  /* =====================================================
     09.5 – MEHRERE SCHULFÄCHER
     ===================================================== */

  console.log("===== SCHULFÄCHER =====");

  pruefen("Mathematik mit zwei Zielen", () =>

    berechnen(datenErstellen()).length === 2

  );

  pruefen("Unbekanntes Schulfach", () =>

    modul.fachBerechnen(

      datenErstellen(),

      "unbekannt",

      "heute",

      heute

    ).length === 0

  );

  pruefen("Deutsch ohne Aufgabenziel", () => {

    const d = datenErstellen();

    d.tagesziele.faecher.deutsch = {

      id: "deutsch",

      aufgaben: null,

      lernzeit: {

        sekunden: 300,

        zielMinuten: 10

      }

    };

    const z = modul.fachBerechnen(

      d, "deutsch", "heute", heute

    );

    return (

      z.length === 1 &&

      z[0].typ === "lernzeit" &&

      z[0].prozent === 50

    );

  });

  pruefen("Fehlerhafte Fach-ID abgelehnt", () => {

    const d = datenErstellen();

    fach(d).id = "deutsch";

    return berechnen(d).length === 0;

  });

  pruefen("Ungültiges Lernzeitziel unabhängig", () => {

    const d = datenErstellen();

    fach(d).lernzeit.zielMinuten = -1;

    const z = berechnen(d);

    return (

      z.length === 1 &&

      z[0].typ === "aufgaben"

    );

  });

  pruefen("Ungültiges Aufgabenziel unabhängig", () => {

    const d = datenErstellen();

    fach(d).aufgaben.ziel = -1;

    const z = berechnen(d);

    return (

      z.length === 1 &&

      z[0].typ === "lernzeit"

    );

  });

  pruefen("Serverdaten bleiben unverändert", () => {

    const d = datenErstellen();

    const vorher = JSON.stringify(d);

    berechnen(d);

    return JSON.stringify(d) === vorher;

  });


  /* =====================================================
     09.6 – DARSTELLUNG IM DOM
     ===================================================== */

  console.log("===== DOM-DARSTELLUNG =====");

  function containerErstellen() {

    return document.createElement("div");

  }

  function anzeigen(
    container,
    daten = datenErstellen(),
    zeitraum = "heute"
  ) {

    return modul.anzeigen(

      container,

      "mathematik",

      daten,

      zeitraum,

      heute

    );

  }

  pruefen("Tageszielkarte erstellt", () => {

    const c = containerErstellen();

    return (

      anzeigen(c) &&

      c.querySelectorAll(".tagesziele")
        .length === 1

    );

  });

  pruefen("Zwei Tageszieleinträge", () => {

    const c = containerErstellen();

    anzeigen(c);

    return c.querySelectorAll(
      ".tagesziel-eintrag"
    ).length === 2;

  });

  pruefen("Zwei Fortschrittsbalken", () => {

    const c = containerErstellen();

    anzeigen(c);

    return c.querySelectorAll(
      ".tagesziel-balken"
    ).length === 2;

  });

  pruefen("Aufgabenbalken 80 Prozent", () => {

    const c = containerErstellen();

    anzeigen(c);

    return c.querySelector(
      '[data-zieltyp="aufgaben"] ' +
      ".tagesziel-fuellung"
    ).style.width === "80%";

  });

  pruefen("Barrierefreier Fortschrittswert", () => {

    const c = containerErstellen();

    anzeigen(c);

    const b = c.querySelector(
      '[data-zieltyp="aufgaben"] ' +
      '[role="progressbar"]'
    );

    return (

      b.getAttribute("aria-valuenow") === "80" &&

      b.getAttribute("aria-valuetext") ===
        "24 / 30"

    );

  });

  pruefen("Erfolgsanzeige bei Aufgabenziel", () => {

    const c = containerErstellen();

    const d = datenErstellen();

    fach(d).aufgaben.erledigt = 30;

    anzeigen(c, d);

    return !!c.querySelector(
      '[data-zieltyp="aufgaben"].erreicht'
    );

  });

  pruefen("Erfolgsanzeige bei Lernzeitziel", () => {

    const c = containerErstellen();

    const d = datenErstellen();

    fach(d).lernzeit.sekunden = 1800;

    anzeigen(c, d);

    return !!c.querySelector(
      '[data-zieltyp="lernzeit"].erreicht'
    );

  });

  pruefen("Deaktiviertes Ziel ohne Balken", () => {

    const c = containerErstellen();

    const d = datenErstellen();

    fach(d).lernzeit.zielMinuten = 0;

    anzeigen(c, d);

    const e = c.querySelector(
      '[data-zieltyp="lernzeit"]'
    );

    return (

      e.classList.contains("ohne-ziel") &&

      !e.querySelector(".tagesziel-balken")

    );

  });

  pruefen("Keine doppelte Tageszielkarte", () => {

    const c = containerErstellen();

    anzeigen(c);

    anzeigen(c);

    anzeigen(c);

    return c.querySelectorAll(
      ".tagesziele"
    ).length === 1;

  });

  pruefen("Zeitraumwechsel entfernt Tagesziele", () => {

    const c = containerErstellen();

    anzeigen(c);

    anzeigen(c, datenErstellen(), "woche");

    return !c.querySelector(".tagesziele");

  });

  pruefen("Altes Backend entfernt Tagesziele", () => {

    const c = containerErstellen();

    anzeigen(c);

    anzeigen(c, {version: "1.5"});

    return !c.querySelector(".tagesziele");

  });

  pruefen("Bestehender Fachbalken bleibt erhalten", () => {

    const c = containerErstellen();

    const balken = document.createElement("div");

    balken.className = "balken-hintergrund";

    c.appendChild(balken);

    anzeigen(c);

    anzeigen(c);

    anzeigen(c, datenErstellen(), "monat");

    return (

      c.children.length === 1 &&

      c.firstChild === balken

    );

  });

  pruefen("Fehlender Container toleriert", () =>

    modul.anzeigen(

      null,

      "mathematik",

      datenErstellen(),

      "heute",

      heute

    ) === false

  );


  /* =====================================================
     09.7 – TESTERGEBNIS
     ===================================================== */

  console.log("============================");

  console.log(

    bestanden + "/" + gesamt +

    " Tageszieltests bestanden."

  );

  console.log(
    "Keine echten Serveranfragen."
  );

  console.log(
    "Keine Änderungen an Lerndaten."
  );

  console.log(
    "Keine Änderungen am sichtbaren Dashboard."
  );

  return {

    bestanden,

    gesamt

  };

}

