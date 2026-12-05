
/* =========================================================
   LERNTRAINER – ZEITERFASSUNG
   VERSION 1.5.1

   INHALTSVERZEICHNIS

   01 – Variablen und Programmzustände
   02 – Initialisierung
   03 – Einstellungen
   04 – Hilfsfunktionen
   05 – Zeiterfassung
   06 – Zeitaufteilung und Tageswechsel
   07 – Vorläufige Zeitblöcke
   08 – Speicherwarteschlange
   09 – Zeit bestätigen und verwerfen
   10 – Inaktivität
   11 – Benutzerinteraktionen
   12 – Bereichswechsel
   13 – Pause und Fortsetzen
   14 – Serverkoordination
   15 – Serverparameter
   16 – Regelmäßige Speicherung
   17 – Speicherung beim Verlassen
   18 – Browserereignisse
   19 – Diagnose

   ========================================================= */

"use strict";

const Zeitmessung = {

  /* =======================================================
     01 – VARIABLEN UND PROGRAMMZUSTÄNDE
     ======================================================= */

  version: "1.5.1",

  aktiv: false,

  api: "",
  schluessel: "",

  sitzungsId: "",
  intervallId: "",

  bereich: "menue",
  fach: "",
  kategorie: "",
  modus: "",

  // Zeitvorgaben

  inaktivNach: 300000,
  speicherIntervall: 30000,
  wiederholungsIntervall: 5000,

  letzterZeitpunkt: 0,
  letzteInteraktion: 0,

  // Programmzustände

  sichtbar: true,
  angehalten: false,
  inaktiv: false,
  speichert: false,

  // Timer

  timer: null,
  speicherTimer: null,
  wiederholungsTimer: null,

  // Zeitblöcke

  
zeitbloecke: new Map(),

bestaetigteZeitbloecke: new Map(),

warteschlange: new Map(),

maxBlockMillisekunden: 900000,

// Diagnose der Zeitverdichtung

bloeckeZusammengefasst: 0,

bloeckeOhneZeitVermieden: 0,


  // Bereits zur Übertragung vorgemerkte IDs.
  // Auch bei unklarer Serverantwort beibehalten.

  versendeteBloecke: new Set(),

  // Serverkoordination

  antwortSpeicherungAktiv: false,

  speicherungVerschoben: false,

  // Diagnose

  letzteSpeicherung: null,
  letzterFehler: "",

  anfragenGesamt: 0,
  anfragenErfolgreich: 0,
  anfragenFehlgeschlagen: 0,
  anfragenVerschoben: 0,

  bloeckeUebertragen: 0,
  bloeckeLokalVerworfen: 0,

  letzteAnfrageDauer: 0,

  beiInaktivitaet: null,

  // Datumsformatierer einmalig erstellen.

  datumFormatierer: new Intl.DateTimeFormat(
    "de-DE",
    {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }
  ),


  /* =======================================================
     02 – INITIALISIERUNG
     ======================================================= */

  starten(api, schluessel, optionen = {}) {

    if (this.aktiv) return;
    if (!api || !schluessel) return;

    this.api = api;
    this.schluessel = schluessel;

    this.sitzungsId = this.idErstellen();
    this.intervallId = this.idErstellen();

    this.inaktivitaetsgrenzeSetzen(
      optionen.inaktivitaetsgrenze ?? 5
    );

    this.beiInaktivitaet =
      typeof optionen.beiInaktivitaet === "function"
        ? optionen.beiInaktivitaet
        : null;

    const jetzt = Date.now();

    this.letzterZeitpunkt = jetzt;
    this.letzteInteraktion = jetzt;

    this.sichtbar = !document.hidden;
    this.aktiv = true;

    this.ereignisseEinrichten();

    this.timer = setInterval(
      () => this.erfassen(),
      1000
    );

    this.speicherTimer = setInterval(
      () => this.speichern(),
      this.speicherIntervall
    );

    console.log(
      "Zeiterfassung " +
      this.version +
      " gestartet."
    );

  },


  /* =======================================================
     03 – EINSTELLUNGEN
     ======================================================= */

  inaktivitaetsgrenzeSetzen(minuten) {

    const wert = Number(minuten);

    const grenze = Number.isFinite(wert)

      ? Math.max(1, Math.min(15, wert))

      : 5;

    this.inaktivNach =
      grenze * 60000;

  },


  /* =======================================================
     04 – HILFSFUNKTIONEN
     ======================================================= */


  // -------------------------------------------------------
  // 04.1 – Eindeutige IDs
  // -------------------------------------------------------

  idErstellen() {

    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {

      return crypto.randomUUID();

    }

    return Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2) +
      "-" +
      Math.random().toString(36).slice(2);

  },


  // -------------------------------------------------------
  // 04.2 – Deutsches Datum
  // -------------------------------------------------------

  datumText(zeitpunkt) {

    const teile =
      this.datumFormatierer.formatToParts(
        new Date(zeitpunkt)
      );

    const wert = typ =>
      teile.find(
        teil => teil.type === typ
      )?.value;

    return wert("year") +
      "-" +
      wert("month") +
      "-" +
      wert("day");

  },


  // -------------------------------------------------------
  // 04.3 – Trainingsmodul verfügbar
  // -------------------------------------------------------

  trainingsmodulVerfuegbar() {

    return typeof Training !== "undefined";

  },


  /* =======================================================
     05 – ZEITERFASSUNG
     ======================================================= */

  erfassen() {

    if (!this.aktiv) return;

    const jetzt = Date.now();

    const vorher = this.letzterZeitpunkt;

    this.letzterZeitpunkt = jetzt;

    if (
      !this.sichtbar ||
      this.angehalten ||
      this.inaktiv
    ) return;

    const differenz = jetzt - vorher;

    const inaktivAb =
      this.letzteInteraktion +
      this.inaktivNach;

    if (
      differenz > 0 &&
      differenz <= 5000
    ) {

      const ende = Math.min(
        jetzt,
        inaktivAb
      );

      if (ende > vorher) {

        this.zeitAufteilen(
          vorher,
          ende
        );

      }

    }

    if (jetzt >= inaktivAb) {

      this.inaktivitaetAusloesen();

    }

  },


  /* =======================================================
     06 – ZEITAUFTEILUNG UND TAGESWECHSEL
     ======================================================= */

  zeitAufteilen(start, ende) {

    const startDatum =
      this.datumText(start);

    const endeDatum =
      this.datumText(ende);

    if (startDatum === endeDatum) {

      this.zeitHinzufuegen(
        startDatum,
        ende - start
      );

      return;

    }


    // Exakten Tageswechsel ermitteln.

    let links = start;
    let rechts = ende;

    while (rechts - links > 1) {

      const mitte = Math.floor(
        (links + rechts) / 2
      );

      if (
        this.datumText(mitte) === startDatum
      ) {

        links = mitte;

      } else {

        rechts = mitte;

      }

    }

    this.zeitHinzufuegen(
      startDatum,
      rechts - start
    );

    this.zeitHinzufuegen(
      endeDatum,
      ende - rechts
    );

  },


  /* =======================================================
     07 – VORLÄUFIGE ZEITBLÖCKE
     ======================================================= */

  zeitHinzufuegen(datum, millisekunden) {

    if (millisekunden <= 0) return;

    const key = JSON.stringify([

      this.intervallId,
      datum,
      this.bereich,
      this.fach,
      this.kategorie,
      this.modus

    ]);

    let block = this.zeitbloecke.get(key);

    if (!block) {

      block = {

        datum: datum,

        sitzungsId: this.sitzungsId,

        intervallId: this.intervallId,

        zeitblockId: this.idErstellen(),

        fach: this.fach,

        kategorie: this.kategorie,

        modus: this.modus,

        bereich: this.bereich,

        millisekunden: 0,

        status: "vorlaeufig",

        revision: 0

      };

      this.zeitbloecke.set(
        key,
        block
      );

    }

    block.millisekunden += millisekunden;

    this.blockVormerken(block);

  },


  /* =======================================================
     08 – SPEICHERWARTESCHLANGE
     ======================================================= */


  // -------------------------------------------------------
  // 08.1 – Zeitblock vormerken
  // -------------------------------------------------------

  blockVormerken(block) {

    block.revision++;

    const sekunden =
  block.millisekunden / 1000;

    this.warteschlange.set(

      block.zeitblockId,

      {

        datum: block.datum,

        sitzungsId: block.sitzungsId,

        intervallId: block.intervallId,

        zeitblockId: block.zeitblockId,

        fach: block.fach,

        kategorie: block.kategorie,

        modus: block.modus,

        bereich: block.bereich,

        sekunden: sekunden,

        status: block.status,

        revision: block.revision

      }

    );

  },


  // -------------------------------------------------------
  // 08.2 – Speicherpaket erstellen
  // -------------------------------------------------------

  speicherpaketErstellen() {

    return [...this.warteschlange.values()]

      .slice(0, 100);

  },


  // -------------------------------------------------------
  // 08.3 – Übertragung vormerken
  // -------------------------------------------------------

  uebertragungVormerken(bloecke) {

    for (const block of bloecke) {

      this.versendeteBloecke.add(
        block.zeitblockId
      );

    }

  },


  // -------------------------------------------------------
  // 08.4 – Bestätigte Übertragung abschließen
  // -------------------------------------------------------


  uebertragungBestaetigen(bloecke) {

    /* =====================================
       LERNZEITQUITTIERUNG WEITERGEBEN
       ===================================== */

    if (
      typeof this.beiSpeicherquittierung ===
      "function"
    ) {

      try {

        this.beiSpeicherquittierung(bloecke);

      } catch (fehler) {

        console.warn(

          "Lernzeitquittierung fehlgeschlagen:",

          fehler

        );

      }

    }


    /* =====================================
       BESTEHENDE SPEICHERLOGIK
       ===================================== */

    for (const block of bloecke) {

      const aktuell =
        this.warteschlange.get(
          block.zeitblockId
        );

      // Nur die tatsächlich bestätigte Revision
      // darf aus der Warteschlange entfernt werden.

      if (
        aktuell &&
        aktuell.revision === block.revision
      ) {

        this.warteschlange.delete(
          block.zeitblockId
        );

        // Endgültige Zeitblöcke benötigen
        // keine weitere Überwachung.

        if (
          block.status === "bestaetigt" ||
          block.status === "verworfen"
        ) {

          this.versendeteBloecke.delete(
            block.zeitblockId
          );

        }

      }

    }

  },


  /* =======================================================
     VERSION 1.5.2
     AUTOMATISCHE TESTS – SPEICHERQUITTIERUNG
     ======================================================= */

  speicherquittierungTesten() {

    const tests = [];

    function pruefen(name, funktion) {

      let ok = false;

      let fehler = "";

      try {

        ok = Boolean(funktion());

      } catch (e) {

        fehler = e.message;

      }

      tests.push({

        name,

        ok,

        fehler

      });

      console.log(

        (ok ? "OK: " : "FEHLER: ") +

        name +

        (fehler ? " – " + fehler : "")

      );

    }


    /* =====================================
       01 – ISOLIERTE TESTUMGEBUNG
       ===================================== */

    const basis = {

      datum: "2026-12-05",

      zeitblockId: "QUITTIERUNG-A",

      sitzungsId: "TESTSITZUNG",

      fach: "mathematik",

      kategorie: "Addition",

      modus: "frei",

      bereich: "training",

      status: "vorlaeufig",

      revision: 5,

      sekunden: 30.125

    };

    function umgebung(block = basis) {

      return {

        uebertragungBestaetigen:

          Zeitmessung.uebertragungBestaetigen,

        warteschlange: new Map([

          [block.zeitblockId, { ...block }]

        ]),

        versendeteBloecke: new Set([

          block.zeitblockId

        ]),

        beiSpeicherquittierung: null

      };

    }


    /* =====================================
       02 – BISHERIGES VERHALTEN
       ===================================== */

    console.log("===== BESTEHENDE SPEICHERLOGIK =====");

    pruefen(

      "Speicherung ohne Lernzeitmodul möglich",

      () => {

        const test = umgebung();

        test.uebertragungBestaetigen([basis]);

        return test.warteschlange.size === 0;

      }

    );

    pruefen(

      "Vorläufige Buchung bleibt überwacht",

      () => {

        const test = umgebung();

        test.uebertragungBestaetigen([basis]);

        return test.versendeteBloecke.has(

          basis.zeitblockId

        );

      }

    );

    pruefen(

      "Bestätigte Buchung vollständig entfernt",

      () => {

        const block = {

          ...basis,

          status: "bestaetigt"

        };

        const test = umgebung(block);

        test.uebertragungBestaetigen([block]);

        return (

          test.warteschlange.size === 0 &&

          test.versendeteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Verworfene Buchung vollständig entfernt",

      () => {

        const block = {

          ...basis,

          status: "verworfen"

        };

        const test = umgebung(block);

        test.uebertragungBestaetigen([block]);

        return (

          test.warteschlange.size === 0 &&

          test.versendeteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Neuere Revision bleibt in Warteschlange",

      () => {

        const test = umgebung({

          ...basis,

          revision: 6

        });

        test.uebertragungBestaetigen([basis]);

        return (

          test.warteschlange.get(

            basis.zeitblockId

          )?.revision === 6

        );

      }

    );

    pruefen(

      "Neuere Revision bleibt überwacht",

      () => {

        const test = umgebung({

          ...basis,

          revision: 6

        });

        test.uebertragungBestaetigen([

          {

            ...basis,

            status: "bestaetigt"

          }

        ]);

        return test.versendeteBloecke.has(

          basis.zeitblockId

        );

      }

    );


    /* =====================================
       03 – LERNZEITQUITTIERUNG
       ===================================== */

    console.log("===== LERNZEITQUITTIERUNG =====");

    pruefen(

      "Rückruffunktion wird ausgeführt",

      () => {

        const test = umgebung();

        let aufgerufen = false;

        test.beiSpeicherquittierung = () => {

          aufgerufen = true;

        };

        test.uebertragungBestaetigen([basis]);

        return aufgerufen;

      }

    );

    pruefen(

      "Quittierung vor Entfernen aus Warteschlange",

      () => {

        const test = umgebung();

        let vorhanden = false;

        test.beiSpeicherquittierung = () => {

          vorhanden = test.warteschlange.has(

            basis.zeitblockId

          );

        };

        test.uebertragungBestaetigen([basis]);

        return (

          vorhanden &&

          test.warteschlange.size === 0

        );

      }

    );

    pruefen(

      "Vollständiger Zeitblock weitergegeben",

      () => {

        const test = umgebung();

        let empfangen = null;

        test.beiSpeicherquittierung = bloecke => {

          empfangen = bloecke[0];

        };

        test.uebertragungBestaetigen([basis]);

        return (

          JSON.stringify(empfangen) ===

          JSON.stringify(basis)

        );

      }

    );

    pruefen(

      "Tatsächlich übertragene Revision weitergegeben",

      () => {

        const test = umgebung({

          ...basis,

          revision: 6,

          sekunden: 40

        });

        let revision = null;

        test.beiSpeicherquittierung = bloecke => {

          revision = bloecke[0].revision;

        };

        test.uebertragungBestaetigen([basis]);

        return (

          revision === 5 &&

          test.warteschlange.get(

            basis.zeitblockId

          )?.revision === 6

        );

      }

    );

    pruefen(

      "Verworfener Status weitergegeben",

      () => {

        const block = {

          ...basis,

          status: "verworfen"

        };

        const test = umgebung(block);

        let status = "";

        test.beiSpeicherquittierung = bloecke => {

          status = bloecke[0].status;

        };

        test.uebertragungBestaetigen([block]);

        return status === "verworfen";

      }

    );

    pruefen(

      "Bestätigter Status weitergegeben",

      () => {

        const block = {

          ...basis,

          status: "bestaetigt"

        };

        const test = umgebung(block);

        let status = "";

        test.beiSpeicherquittierung = bloecke => {

          status = bloecke[0].status;

        };

        test.uebertragungBestaetigen([block]);

        return status === "bestaetigt";

      }

    );


    /* =====================================
       04 – MEHRERE ZEITBLÖCKE
       ===================================== */

    console.log("===== SAMMELQUITTIERUNG =====");

    pruefen(

      "Mehrere Zeitblöcke gemeinsam weitergegeben",

      () => {

        const test = umgebung();

        const zweiter = {

          ...basis,

          zeitblockId: "QUITTIERUNG-B"

        };

        test.warteschlange.set(

          zweiter.zeitblockId,

          zweiter

        );

        let anzahl = 0;

        test.beiSpeicherquittierung = bloecke => {

          anzahl = bloecke.length;

        };

        test.uebertragungBestaetigen([

          basis,

          zweiter

        ]);

        return (

          anzahl === 2 &&

          test.warteschlange.size === 0

        );

      }

    );

    pruefen(

      "Rückruffunktion nur einmal pro Paket",

      () => {

        const test = umgebung();

        let aufrufe = 0;

        test.beiSpeicherquittierung = () => {

          aufrufe++;

        };

        test.uebertragungBestaetigen([

          basis,

          {

            ...basis,

            zeitblockId: "QUITTIERUNG-B"

          }

        ]);

        return aufrufe === 1;

      }

    );

    pruefen(

      "Gemischte Bereiche vollständig weitergegeben",

      () => {

        const test = umgebung();

        let empfangen = [];

        test.beiSpeicherquittierung = bloecke => {

          empfangen = bloecke.map(

            b => b.bereich

          );

        };

        test.uebertragungBestaetigen([

          basis,

          {

            ...basis,

            zeitblockId: "QUITTIERUNG-B",

            bereich: "menue"

          },

          {

            ...basis,

            zeitblockId: "QUITTIERUNG-C",

            bereich: "pause"

          }

        ]);

        return (

          empfangen.join(",") ===

          "training,menue,pause"

        );

      }

    );


    /* =====================================
       05 – FEHLERABSICHERUNG
       ===================================== */

    console.log("===== FEHLERABSICHERUNG =====");

    pruefen(

      "Fehler im Lernzeitmodul blockiert Speicherung nicht",

      () => {

        const test = umgebung();

        test.beiSpeicherquittierung = () => {

          throw new Error(

            "Absichtlich erzeugter Testfehler"

          );

        };

        test.uebertragungBestaetigen([basis]);

        return test.warteschlange.size === 0;

      }

    );

    pruefen(

      "Endgültiger Block trotz Rückruffehler entfernt",

      () => {

        const block = {

          ...basis,

          status: "bestaetigt"

        };

        const test = umgebung(block);

        test.beiSpeicherquittierung = () => {

          throw new Error(

            "Absichtlich erzeugter Testfehler"

          );

        };

        test.uebertragungBestaetigen([block]);

        return (

          test.warteschlange.size === 0 &&

          test.versendeteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Neuere Revision trotz Rückruffehler erhalten",

      () => {

        const test = umgebung({

          ...basis,

          revision: 6

        });

        test.beiSpeicherquittierung = () => {

          throw new Error(

            "Absichtlich erzeugter Testfehler"

          );

        };

        test.uebertragungBestaetigen([basis]);

        return (

          test.warteschlange.get(

            basis.zeitblockId

          )?.revision === 6

        );

      }

    );

    pruefen(

      "Fehlende Rückruffunktion unproblematisch",

      () => {

        const test = umgebung();

        delete test.beiSpeicherquittierung;

        test.uebertragungBestaetigen([basis]);

        return test.warteschlange.size === 0;

      }

    );

    pruefen(

      "Leeres Paket unproblematisch",

      () => {

        const test = umgebung();

        test.uebertragungBestaetigen([]);

        return test.warteschlange.size === 1;

      }

    );


    /* =====================================
       06 – DATENINTEGRITÄT
       ===================================== */

    console.log("===== DATENINTEGRITÄT =====");

    pruefen(

      "Originalblock unverändert",

      () => {

        const vorher = JSON.stringify(basis);

        const test = umgebung();

        test.beiSpeicherquittierung = () => {};

        test.uebertragungBestaetigen([basis]);

        return (

          JSON.stringify(basis) === vorher

        );

      }

    );

    pruefen(

      "Wiederholte Quittierung unproblematisch",

      () => {

        const test = umgebung();

        test.uebertragungBestaetigen([basis]);

        test.uebertragungBestaetigen([basis]);

        return test.warteschlange.size === 0;

      }

    );


    /* =====================================
       07 – TESTERGEBNIS
       ===================================== */

    const bestanden = tests.filter(

      t => t.ok

    ).length;

    console.log("=================================");

    console.log(

      bestanden + "/" + tests.length +

      " Speicherquittierungs-Tests bestanden."

    );

    console.log(

      "Keine echten Serveranfragen ausgeführt."

    );

    console.log(

      "Keine Tabellendaten verändert."

    );

    return {

      bestanden,

      gesamt: tests.length,

      fehler: tests.filter(t => !t.ok)

    };

  },



  /* =======================================================
     09 – ZEIT BESTÄTIGEN UND VERWERFEN
     ======================================================= */


   
/* =======================================================
   09.0 – BESTÄTIGTE ZEITEN ZUSAMMENFASSEN
   ======================================================= */


// -------------------------------------------------------
// 09.0.1 – Gruppenschlüssel erstellen
// -------------------------------------------------------

bestaetigterBlockSchluessel(block) {

  return JSON.stringify([

    block.datum,

    block.bereich,

    block.fach,

    block.kategorie,

    block.modus

  ]);

},


// -------------------------------------------------------
// 09.0.2 – Bestätigte Zeit sammeln
// -------------------------------------------------------

bestaetigteZeitHinzufuegen(block) {

  let rest = block.millisekunden;

  if (rest <= 0) {

    this.bloeckeOhneZeitVermieden++;

    return;

  }

  const key =
    this.bestaetigterBlockSchluessel(block);

  while (rest > 0) {

    let sammelblock =
      this.bestaetigteZeitbloecke.get(key);

    if (!sammelblock) {

      sammelblock = {

        datum: block.datum,

        sitzungsId: block.sitzungsId,

        intervallId: this.idErstellen(),

        zeitblockId: this.idErstellen(),

        fach: block.fach,

        kategorie: block.kategorie,

        modus: block.modus,

        bereich: block.bereich,

        millisekunden: 0,

        status: "bestaetigt",

        revision: 0

      };

      this.bestaetigteZeitbloecke.set(

        key,

        sammelblock

      );

    } else {

      this.bloeckeZusammengefasst++;

    }

    const verfuegbar =

      this.maxBlockMillisekunden -

      sammelblock.millisekunden;

    const anteil = Math.min(

      rest,

      verfuegbar

    );

    sammelblock.millisekunden += anteil;

    rest -= anteil;

    if (

      sammelblock.millisekunden >=

      this.maxBlockMillisekunden

    ) {

      this.blockVormerken(sammelblock);

      this.bestaetigteZeitbloecke.delete(key);

    }

  }

},


// -------------------------------------------------------
// 09.0.3 – Gesammelte Zeit zur Speicherung vormerken
// -------------------------------------------------------

bestaetigteZeitVormerken() {

  for (

    const block

    of this.bestaetigteZeitbloecke.values()

  ) {

    if (block.millisekunden > 0) {

      this.blockVormerken(block);

    } else {

      this.bloeckeOhneZeitVermieden++;

    }

  }

  this.bestaetigteZeitbloecke.clear();

},

   

// -------------------------------------------------------
// 09.1 – Zeit bestätigen
// -------------------------------------------------------

intervallBestaetigen() {

  for (

    const [key, block]

    of this.zeitbloecke

  ) {

    if (

      block.intervallId !== this.intervallId

    ) continue;


    // Bereits versendete Zeitblöcke müssen
    // unter ihrer ursprünglichen ID
    // abgeschlossen werden.

    if (

      this.versendeteBloecke.has(

        block.zeitblockId

      )

    ) {

      block.status = "bestaetigt";

      this.blockVormerken(block);

    } else {


      // Noch nicht versendete Zeitblöcke
      // aus der Warteschlange entfernen.

      this.warteschlange.delete(

        block.zeitblockId

      );


      // Bestätigte Zeit lokal zusammenfassen.

      this.bestaetigteZeitHinzufuegen(block);

    }

    this.zeitbloecke.delete(key);

  }

  this.intervallId =

    this.idErstellen();

},



  // -------------------------------------------------------
  // 09.2 – Inaktive Zeit verwerfen
  // -------------------------------------------------------

  intervallVerwerfen() {

    let millisekunden = 0;
    let trainingMillisekunden = 0;

    for (
      const [key, block]
      of this.zeitbloecke
    ) {

      if (
        block.intervallId !== this.intervallId
      ) continue;

      millisekunden += block.millisekunden;

      if (block.bereich === "training") {

        trainingMillisekunden +=
          block.millisekunden;

      }


      // Bereits versendete Blöcke müssen
      // auch auf dem Server verworfen werden.

      if (
        this.versendeteBloecke.has(
          block.zeitblockId
        )
      ) {

        block.status = "verworfen";

        this.blockVormerken(block);

      } else {

        // Noch nie übertragene Blöcke können
        // direkt lokal gelöscht werden.

        this.warteschlange.delete(
          block.zeitblockId
        );

        this.bloeckeLokalVerworfen++;

      }

      this.zeitbloecke.delete(key);

    }

    this.intervallId =
      this.idErstellen();

    return {

      sekunden: millisekunden / 1000,

      trainingSekunden:
        trainingMillisekunden / 1000

    };

  },


  /* =======================================================
     10 – INAKTIVITÄT
     ======================================================= */

  inaktivitaetAusloesen() {

    if (this.inaktiv) return;

    const bereich = this.bereich;

    this.inaktiv = true;

    const korrektur =
      this.intervallVerwerfen();

    console.log(

      "Inaktivität erkannt:",

      korrektur.sekunden,

      "Sekunden verworfen."

    );

    if (
      bereich === "training" &&
      this.beiInaktivitaet
    ) {

      this.beiInaktivitaet(
        korrektur.trainingSekunden
      );

    }

    this.speichern();

  },


  /* =======================================================
     11 – BENUTZERINTERAKTIONEN
     ======================================================= */

  interaktion() {

    if (
      !this.aktiv ||
      !this.sichtbar ||
      this.angehalten
    ) return;

    this.erfassen();

    if (this.angehalten) return;

    if (this.inaktiv) {

      // Automatische Trainingspause
      // darf nur bewusst beendet werden.

      if (this.bereich === "training") {

        return;

      }

      this.inaktiv = false;

    } else {

      this.intervallBestaetigen();

    }

    const jetzt = Date.now();

    this.letzteInteraktion = jetzt;
    this.letzterZeitpunkt = jetzt;

  },


  /* =======================================================
     12 – BEREICHSWECHSEL
     ======================================================= */


  // -------------------------------------------------------
  // 12.1 – Bereich setzen
  // -------------------------------------------------------

  bereichSetzen(
    bereich,
    fach = "",
    kategorie = "",
    modus = ""
  ) {

    if (!this.aktiv) return;

    if (
      !["menue", "training", "pause"]
        .includes(bereich)
    ) return;

    if (
      this.bereich === bereich &&
      this.fach === fach &&
      this.kategorie === kategorie &&
      this.modus === modus
    ) return;

    this.erfassen();

    this.bereich = bereich;
    this.fach = fach;
    this.kategorie = kategorie;
    this.modus = modus;

    this.letzterZeitpunkt = Date.now();

  },


  // -------------------------------------------------------
  // 12.2 – Menü
  // -------------------------------------------------------

  menue(fach = "") {

    this.bereichSetzen(
      "menue",
      fach,
      "",
      ""
    );

  },


  // -------------------------------------------------------
  // 12.3 – Training
  // -------------------------------------------------------

  training(
    fach,
    kategorie,
    modus
  ) {

    this.bereichSetzen(
      "training",
      fach,
      kategorie,
      modus
    );

  },


  // -------------------------------------------------------
  // 12.4 – Manuelle Pause
  // -------------------------------------------------------

  pause(
    fach = this.fach,
    kategorie = this.kategorie,
    modus = this.modus
  ) {

    this.bereichSetzen(
      "pause",
      fach,
      kategorie,
      modus
    );

  },


  /* =======================================================
     13 – PAUSE UND FORTSETZEN
     ======================================================= */

  // -------------------------------------------------------
  // 13.1 – Automatische Pause
  // -------------------------------------------------------

  automatischePause() {

    if (!this.aktiv) return;

    if (!this.angehalten) {

      this.erfassen();

    }

    this.angehalten = true;

    this.letzterZeitpunkt = Date.now();

  },


  // -------------------------------------------------------
  // 13.2 – Bewusst fortsetzen
  // -------------------------------------------------------

  fortsetzen() {

    if (!this.aktiv) return;

    // Bereits laufende Zeiterfassung nicht
    // durch automatische Serverbestätigungen
    // oder Aufgabenwechsel zurücksetzen.

    if (
      !this.angehalten &&
      !this.inaktiv
    ) {

      this.erfassen();

      return;

    }

    this.angehalten = false;
    this.inaktiv = false;

    const jetzt = Date.now();

    this.letzteInteraktion = jetzt;
    this.letzterZeitpunkt = jetzt;

  },


  // -------------------------------------------------------
  // 13.3 – Erfassung unterbrechen
  // -------------------------------------------------------

  unterbrechen() {

    if (!this.aktiv) return;

    this.erfassen();

    if (!this.inaktiv) {

      this.intervallBestaetigen();

    }

    this.angehalten = true;

    this.speichern();

  },
  
  /* =======================================================
     14 – SERVERKOORDINATION
     ======================================================= */


  // -------------------------------------------------------
  // 14.1 – Antwortspeicherung beginnt
  // -------------------------------------------------------

  antwortSpeicherungBeginnen() {

    this.antwortSpeicherungAktiv = true;

    // Die Antwortspeicherung läuft im Hintergrund.
    // Die Lernzeit wird hier nicht angehalten.

  },


  // -------------------------------------------------------
  // 14.2 – Antwortspeicherung beendet
  // -------------------------------------------------------

  antwortSpeicherungBeenden() {

    this.antwortSpeicherungAktiv = false;

    if (
      this.speicherungVerschoben &&
      this.warteschlange.size > 0
    ) {

      this.wiederholungPlanen();

    }

  },


  // -------------------------------------------------------
  // 14.3 – Vorrangige Serveranfragen prüfen
  // -------------------------------------------------------

  serverBeschaeftigt() {

    // Anmeldung und Trainingsstart haben Vorrang.

    if (
      typeof laufendeServerAnfrage !== "undefined" &&
      laufendeServerAnfrage
    ) {

      return true;

    }

    if (
      typeof trainingStartet !== "undefined" &&
      trainingStartet
    ) {

      return true;

    }

    // Größere Mengen an Zeitblöcken dürfen
    // nicht unbegrenzt aufgeschoben werden.

    if (this.warteschlange.size >= 100) {

      return false;

    }

    // Neues Speichermodul berücksichtigen.

    if (
      typeof Speicherung !== "undefined" &&
      Speicherung.aktiv
    ) {

      return Speicherung.speichert;

    }

    // Kompatibilität mit älteren Trainingsmodulen.

    if (this.antwortSpeicherungAktiv) {

      return true;

    }

    if (
      this.trainingsmodulVerfuegbar() &&
      Training.speichert
    ) {

      return true;

    }

    return false;

  },


  // -------------------------------------------------------
  // 14.4 – Speicherung verschieben
  // -------------------------------------------------------

  speicherungVerschieben() {

    if (!this.speicherungVerschoben) {

      this.anfragenVerschoben++;

      console.log(

        "[Zeit] Speicherung verschoben. " +
        "Andere Serveranfrage hat Vorrang."

      );

    }

    this.speicherungVerschoben = true;

    this.wiederholungPlanen();

  },


  // -------------------------------------------------------
  // 14.5 – Erneuten Speicherversuch planen
  // -------------------------------------------------------

  wiederholungPlanen() {

    if (!this.aktiv) return;

    if (!this.warteschlange.size) return;

    if (this.wiederholungsTimer !== null) {

      return;

    }

    this.wiederholungsTimer = setTimeout(

      () => {

        this.wiederholungsTimer = null;

        this.speichern();

      },

      this.wiederholungsIntervall

    );

  },


  // -------------------------------------------------------
  // 14.6 – Geplante Wiederholung löschen
  // -------------------------------------------------------

  wiederholungLoeschen() {

    if (this.wiederholungsTimer !== null) {

      clearTimeout(
        this.wiederholungsTimer
      );

      this.wiederholungsTimer = null;

    }

  },





  /* =======================================================
     15 – SERVERPARAMETER
     ======================================================= */

  parameterErstellen(bloecke) {

    const parameter =
      new URLSearchParams();

    parameter.set(
      "aktion",
      "zeit_speichern"
    );

    parameter.set(
      "schluessel",
      this.schluessel
    );

    parameter.set(

      "daten",

      JSON.stringify({

        bloecke: bloecke

      })

    );

    return parameter;

  },


  /* =======================================================
     16 – REGELMÄSSIGE SPEICHERUNG
     ======================================================= */

  async speichern() {

  if (!this.aktiv) return;

  this.erfassen();

  if (this.speichert) return;

  this.bestaetigteZeitVormerken();

    if (!this.warteschlange.size) {

      this.speicherungVerschoben = false;

      this.wiederholungLoeschen();

      return;

    }


    // -----------------------------------------------------
    // 16.1 – Andere Serveranfragen priorisieren
    // -----------------------------------------------------

    if (this.serverBeschaeftigt()) {

      this.speicherungVerschieben();

      return;

    }

    this.wiederholungLoeschen();

    this.speicherungVerschoben = false;

    this.speichert = true;

    this.anfragenGesamt++;

    const startzeit = performance.now();

    const bloecke =
      this.speicherpaketErstellen();


    // Vor dem Senden markieren, da auch eine
    // abgebrochene Anfrage angekommen sein kann.

    this.uebertragungVormerken(bloecke);


    // -----------------------------------------------------
    // 16.2 – Zeitlimit vorbereiten
    // -----------------------------------------------------

    const controller =
      new AbortController();

    const timeout = setTimeout(

      () => controller.abort(),

      45000

    );

    let erfolgreich = false;


    // -----------------------------------------------------
    // 16.3 – Zeitdaten übertragen
    // -----------------------------------------------------

    try {

      const antwort = await fetch(

        this.api,

        {

          method: "POST",

          body:
            this.parameterErstellen(bloecke),

          cache: "no-store",

          credentials: "omit",

          referrerPolicy: "no-referrer",

          redirect: "follow",

          signal: controller.signal

        }

      );

      if (!antwort.ok) {

        throw new Error(
          "Zeitserver nicht erreichbar."
        );

      }

      const daten = await antwort.json();

      if (daten.status !== "OK") {

        throw new Error(

          daten.meldung ||

          "Zeitdaten nicht gespeichert."

        );

      }


      // ---------------------------------------------------
      // 16.4 – Erfolgreiche Speicherung
      // ---------------------------------------------------

      this.uebertragungBestaetigen(bloecke);

      this.letzteSpeicherung =
        new Date().toISOString();

      this.letzterFehler = "";

      this.anfragenErfolgreich++;

      this.bloeckeUebertragen +=
        bloecke.length;

      erfolgreich = true;

      console.log(

        "[Zeit] Gespeichert:",

        bloecke.length,

        "Blöcke in",

        Math.round(
          performance.now() - startzeit
        ),

        "ms"

      );

    } catch (fehler) {


      // ---------------------------------------------------
      // 16.5 – Fehlerbehandlung
      // ---------------------------------------------------

      this.anfragenFehlgeschlagen++;

      this.letzterFehler =
        fehler.message;

      console.warn(

        "[Zeit] Übertragung fehlgeschlagen:",

        fehler.message

      );

    } finally {


      // ---------------------------------------------------
      // 16.6 – Speicherung abschließen
      // ---------------------------------------------------

      clearTimeout(timeout);

      this.speichert = false;

      this.letzteAnfrageDauer = Math.round(

        performance.now() - startzeit

      );


      // Bei einem Fehler bleiben sämtliche
      // unbestätigten Blöcke erhalten.

      if (
        !erfolgreich ||
        this.warteschlange.size >= 100
      ) {

        this.wiederholungPlanen();

      }

    }

  },


  /* =======================================================
     17 – SPEICHERUNG BEIM VERLASSEN
     ======================================================= */

  beimVerlassenSpeichern() {

    if (!this.aktiv) return;

    this.erfassen();

if (!this.inaktiv) {

  this.intervallBestaetigen();

}

this.bestaetigteZeitVormerken();

if (!this.warteschlange.size) return;


    // Beim Verlassen hat die Datensicherung
    // Vorrang vor der normalen Koordination.

    if (
      typeof navigator.sendBeacon !== "function"
    ) {

      this.verlassenFallback();

      return;

    }

    const bloecke =
      this.speicherpaketErstellen();

    this.uebertragungVormerken(bloecke);

    try {

      const angenommen =
        navigator.sendBeacon(

          this.api,

          this.parameterErstellen(bloecke)

        );

      if (!angenommen) {

        this.verlassenFallback();

      } else {

        console.log(

          "[Zeit] Hintergrundübertragung " +
          "beim Verlassen angefordert."

        );

      }

    } catch {

      this.verlassenFallback();

    }

  },


  // -------------------------------------------------------
  // 17.1 – Alternative Hintergrundübertragung
  // -------------------------------------------------------

  verlassenFallback() {

    if (!this.warteschlange.size) return;

    const bloecke =
      this.speicherpaketErstellen();

    this.uebertragungVormerken(bloecke);

    try {

      fetch(

        this.api,

        {

          method: "POST",

          body:
            this.parameterErstellen(bloecke),

          keepalive: true,

          cache: "no-store",

          credentials: "omit",

          referrerPolicy: "no-referrer"

        }

      )

      .then(async antwort => {

        if (!antwort.ok) return;

        const daten = await antwort.json();

        if (daten.status === "OK") {

          this.uebertragungBestaetigen(
            bloecke
          );

        }

      })

      .catch(() => {

        // Warteschlange bleibt erhalten,
        // sofern die Seite weiter existiert.

      });

    } catch {

      // Browser unterstützt die alternative
      // Hintergrundübertragung möglicherweise nicht.

    }

  },


  /* =======================================================
     18 – BROWSEREREIGNISSE
     ======================================================= */

  ereignisseEinrichten() {


    // -----------------------------------------------------
    // 18.1 – Echte Benutzerinteraktionen
    // -----------------------------------------------------

    const interaktion = event => {

      if (!event.isTrusted) return;

      this.interaktion();

      if (
        this.trainingsmodulVerfuegbar() &&
        Training.aktiv &&
        !Training.pausiert &&
        !this.inaktiv &&
        !this.angehalten &&
        !document.hidden
      ) {

        Training.zeitstandBestaetigen();

      }

    };

    if ("PointerEvent" in window) {

      document.addEventListener(

        "pointerdown",

        interaktion,

        {
          passive: true,
          capture: true
        }

      );

    } else {

      document.addEventListener(

        "touchstart",

        interaktion,

        {
          passive: true,
          capture: true
        }

      );

      document.addEventListener(

        "mousedown",

        interaktion,

        {
          passive: true,
          capture: true
        }

      );

    }

    document.addEventListener(

      "keydown",

      interaktion,

      { capture: true }

    );

    document.addEventListener(

      "wheel",

      interaktion,

      {
        passive: true,
        capture: true
      }

    );


    // -----------------------------------------------------
    // 18.2 – App verlässt den Vordergrund
    // -----------------------------------------------------

    const hintergrund = () => {

      if (!this.aktiv || !this.sichtbar) return;

      this.beimVerlassenSpeichern();

      this.sichtbar = false;

      if (
        this.trainingsmodulVerfuegbar() &&
        Training.aktiv
      ) {

        if (!Training.pausiert) {

          Training.pauseAktivieren(
            "hintergrund"
          );

        }

        Training.automatischPausiert = true;

        this.automatischePause();

      }

    };


    // -----------------------------------------------------
    // 18.3 – App kehrt in den Vordergrund zurück
    // -----------------------------------------------------

    const vordergrund = () => {

      if (!this.aktiv || document.hidden) return;

      if (this.sichtbar) return;

      this.sichtbar = true;

      const jetzt = Date.now();

      this.letzterZeitpunkt = jetzt;
      this.letzteInteraktion = jetzt;

      if (
        this.trainingsmodulVerfuegbar() &&
        Training.aktiv
      ) {

        // Training bleibt pausiert,
        // bis bewusst fortgesetzt wird.

        this.automatischePause();

      } else {

        // Menü darf wieder erfasst werden.

        this.fortsetzen();

      }

      this.speichern();

    };


    // -----------------------------------------------------
    // 18.4 – Sichtbarkeitswechsel
    // -----------------------------------------------------

    document.addEventListener(

      "visibilitychange",

      () => {

        if (document.hidden) {

          hintergrund();

        } else {

          vordergrund();

        }

      }

    );


    // -----------------------------------------------------
    // 18.5 – Seite verlassen und wieder öffnen
    // -----------------------------------------------------

    window.addEventListener(

      "pagehide",

      hintergrund

    );

    window.addEventListener(

      "pageshow",

      vordergrund

    );


    // -----------------------------------------------------
    // 18.6 – Internetverbindung wiederhergestellt
    // -----------------------------------------------------

    window.addEventListener(

      "online",

      () => this.speichern()

    );

  },


  /* =======================================================
     19 – DIAGNOSE
     ======================================================= */


  // -------------------------------------------------------
  // 19.1 – Aktueller Zustand
  // -------------------------------------------------------

  status() {

    this.erfassen();

    return {

      version: this.version,

      aktiv: this.aktiv,

      sitzungsId: this.sitzungsId,

      intervallId: this.intervallId,

      bereich: this.bereich,

      fach: this.fach,

      kategorie: this.kategorie,

      modus: this.modus,

      sichtbar: this.sichtbar,

      angehalten: this.angehalten,

      inaktiv: this.inaktiv,

      inaktivitaetsgrenze:
        this.inaktivNach / 60000,

      sekundenSeitInteraktion:

        Math.floor(

          (Date.now() -
            this.letzteInteraktion) / 1000

        ),

      vorlaeufigeSekunden:

        [...this.zeitbloecke.values()]

          .reduce(

            (summe, block) =>

              summe +
              block.millisekunden / 1000,

            0

          ),

      wartendeBloecke:
        this.warteschlange.size,

      speichert: this.speichert,

      antwortSpeicherungAktiv:
        this.antwortSpeicherungAktiv,

      speicherungVerschoben:
        this.speicherungVerschoben,

      letzteSpeicherung:
        this.letzteSpeicherung,

      letzterFehler:
        this.letzterFehler

    };

  },


  // -------------------------------------------------------
  // 19.2 – Performance und Serveranfragen
  // -------------------------------------------------------

  performanceStatistik() {

    return {

      version: this.version,

       bloeckeZusammengefasst:

        this.bloeckeZusammengefasst,

         bloeckeOhneZeitVermieden:

        this.bloeckeOhneZeitVermieden,

         lokaleSammelbloecke:

        this.bestaetigteZeitbloecke.size,

         lokaleBestaetigteSekunden:

     [...this.bestaetigteZeitbloecke.values()]

       .reduce(

         (summe, block) =>

           summe + block.millisekunden,

            0

             ) / 1000,

       
      anfragenGesamt:
        this.anfragenGesamt,

      anfragenErfolgreich:
        this.anfragenErfolgreich,

      anfragenFehlgeschlagen:
        this.anfragenFehlgeschlagen,

      anfragenVerschoben:
        this.anfragenVerschoben,

      bloeckeUebertragen:
        this.bloeckeUebertragen,

      bloeckeLokalVerworfen:
        this.bloeckeLokalVerworfen,

      wartendeBloecke:
        this.warteschlange.size,

      letzteAnfrageMillisekunden:
        this.letzteAnfrageDauer,

      letzteSpeicherung:
        this.letzteSpeicherung,

      letzterFehler:
        this.letzterFehler

    };

  }

};


/* =========================================================
   VERSION 1.5.2
   AUTOMATISCHE TESTS – ZEITVERDICHTUNG
   ========================================================= */

function zeitmessungVerdichtungTesten() {

  const tests = [];

  function pruefen(name, ok) {

    tests.push({

      name: name,
      ok: Boolean(ok)

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") + name

    );

  }


  /* =======================================================
     01 – ISOLIERTES TESTOBJEKT
     ======================================================= */

  function testobjektErstellen() {

    return {

      ...Zeitmessung,

      aktiv: false,

      sitzungsId: Zeitmessung.idErstellen(),

      intervallId: Zeitmessung.idErstellen(),

      zeitbloecke: new Map(),

      bestaetigteZeitbloecke: new Map(),

      warteschlange: new Map(),

      versendeteBloecke: new Set(),

      bloeckeZusammengefasst: 0,

      bloeckeOhneZeitVermieden: 0,

      bloeckeLokalVerworfen: 0

    };

  }

  let test = testobjektErstellen();


  /* =======================================================
     02 – TESTBLOCK ERSTELLEN
     ======================================================= */

  function blockErstellen(
    millisekunden,
    optionen = {}
  ) {

    return {

      datum: "2026-12-04",

      sitzungsId: test.sitzungsId,

      intervallId: test.intervallId,

      zeitblockId: test.idErstellen(),

      fach: "mathematik",

      kategorie: "Addition",

      modus: "frei",

      bereich: "training",

      millisekunden: millisekunden,

      status: "vorlaeufig",

      revision: 0,

      ...optionen

    };

  }

  function gesamtMillisekunden() {

    const lokal = [

      ...test.bestaetigteZeitbloecke.values()

    ].reduce(

      (summe, block) =>

        summe + block.millisekunden,

      0

    );

    const wartend = [

      ...test.warteschlange.values()

    ].reduce(

      (summe, block) =>

        summe + Math.round(

          block.sekunden * 1000

        ),

      0

    );

    return lokal + wartend;

  }


  /* =======================================================
     03 – MILLISEKUNDENGENAUIGKEIT
     ======================================================= */

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(35)

  );

  pruefen(

    "35 Millisekunden bleiben erhalten",

    gesamtMillisekunden() === 35

  );

  test.bestaetigteZeitVormerken();

  pruefen(

    "35 Millisekunden korrekt übertragen",

    [...test.warteschlange.values()][0]
      .sekunden === 0.035

  );


  /* =======================================================
     04 – MASSENTEST
     ======================================================= */

  test = testobjektErstellen();

  for (let i = 0; i < 1000; i++) {

    test.bestaetigteZeitHinzufuegen(

      blockErstellen(17)

    );

  }

  pruefen(

    "1000 Intervalle ergeben einen Sammelblock",

    test.bestaetigteZeitbloecke.size === 1

  );

  pruefen(

    "Alle 17000 Millisekunden erhalten",

    gesamtMillisekunden() === 17000

  );

  pruefen(

    "999 Zusammenfassungen erkannt",

    test.bloeckeZusammengefasst === 999

  );

  test.bestaetigteZeitVormerken();

  pruefen(

    "Nur eine Buchung in der Warteschlange",

    test.warteschlange.size === 1

  );

  pruefen(

    "Gesamtzeit nach Vormerkung unverändert",

    gesamtMillisekunden() === 17000

  );

  pruefen(

    "Lokale Sammlung vollständig geleert",

    test.bestaetigteZeitbloecke.size === 0

  );

  test.bestaetigteZeitVormerken();

  pruefen(

    "Erneute Vormerkung erzeugt keine Duplikate",

    test.warteschlange.size === 1

  );


  /* =======================================================
     05 – NULLBUCHUNGEN
     ======================================================= */

  test = testobjektErstellen();

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(0)

  );

  pruefen(

    "Nullbuchung nicht gespeichert",

    test.bestaetigteZeitbloecke.size === 0 &&

    test.warteschlange.size === 0

  );

  pruefen(

    "Vermiedene Nullbuchung erkannt",

    test.bloeckeOhneZeitVermieden === 1

  );


  /* =======================================================
     06 – GETRENNTE KATEGORIEN
     ======================================================= */

  test = testobjektErstellen();

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(1000)

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(2000, {

      kategorie: "Subtraktion"

    })

  );

  pruefen(

    "Rechenarten getrennt",

    test.bestaetigteZeitbloecke.size === 2

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(3000, {

      modus: "tag"

    })

  );

  pruefen(

    "Trainingsmodi getrennt",

    test.bestaetigteZeitbloecke.size === 3

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(4000, {

      bereich: "pause"

    })

  );

  pruefen(

    "Pausenzeit getrennt",

    test.bestaetigteZeitbloecke.size === 4

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(5000, {

      bereich: "menue",

      kategorie: "",

      modus: ""

    })

  );

  pruefen(

    "Menüzeit getrennt",

    test.bestaetigteZeitbloecke.size === 5

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(6000, {

      fach: "deutsch",

      kategorie: "Lesen"

    })

  );

  pruefen(

    "Schulfächer getrennt",

    test.bestaetigteZeitbloecke.size === 6

  );

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(7000, {

      datum: "2026-12-05"

    })

  );

  pruefen(

    "Kalendertage getrennt",

    test.bestaetigteZeitbloecke.size === 7

  );

  pruefen(

    "Gesamtzeit aller Kategorien erhalten",

    gesamtMillisekunden() === 28000

  );


  /* =======================================================
     07 – MAXIMALE BLOCKDAUER
     ======================================================= */

  test = testobjektErstellen();

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(2000000)

  );

  pruefen(

    "Zwei volle 900-Sekunden-Blöcke",

    test.warteschlange.size === 2

  );

  pruefen(

    "Restzeit separat gesammelt",

    test.bestaetigteZeitbloecke.size === 1 &&

    [...test.bestaetigteZeitbloecke.values()][0]
      .millisekunden === 200000

  );

  test.bestaetigteZeitVormerken();

  pruefen(

    "Kein Block überschreitet 900 Sekunden",

    [...test.warteschlange.values()].every(

      block => block.sekunden <= 900

    )

  );

  pruefen(

    "Gesamtdauer vollständig erhalten",

    gesamtMillisekunden() === 2000000

  );


  /* =======================================================
     08 – NOCH NICHT VERSENDETE INTERVALLE
     ======================================================= */

  test = testobjektErstellen();

  let block = blockErstellen(1234);

  test.zeitbloecke.set("testblock", block);

  test.blockVormerken(block);

  test.intervallBestaetigen();

  pruefen(

    "Unversendetes Intervall zusammengefasst",

    test.bestaetigteZeitbloecke.size === 1

  );

  pruefen(

    "Ursprüngliche Buchung entfernt",

    !test.warteschlange.has(block.zeitblockId)

  );

  pruefen(

    "Keine Zeit doppelt gezählt",

    gesamtMillisekunden() === 1234

  );


  /* =======================================================
     09 – BEREITS VERSENDETE INTERVALLE
     ======================================================= */

  test = testobjektErstellen();

  block = blockErstellen(5678);

  test.zeitbloecke.set("testblock", block);

  test.blockVormerken(block);

  const alteRevision = block.revision;

  test.uebertragungVormerken(

    test.speicherpaketErstellen()

  );

  test.intervallBestaetigen();

  const bestaetigt =

    test.warteschlange.get(block.zeitblockId);

  pruefen(

    "Versendeter Block behält seine ID",

    Boolean(bestaetigt)

  );

  pruefen(

    "Versendeter Block endgültig bestätigt",

    bestaetigt?.status === "bestaetigt"

  );

  pruefen(

    "Revision korrekt erhöht",

    bestaetigt?.revision === alteRevision + 1

  );

  pruefen(

    "Versendeter Block nicht erneut gesammelt",

    test.bestaetigteZeitbloecke.size === 0

  );

  pruefen(

    "Versendete Zeit unverändert",

    gesamtMillisekunden() === 5678

  );


  /* =======================================================
     10 – INAKTIVITÄT
     ======================================================= */

  test = testobjektErstellen();

  test.bestaetigteZeitHinzufuegen(

    blockErstellen(10000)

  );

  block = blockErstellen(300000);

  test.zeitbloecke.set("testblock", block);

  test.blockVormerken(block);

  const korrektur =

    test.intervallVerwerfen();

  pruefen(

    "300 Sekunden Inaktivität verworfen",

    korrektur.sekunden === 300

  );

  pruefen(

    "Unversendete inaktive Zeit entfernt",

    test.warteschlange.size === 0

  );

  pruefen(

    "Bestätigte Zeit bleibt erhalten",

    gesamtMillisekunden() === 10000

  );


  /* =======================================================
     11 – VERSPÄTETE SERVERBESTÄTIGUNG
     ======================================================= */

  test = testobjektErstellen();

  block = blockErstellen(30000);

  test.zeitbloecke.set("testblock", block);

  test.blockVormerken(block);

  const altesPaket =

    test.speicherpaketErstellen();

  test.uebertragungVormerken(altesPaket);

  test.intervallVerwerfen();

  test.uebertragungBestaetigen(altesPaket);

  pruefen(

    "Alte Serverantwort entfernt neue Revision nicht",

    test.warteschlange.size === 1

  );

  pruefen(

    "Verworfener Status bleibt erhalten",

    test.warteschlange.get(block.zeitblockId)
      ?.status === "verworfen"

  );

  test.uebertragungBestaetigen(

    test.speicherpaketErstellen()

  );

  pruefen(

    "Endgültig bestätigte Übertragung entfernt",

    test.warteschlange.size === 0

  );

  pruefen(

    "Übertragungsüberwachung bereinigt",

    test.versendeteBloecke.size === 0

  );


  /* =======================================================
     12 – TESTERGEBNIS
     ======================================================= */

  const bestanden =

    tests.filter(test => test.ok).length;

  console.log(

    "================================="

  );

  console.log(

    bestanden + "/" + tests.length +

    " Tests bestanden."

  );

  console.log(

    "Keine Serveranfragen ausgeführt."

  );

  console.log(

    "Keine Tabellendaten verändert."

  );

  return {

    bestanden: bestanden,

    gesamt: tests.length,

    fehler: tests.filter(test => !test.ok)

  };

}


/* =========================================================
   VERSION 1.5.2
   AUTOMATISCHE TESTS – ARCHIVQUITTIERUNG
   ========================================================= */

async function zeitmessungArchivquittierungTesten(
  quellcode
) {

  const tests = [];

  let anfragen = [];
  let serverAntwort = null;
  let vorAntwort = null;
  let netzwerkfehler = false;

  function pruefen(name, ok) {

    tests.push({
      name: name,
      ok: Boolean(ok)
    });

    console.log(
      (ok ? "OK: " : "FEHLER: ") + name
    );

  }


  /* =======================================================
     01 – SIMULIERTER SERVER
     ======================================================= */

  async function testFetch(url, optionen) {

    const paket = JSON.parse(
      optionen.body.get("daten")
    ).bloecke;

    anfragen.push({
      url: url,
      bloecke: paket
    });

    if (vorAntwort) {

      await vorAntwort();

    }

    if (netzwerkfehler) {

      throw new Error(
        "SIMULIERTER_NETZWERKFEHLER"
      );

    }

    return {

      ok: serverAntwort.httpOk !== false,

      async json() {

        if (serverAntwort.jsonFehler) {

          throw new Error(
            "SIMULIERTER_JSON_FEHLER"
          );

        }

        return serverAntwort.daten;

      }

    };

  }


  /* =======================================================
     02 – ISOLIERTE ZEITMESSUNG
     ======================================================= */

  const isoliert = new Function(

    "fetch",

    quellcode +
    "\nreturn Zeitmessung;"

  )(testFetch);


  function testobjektErstellen() {

    anfragen = [];
    vorAntwort = null;
    netzwerkfehler = false;

    serverAntwort = {

      daten: {
        status: "OK"
      }

    };

    return {

      ...isoliert,

      aktiv: true,

      api: "https://test.invalid/zeit",

      schluessel: "TESTSCHLUESSEL",

      sitzungsId: isoliert.idErstellen(),

      intervallId: isoliert.idErstellen(),

      zeitbloecke: new Map(),

      bestaetigteZeitbloecke: new Map(),

      warteschlange: new Map(),

      versendeteBloecke: new Set(),

      speichert: false,

      speicherungVerschoben: false,

      wiederholungsTimer: null,

      anfragenGesamt: 0,

      anfragenErfolgreich: 0,

      anfragenFehlgeschlagen: 0,

      bloeckeUebertragen: 0,

      letzteSpeicherung: null,

      letzterFehler: "",

      wiederholungenGeplant: 0,

      erfassen() {},

      serverBeschaeftigt() {

        return false;

      },

      wiederholungPlanen() {

        if (this.warteschlange.size) {

          this.wiederholungenGeplant++;

        }

      },

      wiederholungLoeschen() {}

    };

  }


  /* =======================================================
     03 – TESTBUCHUNGEN
     ======================================================= */

  let test = testobjektErstellen();

  function blockErstellen(
    datum = "2026-12-05",
    status = "bestaetigt"
  ) {

    const block = {

      datum: datum,

      sitzungsId: test.sitzungsId,

      intervallId: test.intervallId,

      zeitblockId: test.idErstellen(),

      fach: "mathematik",

      kategorie: "Addition",

      modus: "frei",

      bereich: "training",

      millisekunden: 12345,

      status: status,

      revision: 0

    };

    test.blockVormerken(block);

    return block;

  }


  /* =======================================================
     04 – NORMALE SERVERBESTÄTIGUNG
     ======================================================= */

  console.log(
    "===== NORMALE BESTÄTIGUNG ====="
  );

  blockErstellen();
  blockErstellen();

  serverAntwort.daten = {

    status: "OK",

    neu: 2,

    aktualisiert: 0,

    ignoriert: 0,

    archiviertIgnoriert: 0,

    archivSperrgrenze: "2026-12-05"

  };

  await test.speichern();

  pruefen(

    "Normales Paket vollständig entfernt",

    test.warteschlange.size === 0

  );

  pruefen(

    "Genau eine Anfrage ausgeführt",

    anfragen.length === 1

  );

  pruefen(

    "Zwei Buchungen übertragen",

    anfragen[0].bloecke.length === 2

  );

  pruefen(

    "Erfolgreiche Anfrage gezählt",

    test.anfragenErfolgreich === 1

  );

  pruefen(

    "Übertragungsüberwachung bereinigt",

    test.versendeteBloecke.size === 0

  );

  pruefen(

    "Keine Wiederholung erforderlich",

    test.wiederholungenGeplant === 0

  );


  /* =======================================================
     05 – VOLLSTÄNDIG ARCHIVIERTES PAKET
     ======================================================= */

  console.log(
    "===== ARCHIVIERTES PAKET ====="
  );

  test = testobjektErstellen();

  blockErstellen("2026-12-03");
  blockErstellen("2026-12-04");

  serverAntwort.daten = {

    status: "OK",

    neu: 0,

    aktualisiert: 0,

    ignoriert: 2,

    archiviertIgnoriert: 2,

    archivSperrgrenze: "2026-12-05"

  };

  await test.speichern();

  pruefen(

    "Archiviertes Paket vollständig entfernt",

    test.warteschlange.size === 0

  );

  pruefen(

    "Archivquittierung als Erfolg gewertet",

    test.anfragenErfolgreich === 1

  );

  pruefen(

    "Keine archivierten IDs in Überwachung",

    test.versendeteBloecke.size === 0

  );

  pruefen(

    "Keine Wiederholung archivierter Buchungen",

    test.wiederholungenGeplant === 0

  );

  pruefen(

    "Keine Fehlermeldung bei Archivquittierung",

    test.letzterFehler === ""

  );

  await test.speichern();

  pruefen(

    "Leere Warteschlange erzeugt keine Anfrage",

    anfragen.length === 1

  );


  /* =======================================================
     06 – GEMISCHTES PAKET
     ======================================================= */

  console.log(
    "===== GEMISCHTES PAKET ====="
  );

  test = testobjektErstellen();

  blockErstellen("2026-12-03");
  blockErstellen("2026-12-04");
  blockErstellen("2026-12-04");
  blockErstellen("2026-12-05");
  blockErstellen("2026-12-05");

  serverAntwort.daten = {

    status: "OK",

    neu: 2,

    aktualisiert: 0,

    ignoriert: 3,

    archiviertIgnoriert: 3,

    archivSperrgrenze: "2026-12-05"

  };

  await test.speichern();

  pruefen(

    "Gemischtes Paket vollständig übertragen",

    anfragen[0].bloecke.length === 5

  );

  pruefen(

    "Alle fünf Buchungen quittiert",

    test.warteschlange.size === 0

  );

  pruefen(

    "Alle fünf Übertragungen gezählt",

    test.bloeckeUebertragen === 5

  );

  pruefen(

    "Keine Wiederholung erforderlich",

    test.wiederholungenGeplant === 0

  );


  /* =======================================================
     07 – NEUERE REVISION WÄHREND ÜBERTRAGUNG
     ======================================================= */

  console.log(
    "===== NEUERE REVISION ====="
  );

  test = testobjektErstellen();

  let block = blockErstellen(

    "2026-12-04",

    "vorlaeufig"

  );

  vorAntwort = () => {

    block.millisekunden = 25000;

    block.status = "bestaetigt";

    test.blockVormerken(block);

  };

  serverAntwort.daten = {

    status: "OK",

    neu: 0,

    aktualisiert: 0,

    ignoriert: 1,

    archiviertIgnoriert: 1,

    archivSperrgrenze: "2026-12-05"

  };

  await test.speichern();

  pruefen(

    "Alte Revision wurde übertragen",

    anfragen[0].bloecke[0].revision === 1

  );

  pruefen(

    "Neuere Revision bleibt erhalten",

    test.warteschlange.size === 1 &&

    test.warteschlange.get(
      block.zeitblockId
    )?.revision === 2

  );

  pruefen(

    "Neue Zeitdauer bleibt erhalten",

    test.warteschlange.get(
      block.zeitblockId
    )?.sekunden === 25

  );

  pruefen(

    "Endgültiger Status bleibt erhalten",

    test.warteschlange.get(
      block.zeitblockId
    )?.status === "bestaetigt"

  );

  pruefen(

    "Übertragungs-ID bleibt geschützt",

    test.versendeteBloecke.has(
      block.zeitblockId
    )

  );

  vorAntwort = null;

  await test.speichern();

  pruefen(

    "Neuere Revision separat übertragen",

    anfragen.length === 2 &&

    anfragen[1].bloecke[0].revision === 2

  );

  pruefen(

    "Neuere Revision erfolgreich quittiert",

    test.warteschlange.size === 0

  );

  pruefen(

    "Übertragungsüberwachung vollständig leer",

    test.versendeteBloecke.size === 0

  );


  /* =======================================================
     08 – NETZWERKFEHLER UND WIEDERHOLUNG
     ======================================================= */

  console.log(
    "===== NETZWERKFEHLER ====="
  );

  test = testobjektErstellen();

  block = blockErstellen();

  netzwerkfehler = true;

  await test.speichern();

  pruefen(

    "Buchung nach Netzwerkfehler erhalten",

    test.warteschlange.size === 1

  );

  pruefen(

    "Übertragungs-ID nach Fehler geschützt",

    test.versendeteBloecke.has(
      block.zeitblockId
    )

  );

  pruefen(

    "Netzwerkfehler korrekt gezählt",

    test.anfragenFehlgeschlagen === 1

  );

  pruefen(

    "Wiederholung geplant",

    test.wiederholungenGeplant === 1

  );

  pruefen(

    "Speicherzustand nach Fehler freigegeben",

    test.speichert === false

  );

  netzwerkfehler = false;

  await test.speichern();

  pruefen(

    "Wiederholung erfolgreich",

    test.warteschlange.size === 0

  );

  pruefen(

    "Identisches Paket erneut übertragen",

    JSON.stringify(anfragen[0].bloecke) ===

    JSON.stringify(anfragen[1].bloecke)

  );

  pruefen(

    "Fehlermeldung nach Erfolg entfernt",

    test.letzterFehler === ""

  );


  /* =======================================================
     09 – SERVERFEHLER
     ======================================================= */

  console.log(
    "===== SERVERFEHLER ====="
  );

  test = testobjektErstellen();

  blockErstellen();

  serverAntwort.daten = {

    status: "FEHLER",

    meldung: "SIMULIERTER_SERVERFEHLER"

  };

  await test.speichern();

  pruefen(

    "Buchung bei Serverfehler erhalten",

    test.warteschlange.size === 1

  );

  pruefen(

    "Serverfehlermeldung übernommen",

    test.letzterFehler ===
      "SIMULIERTER_SERVERFEHLER"

  );

  pruefen(

    "Wiederholung nach Serverfehler geplant",

    test.wiederholungenGeplant === 1

  );

  pruefen(

    "Keine erfolgreiche Anfrage gezählt",

    test.anfragenErfolgreich === 0

  );


  /* =======================================================
     10 – HTTP-FEHLER
     ======================================================= */

  console.log(
    "===== HTTP-FEHLER ====="
  );

  test = testobjektErstellen();

  blockErstellen();

  serverAntwort.httpOk = false;

  await test.speichern();

  pruefen(

    "Buchung bei HTTP-Fehler erhalten",

    test.warteschlange.size === 1

  );

  pruefen(

    "HTTP-Fehler korrekt erkannt",

    test.anfragenFehlgeschlagen === 1

  );

  pruefen(

    "Wiederholung nach HTTP-Fehler geplant",

    test.wiederholungenGeplant === 1

  );


  /* =======================================================
     11 – UNGÜLTIGE SERVERANTWORT
     ======================================================= */

  console.log(
    "===== UNGÜLTIGE SERVERANTWORT ====="
  );

  test = testobjektErstellen();

  blockErstellen();

  serverAntwort.jsonFehler = true;

  await test.speichern();

  pruefen(

    "Buchung bei JSON-Fehler erhalten",

    test.warteschlange.size === 1

  );

  pruefen(

    "JSON-Fehler korrekt erkannt",

    test.anfragenFehlgeschlagen === 1

  );

  pruefen(

    "Wiederholung nach JSON-Fehler geplant",

    test.wiederholungenGeplant === 1

  );


  /* =======================================================
     12 – KOMPATIBILITÄT MIT ALTEM SERVER
     ======================================================= */

  console.log(
    "===== ALTER SERVER ====="
  );

  test = testobjektErstellen();

  blockErstellen();

  serverAntwort.daten = {

    status: "OK",

    neu: 1,

    aktualisiert: 0,

    ignoriert: 0

  };

  await test.speichern();

  pruefen(

    "Alte Serverantwort weiterhin akzeptiert",

    test.anfragenErfolgreich === 1

  );

  pruefen(

    "Keine Archivfelder erforderlich",

    test.warteschlange.size === 0

  );

  pruefen(

    "Keine Wiederholung erforderlich",

    test.wiederholungenGeplant === 0

  );


  /* =======================================================
     13 – MAXIMALE PAKETGRÖSSE
     ======================================================= */

  console.log(
    "===== 100 ARCHIVIERTE BUCHUNGEN ====="
  );

  test = testobjektErstellen();

  for (let i = 0; i < 100; i++) {

    blockErstellen("2026-12-04");

  }

  serverAntwort.daten = {

    status: "OK",

    neu: 0,

    aktualisiert: 0,

    ignoriert: 100,

    archiviertIgnoriert: 100,

    archivSperrgrenze: "2026-12-05"

  };

  await test.speichern();

  pruefen(

    "100 Buchungen in einer Anfrage",

    anfragen.length === 1 &&

    anfragen[0].bloecke.length === 100

  );

  pruefen(

    "Alle 100 Buchungen entfernt",

    test.warteschlange.size === 0

  );

  pruefen(

    "Alle 100 Übertragungen quittiert",

    test.bloeckeUebertragen === 100

  );

  pruefen(

    "Keine Übertragungs-IDs verblieben",

    test.versendeteBloecke.size === 0

  );

  pruefen(

    "Keine Endlosschleife",

    test.wiederholungenGeplant === 0

  );


  /* =======================================================
     14 – TESTERGEBNIS
     ======================================================= */

  const bestanden =

    tests.filter(test => test.ok).length;

  console.log(
    "================================="
  );

  console.log(

    bestanden + "/" + tests.length +

    " Tests bestanden."

  );

  console.log(
    "Ausschließlich simulierte Serverantworten."
  );

  console.log(
    "Keine echten API-Anfragen ausgeführt."
  );

  console.log(
    "Keine Tabellendaten verändert."
  );

  return {

    bestanden: bestanden,

    gesamt: tests.length,

    fehler: tests.filter(test => !test.ok)

  };

}


/* =========================================================
   ENDE – ZEITERFASSUNG VERSION 1.5.1
   ========================================================= */
