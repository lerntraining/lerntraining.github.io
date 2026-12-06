/* =====================================================
   ELTERN – FACHBEZOGENES LERNZEITZIEL
   VERSION 1.5.2
   ===================================================== */

const ElternLernzeitziel = {

  version: "1.5.2",

  minimum: 0,

  maximum: 60,

  schnellwahl: [0, 10, 20, 30, 40, 50, 60],


  /* ---------------------------------------------------
     01 – EINSTELLUNGSSCHLÜSSEL
     --------------------------------------------------- */

  schluessel(fach) {

    if (
      typeof fach !== "string" ||
      !/^[a-z][a-z0-9]*$/.test(fach)
    ) {

      throw new Error(
        "Ungültige Fach-ID."
      );

    }

    return "Lernzeitziel_" +

      fach.charAt(0).toUpperCase() +

      fach.slice(1);

  },


  /* ---------------------------------------------------
     02 – WERTPRÜFUNG
     --------------------------------------------------- */

  wertGueltig(wert) {

    return (

      typeof wert === "number" &&

      Number.isInteger(wert) &&

      wert >= this.minimum &&

      wert <= this.maximum

    );

  },


  /* ---------------------------------------------------
     03 – SERVERUNTERSTÜTZUNG
     --------------------------------------------------- */

  unterstuetzt(fach, config, regeln) {

    try {

      const key = this.schluessel(fach);

      const regel = regeln?.[key];

      return (

        Array.isArray(regel) &&

        regel.length === 2 &&

        regel[0] === this.minimum &&

        regel[1] === this.maximum &&

        this.wertGueltig(config?.[key])

      );

    } catch (fehler) {

      return false;

    }

  },


  /* ---------------------------------------------------
     04 – WERT BEGRENZEN
     --------------------------------------------------- */

  begrenzen(wert) {

    if (

      typeof wert !== "number" ||

      !Number.isInteger(wert)

    ) {

      throw new Error(
        "Ungültiges Lernzeitziel."
      );

    }

    return Math.max(

      this.minimum,

      Math.min(this.maximum, wert)

    );

  },


  /* ---------------------------------------------------
     05 – ANZEIGETEXT
     --------------------------------------------------- */

  wertText(wert) {

    if (!this.wertGueltig(wert)) {

      throw new Error(
        "Ungültiges Lernzeitziel."
      );

    }

    return wert + " Min.";

  },


  beschreibung(wert) {

    if (!this.wertGueltig(wert)) {

      throw new Error(
        "Ungültiges Lernzeitziel."
      );

    }

    if (wert === 0) {

      return (

        "Kein tägliches Lernzeitziel festgelegt. " +

        "Die aktive Lernzeit wird weiterhin erfasst."

      );

    }

    return (

      "Täglich " + wert +

      " Minuten aktive Lernzeit. " +

      "Tagestraining und freies Üben " +

      "werden zusammengerechnet."

    );

  },


  /* ---------------------------------------------------
     06 – HTML-ELEMENT ERSTELLEN
     --------------------------------------------------- */

  element(doc, typ, klasse, text) {

    const element = doc.createElement(typ);

    if (klasse) {

      element.className = klasse;

    }

    if (text !== undefined) {

      element.textContent = text;

    }

    return element;

  },


  /* ---------------------------------------------------
     07 – REGLER ERSTELLEN
     --------------------------------------------------- */

  erstellen(

    container,

    fach,

    startwert,

    beiAenderung = () => {}

  ) {

    if (!container?.ownerDocument) {

      throw new Error(
        "Einstellungscontainer fehlt."
      );

    }

    if (!this.wertGueltig(startwert)) {

      throw new Error(
        "Ungültiger Startwert."
      );

    }

    if (typeof beiAenderung !== "function") {

      throw new Error(
        "Ungültige Änderungsfunktion."
      );

    }

    const modul = this;

    const doc = container.ownerDocument;

    const key = this.schluessel(fach);

    let wert = startwert;

    let gesperrt = false;


    /* 07.1 – Grundstruktur */

    const wurzel = this.element(

      doc,

      "div",

      "lernzeitziel-einstellung"

    );

    wurzel.dataset.fach = fach;


    /* 07.2 – Kopfzeile */

    const kopf = this.element(

      doc,

      "div",

      "lernzeitziel-kopf"

    );

    const label = this.element(

      doc,

      "label",

      "einstellung-name",

      "Aktive Lernzeit pro Tag"

    );

    const wertAnzeige = this.element(

      doc,

      "span",

      "lernzeitziel-wert"

    );

    kopf.append(label, wertAnzeige);


    /* 07.3 – Reglerzeile */

    const reglerzeile = this.element(

      doc,

      "div",

      "lernzeitziel-reglerzeile"

    );

    const minus = this.element(

      doc,

      "button",

      "lernzeitziel-schritt",

      "−"

    );

    minus.type = "button";

    minus.setAttribute(

      "aria-label",

      "Eine Minute weniger"

    );

    const plus = this.element(

      doc,

      "button",

      "lernzeitziel-schritt",

      "+"

    );

    plus.type = "button";

    plus.setAttribute(

      "aria-label",

      "Eine Minute mehr"

    );

    const reglerbereich = this.element(

      doc,

      "div",

      "lernzeitziel-reglerbereich"

    );

    const regler = this.element(

      doc,

      "input",

      "lernzeitziel-regler"

    );

    regler.type = "range";

    regler.id = "config_" + key;

    regler.min = String(this.minimum);

    regler.max = String(this.maximum);

    regler.step = "1";

    regler.dataset.config = key;

    label.htmlFor = regler.id;


    /* 07.4 – Reglergrenzen */

    const grenzen = this.element(

      doc,

      "div",

      "einstellung-grenzen"

    );

    grenzen.append(

      this.element(doc, "span", "", "0 Min."),

      this.element(doc, "span", "", "60 Min.")

    );

    reglerbereich.append(regler, grenzen);

    reglerzeile.append(

      minus,

      reglerbereich,

      plus

    );


    /* 07.5 – Schnellwahl */

    const schnellwahl = this.element(

      doc,

      "div",

      "lernzeitziel-schnellwahl"

    );

    const schnellwahlButtons = new Map();

    for (const minuten of this.schnellwahl) {

      const button = this.element(

        doc,

        "button",

        "lernzeitziel-schnellwahl-button",

        String(minuten)

      );

      button.type = "button";

      button.dataset.minuten = String(minuten);

      button.setAttribute(

        "aria-label",

        minuten + " Minuten"

      );

      button.addEventListener("click", () => {

        setzen(minuten);

      });

      schnellwahlButtons.set(minuten, button);

      schnellwahl.appendChild(button);

    }


    /* 07.6 – Beschreibung */

    const beschreibung = this.element(

      doc,

      "p",

      "lernzeitziel-beschreibung"

    );

    const hinweis = this.element(

      doc,

      "p",

      "lernzeitziel-hinweis",

      "Das Training kann auch nach Erreichen " +

      "des Lernzeitziels fortgesetzt werden."

    );


    /* 07.7 – Anzeige aktualisieren */

    function aktualisieren() {

      regler.value = String(wert);

      regler.setAttribute(

        "aria-valuetext",

        modul.wertText(wert)

      );

      wertAnzeige.textContent =

        modul.wertText(wert);

      wertAnzeige.classList.toggle(

        "deaktiviert",

        wert === 0

      );

      beschreibung.textContent =

        modul.beschreibung(wert);

      regler.disabled = gesperrt;

      minus.disabled =

        gesperrt || wert <= modul.minimum;

      plus.disabled =

        gesperrt || wert >= modul.maximum;

      for (

        const [minuten, button]

        of schnellwahlButtons

      ) {

        const aktiv = minuten === wert;

        button.classList.toggle(

          "aktiv",

          aktiv

        );

        button.setAttribute(

          "aria-pressed",

          String(aktiv)

        );

        button.disabled = gesperrt;

      }

    }


    /* 07.8 – Wert ändern */

    function setzen(neuerWert, melden = true) {

      if (gesperrt && melden) {

        return false;

      }

      neuerWert = modul.begrenzen(neuerWert);

      if (neuerWert === wert) {

        aktualisieren();

        return false;

      }

      wert = neuerWert;

      aktualisieren();

      if (melden) {

        beiAenderung(wert, key);

      }

      return true;

    }


    /* 07.9 – Ereignisse */

    minus.addEventListener("click", () => {

      setzen(wert - 1);

    });

    plus.addEventListener("click", () => {

      setzen(wert + 1);

    });

    regler.addEventListener("input", () => {

      setzen(Number(regler.value));

    });


    /* 07.10 – Zusammenbauen */

    wurzel.append(

      kopf,

      reglerzeile,

      schnellwahl,

      beschreibung,

      hinweis

    );

    container.replaceChildren(wurzel);

    aktualisieren();


    /* 07.11 – Öffentliche Schnittstelle */

    return {

      fach,

      key,

      element: wurzel,

      wertLesen() {

        return wert;

      },

      wertSetzen(neuerWert, melden = true) {

        return setzen(neuerWert, melden);

      },

      sperren(status) {

        gesperrt = Boolean(status);

        aktualisieren();

      },

      gesperrtLesen() {

        return gesperrt;

      },

      geaendert() {

        return wert !== startwert;

      }

    };

  },


  /* ---------------------------------------------------
     08 – KARTE ANZEIGEN
     --------------------------------------------------- */

  anzeigen(

    karte,

    container,

    fach,

    config,

    regeln,

    beiAenderung = () => {}

  ) {

    if (!karte || !container) {

      throw new Error(
        "Lernzeitziel-Karte fehlt."
      );

    }

    karte.hidden = true;

    container.replaceChildren();

    if (!this.unterstuetzt(

      fach,

      config,

      regeln

    )) {

      return null;

    }

    const key = this.schluessel(fach);

    const regler = this.erstellen(

      container,

      fach,

      config[key],

      beiAenderung

    );

    karte.hidden = false;

    return regler;

  }

};


/* =====================================================
   AUTOMATISCHE TESTS
   VERSION 1.5.2
   ===================================================== */

function elternLernzeitzielTesten() {

  const modul = ElternLernzeitziel;

  let bestanden = 0;

  let gesamt = 0;

  function test(name, funktion) {

    gesamt++;

    try {

      if (!funktion()) {

        throw new Error(
          "Erwartung nicht erfüllt."
        );

      }

      bestanden++;

      console.log("OK: " + name);

    } catch (fehler) {

      console.error(

        "FEHLER: " + name,

        fehler.message

      );

    }

  }

  function wirft(funktion) {

    try {

      funktion();

      return false;

    } catch (fehler) {

      return true;

    }

  }


  /* ---------------------------------------------------
     T01 – GRUNDFUNKTIONEN
     --------------------------------------------------- */

  console.log("===== GRUNDFUNKTIONEN =====");

  test("Version 1.5.2", () =>

    modul.version === "1.5.2"

  );

  test("Mathematik-Schlüssel", () =>

    modul.schluessel("mathematik") ===

    "Lernzeitziel_Mathematik"

  );

  test("Deutsch-Schlüssel", () =>

    modul.schluessel("deutsch") ===

    "Lernzeitziel_Deutsch"

  );

  test("HSU-Schlüssel", () =>

    modul.schluessel("hsu") ===

    "Lernzeitziel_Hsu"

  );

  test("Leere Fach-ID abgelehnt", () =>

    wirft(() => modul.schluessel(""))

  );

  test("Ungültige Fach-ID abgelehnt", () =>

    wirft(() => modul.schluessel("Mathe!"))

  );

  for (const wert of [0, 1, 30, 59, 60]) {

    test("Gültiger Wert: " + wert, () =>

      modul.wertGueltig(wert)

    );

  }

  for (const wert of [

    -1, 61, 2.5, "30", null,

    undefined, NaN, Infinity, true

  ]) {

    test("Ungültiger Wert: " + String(wert), () =>

      !modul.wertGueltig(wert)

    );

  }

  test("Untergrenze begrenzen", () =>

    modul.begrenzen(-1) === 0

  );

  test("Obergrenze begrenzen", () =>

    modul.begrenzen(61) === 60

  );

  test("Dezimalwert abgelehnt", () =>

    wirft(() => modul.begrenzen(2.5))

  );

  test("Textwert abgelehnt", () =>

    wirft(() => modul.begrenzen("30"))

  );

  test("Anzeige 0 Min. statt Aus", () =>

    modul.wertText(0) === "0 Min."

  );

  test("Anzeige 30 Min.", () =>

    modul.wertText(30) === "30 Min."

  );

  test("Beschreibung bei 0 Minuten", () =>

    modul.beschreibung(0).includes(

      "weiterhin erfasst"

    )

  );

  test("Beschreibung bei aktivem Ziel", () =>

    modul.beschreibung(30).includes(

      "Tagestraining und freies Üben"

    )

  );


  /* ---------------------------------------------------
     T02 – SERVERKOMPATIBILITÄT
     --------------------------------------------------- */

  console.log("===== SERVERKOMPATIBILITÄT =====");

  const key = "Lernzeitziel_Mathematik";

  const config = {[key]: 0};

  const regeln = {[key]: [0, 60]};

  test("Neues Backend unterstützt", () =>

    modul.unterstuetzt(

      "mathematik", config, regeln

    )

  );

  test("Altes Backend ohne Regel abgelehnt", () =>

    !modul.unterstuetzt(

      "mathematik", config, {}

    )

  );

  test("Fehlender Einstellungswert", () =>

    !modul.unterstuetzt(

      "mathematik", {}, regeln

    )

  );

  test("Abweichende Obergrenze", () =>

    !modul.unterstuetzt(

      "mathematik",

      config,

      {[key]: [0, 120]}

    )

  );

  test("Abweichende Untergrenze", () =>

    !modul.unterstuetzt(

      "mathematik",

      config,

      {[key]: [1, 60]}

    )

  );

  test("Ungültiger Serverwert", () =>

    !modul.unterstuetzt(

      "mathematik",

      {[key]: 61},

      regeln

    )

  );

  test("Serverwert als Text abgelehnt", () =>

    !modul.unterstuetzt(

      "mathematik",

      {[key]: "30"},

      regeln

    )

  );

  test("Fehlende Serverdaten", () =>

    !modul.unterstuetzt(

      "mathematik", null, null

    )

  );

  test("Unbekanntes Fach nicht unterstützt", () =>

    !modul.unterstuetzt(

      "deutsch", config, regeln

    )

  );

  test("Weiteres Fach unterstützt", () =>

    modul.unterstuetzt(

      "deutsch",

      {Lernzeitziel_Deutsch: 20},

      {Lernzeitziel_Deutsch: [0, 60]}

    )

  );


  /* ---------------------------------------------------
     T03 – ISOLIERTE TESTUMGEBUNG
     --------------------------------------------------- */

  console.log("===== REGLER UND BEDIENUNG =====");

  const doc =

    document.implementation.createHTMLDocument(

      "Lernzeitziel-Test"

    );

  const karte = doc.createElement("article");

  const container = doc.createElement("div");

  karte.appendChild(container);

  doc.body.appendChild(karte);

  const meldungen = [];

  const regler = modul.anzeigen(

    karte,

    container,

    "mathematik",

    config,

    regeln,

    (wert, key) => {

      meldungen.push({wert, key});

    }

  );

  const element = selektor =>

    container.querySelector(selektor);

  const input = element("input");

  const minus = element(

    ".lernzeitziel-schritt:first-child"

  );

  const plus = element(

    ".lernzeitziel-schritt:last-child"

  );

  const schnell = wert => element(

    '[data-minuten="' + wert + '"]'

  );

  const anzeige = () => element(

    ".lernzeitziel-wert"

  ).textContent;


  test("Karte sichtbar", () =>

    !karte.hidden

  );

  test("Startwert 0", () =>

    regler.wertLesen() === 0

  );

  test("Startanzeige 0 Min.", () =>

    anzeige() === "0 Min."

  );

  test("Startwert unverändert", () =>

    !regler.geaendert()

  );

  test("Keine Meldung beim Erstellen", () =>

    meldungen.length === 0

  );

  test("Reglertyp range", () =>

    input.type === "range"

  );

  test("Reglerminimum 0", () =>

    input.min === "0"

  );

  test("Reglermaximum 60", () =>

    input.max === "60"

  );

  test("Reglerschritt 1", () =>

    input.step === "1"

  );

  test("Korrekte Config-ID", () =>

    input.id === "config_" + key

  );

  test("Korrektes Config-Dataset", () =>

    input.dataset.config === key

  );

  test("Sieben Schnellwahlbuttons", () =>

    container.querySelectorAll(

      ".lernzeitziel-schnellwahl-button"

    ).length === 7

  );

  test("Schnellwahl in richtiger Reihenfolge", () =>

    Array.from(

      container.querySelectorAll(

        ".lernzeitziel-schnellwahl-button"

      )

    ).map(b => b.textContent).join(",") ===

    "0,10,20,30,40,50,60"

  );

  test("Schnellwahl 0 aktiv", () =>

    schnell(0).classList.contains("aktiv")

  );

  test("Minus bei 0 gesperrt", () =>

    minus.disabled

  );

  test("Plus bei 0 verfügbar", () =>

    !plus.disabled

  );

  test("Plus erhöht um eine Minute", () => {

    plus.click();

    return regler.wertLesen() === 1;

  });

  test("Anzeige nach Plus aktualisiert", () =>

    anzeige() === "1 Min."

  );

  test("Änderung erkannt", () =>

    regler.geaendert()

  );

  test("Änderungsmeldung korrekt", () =>

    meldungen.length === 1 &&

    meldungen[0].wert === 1 &&

    meldungen[0].key === key

  );

  test("Minus reduziert um eine Minute", () => {

    minus.click();

    return regler.wertLesen() === 0;

  });

  test("Rückkehr zum Ausgangswert erkannt", () =>

    !regler.geaendert()

  );


  /* ---------------------------------------------------
     T04 – SCHNELLWAHL
     --------------------------------------------------- */

  console.log("===== SCHNELLWAHL =====");

  for (const wert of modul.schnellwahl) {

    test("Schnellwahl " + wert, () => {

      schnell(wert).click();

      return (

        regler.wertLesen() === wert &&

        anzeige() === wert + " Min." &&

        Number(input.value) === wert &&

        schnell(wert).classList.contains("aktiv") &&

        schnell(wert).getAttribute(

          "aria-pressed"

        ) === "true"

      );

    });

  }

  test("Nur ein Schnellwahlbutton aktiv", () =>

    container.querySelectorAll(

      ".lernzeitziel-schnellwahl-button.aktiv"

    ).length === 1

  );

  test("Plus bei 60 gesperrt", () =>

    plus.disabled

  );

  test("Minus bei 60 verfügbar", () =>

    !minus.disabled

  );

  test("Minus bei 60 ergibt 59", () => {

    minus.click();

    return regler.wertLesen() === 59;

  });

  test("Bei 59 keine Schnellwahl aktiv", () =>

    container.querySelectorAll(

      ".lernzeitziel-schnellwahl-button.aktiv"

    ).length === 0

  );

  test("Obergrenze wird eingehalten", () => {

    regler.wertSetzen(100);

    return regler.wertLesen() === 60;

  });

  test("Untergrenze wird eingehalten", () => {

    regler.wertSetzen(-10);

    return regler.wertLesen() === 0;

  });


  /* ---------------------------------------------------
     T05 – SCHIEBEREGLER
     --------------------------------------------------- */

  console.log("===== SCHIEBEREGLER =====");

  test("Schieberegler minutengenau", () => {

    input.value = "37";

    input.dispatchEvent(

      new Event("input")

    );

    return regler.wertLesen() === 37;

  });

  test("Anzeige nach Verschieben", () =>

    anzeige() === "37 Min."

  );

  test("Barrierefreier Wert aktualisiert", () =>

    input.getAttribute("aria-valuetext") ===

    "37 Min."

  );

  test("Keine Meldung bei gleichem Wert", () => {

    const vorher = meldungen.length;

    regler.wertSetzen(37);

    return meldungen.length === vorher;

  });

  test("Programmatische Änderung ohne Meldung", () => {

    const vorher = meldungen.length;

    regler.wertSetzen(25, false);

    return (

      regler.wertLesen() === 25 &&

      meldungen.length === vorher

    );

  });


  /* ---------------------------------------------------
     T06 – SPERRUNG
     --------------------------------------------------- */

  console.log("===== SPERRUNG =====");

  regler.sperren(true);

  test("Sperrstatus aktiv", () =>

    regler.gesperrtLesen()

  );

  test("Schieberegler gesperrt", () =>

    input.disabled

  );

  test("Minus gesperrt", () =>

    minus.disabled

  );

  test("Plus gesperrt", () =>

    plus.disabled

  );

  test("Alle Schnellwahlbuttons gesperrt", () =>

    modul.schnellwahl.every(

      wert => schnell(wert).disabled

    )

  );

  test("Klick während Sperrung wirkungslos", () => {

    schnell(60).click();

    return regler.wertLesen() === 25;

  });

  test("Wertänderung während Sperrung abgelehnt", () =>

    regler.wertSetzen(40) === false &&

    regler.wertLesen() === 25

  );

  test("Interne Aktualisierung weiterhin möglich", () => {

    regler.wertSetzen(30, false);

    return regler.wertLesen() === 30;

  });

  regler.sperren(false);

  test("Sperrstatus aufgehoben", () =>

    !regler.gesperrtLesen()

  );

  test("Regler wieder verfügbar", () =>

    !input.disabled

  );

  test("Plus und Minus wieder verfügbar", () =>

    !plus.disabled && !minus.disabled

  );

  test("Schnellwahl wieder verfügbar", () =>

    modul.schnellwahl.every(

      wert => !schnell(wert).disabled

    )

  );


  /* ---------------------------------------------------
     T07 – KARTENVERWALTUNG
     --------------------------------------------------- */

  console.log("===== KARTENVERWALTUNG =====");

  test("Altes Backend blendet Karte aus", () =>

    modul.anzeigen(

      karte, container,

      "mathematik", config, {}

    ) === null && karte.hidden

  );

  test("Altes Backend entfernt Config-Input", () =>

    container.querySelectorAll(

      "[data-config]"

    ).length === 0

  );

  test("Neues Backend zeigt Karte wieder an", () =>

    !!modul.anzeigen(

      karte, container,

      "mathematik",

      {[key]: 45},

      regeln

    ) && !karte.hidden

  );

  test("Gespeicherter Wert korrekt geladen", () =>

    element("input").value === "45"

  );

  test("Keine doppelten Regler", () =>

    container.querySelectorAll(

      "input[type=range]"

    ).length === 1

  );

  test("Keine doppelten Schnellwahlbuttons", () =>

    container.querySelectorAll(

      ".lernzeitziel-schnellwahl-button"

    ).length === 7

  );

  test("Server-Konfiguration unverändert", () =>

    config[key] === 0

  );

  test("Testumgebung nicht im echten Dashboard", () =>

    container.ownerDocument !== document

  );

  test("Echte Lernzeitziel-Karte unverändert", () =>

    document.getElementById(

      "lernzeitzielKarte"

    )?.hidden === true

  );


  /* ---------------------------------------------------
     T08 – GESAMTERGEBNIS
     --------------------------------------------------- */

  console.log("============================");

  console.log(

    bestanden + "/" + gesamt +

    " Lernzeitziel-Logiktests bestanden."

  );

  console.log(

    "Keine Serveranfragen durchgeführt."

  );

  console.log(

    "Keine Einstellungen gespeichert."

  );

  console.log(

    "Keine Tabellendaten verändert."

  );

  return {bestanden, gesamt};

}


/* =====================================================
   ENDE – ELTERN LERNZEITZIEL
   ===================================================== */
