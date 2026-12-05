
/* =========================================================
   LERNTRAINER – TÄGLICHE LERNZEIT
   VERSION 1.5.2

   INHALTSVERZEICHNIS

   01 – Variablen und Programmzustände
   02 – Datum und Zeitblockvalidierung
   03 – Zeitblöcke zusammenführen
   04 – Serverdaten übernehmen
   05 – Speicherbestätigungen übernehmen
   06 – Lokale Zeitblöcke erfassen
   07 – Tageslernzeit berechnen
   08 – Lernzeitziel und Fortschritt
   09 – Zeitformatierung
   10 – Diagnose
   11 – Automatische Client-Tests
   12 – Automatische API-Tests
   13 – Automatische Normalisierungstests
   14 – Automatische Serverübernahme-Tests
   15 – Automatische Revisionskonflikt-Tests

   ========================================================= */

"use strict";

const Lernzeit = {

  /* =======================================================
     01 – VARIABLEN UND PROGRAMMZUSTÄNDE
     ======================================================= */

  version: "1.5.2",

  datum: null,

  tagesziele: null,

  serverBloecke: new Map(),

  quittierteBloecke: new Map(),

  bereit: false,

  /* =======================================================
     02 – DATUM UND ZEITBLOCKVALIDIERUNG
     ======================================================= */

  datumGueltig(datum) {

    if (
      typeof datum !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(datum)
    ) return false;

    const d = new Date(
      datum + "T12:00:00Z"
    );

    return Number.isFinite(d.getTime()) &&
      d.toISOString().slice(0, 10) === datum;

  },

  heute() {

    return Zeitmessung.datumText(
      Date.now()
    );

  },

  blockNormalisieren(block) {

    if (!block || typeof block !== "object") {

      throw new Error(
        "Ungültiger Lernzeitblock."
      );

    }

    if (
      !this.datumGueltig(block.datum) ||

      typeof block.zeitblockId !== "string" ||
      !block.zeitblockId ||

      typeof block.sitzungsId !== "string" ||
      !block.sitzungsId ||

      typeof block.fach !== "string" ||
      !block.fach ||

      !["tag", "frei"].includes(block.modus) ||

      ![
        "vorlaeufig",
        "bestaetigt",
        "verworfen"
      ].includes(block.status) ||

      !Number.isInteger(block.revision) ||
      block.revision < 0

    ) {

      throw new Error(
        "Ungültige Lernzeitblockdaten."
      );

    }

    const millisekunden =

      block.millisekunden !== undefined

        ? block.millisekunden

        : Math.round(
            block.sekunden * 1000
          );

    if (
      !Number.isSafeInteger(millisekunden) ||
      millisekunden < 0
    ) {

      throw new Error(
        "Ungültige Lernzeitdauer."
      );

    }

    return {

      datum: block.datum,

      zeitblockId: block.zeitblockId,

      sitzungsId: block.sitzungsId,

      fach: block.fach,

      modus: block.modus,

      bereich: "training",

      status: block.status,

      revision: block.revision,

      millisekunden:

        block.status === "verworfen"

          ? 0

          : millisekunden

    };

  },

  /* =======================================================
     03 – ZEITBLÖCKE ZUSAMMENFÜHREN
     ======================================================= */

  blockEinfuegen(ziel, block) {

    const neu =
      this.blockNormalisieren(block);

    const alt =
      ziel.get(neu.zeitblockId);

    if (alt) {

      if (
        alt.datum !== neu.datum ||
        alt.sitzungsId !== neu.sitzungsId ||
        alt.fach !== neu.fach ||
        alt.modus !== neu.modus
      ) {

        throw new Error(
          "Widersprüchliche Zeitblock-ID."
        );

      }

      if (neu.revision < alt.revision) {

        return;

      }

      if (neu.revision === alt.revision) {

        if (
          neu.millisekunden !==
            alt.millisekunden ||

          neu.status !== alt.status
        ) {

          throw new Error(
            "Widersprüchliche Zeitblockrevision."
          );

        }

        return;

      }

      // Endgültige Serverbuchungen
      // dürfen nicht verändert werden.

      if (
        alt.status === "verworfen" ||
        alt.status === "bestaetigt"
      ) {

        return;

      }

    }

    ziel.set(
      neu.zeitblockId,
      neu
    );

  },

  /* -------------------------------------------------------
     03.1 – Endgültige Serverbuchung prüfen
     ------------------------------------------------------- */

  serverbuchungHatVorrang(block) {

    const neu = this.blockNormalisieren(block);

    const server = this.serverBloecke.get(
      neu.zeitblockId
    );

    if (!server) return false;

    if (
      server.datum !== neu.datum ||
      server.sitzungsId !== neu.sitzungsId ||
      server.fach !== neu.fach ||
      server.modus !== neu.modus
    ) {
      throw new Error(
        "Widersprüchliche Zeitblock-ID."
      );
    }

    return (
      server.status === "bestaetigt" ||
      server.status === "verworfen"
    );

  },

  /* =======================================================
     04 – SERVERDATEN ÜBERNEHMEN
     ======================================================= */

  serverUebernehmen(
    tagesziele,
    zeitabgleich
  ) {

    if (
      !tagesziele ||
      !zeitabgleich ||

      tagesziele.version !== this.version ||
      zeitabgleich.version !== this.version ||

      !this.datumGueltig(
        tagesziele.datum
      ) ||

      tagesziele.datum !==
        zeitabgleich.datum ||

      !tagesziele.faecher ||

      !Array.isArray(
        zeitabgleich.bloecke
      )
    ) {

      return false;

    }

    /* =====================================
       04.1 – VERALTETEN TAG ABLEHNEN
       ===================================== */

    if (
      this.datum &&
      tagesziele.datum < this.datum
    ) {

      return false;

    }

    /* =====================================
       04.2 – SERVERANTWORT VALIDIEREN
       ===================================== */

    const empfangen = new Map();

    for (
      const block
      of zeitabgleich.bloecke
    ) {

      if (
        block.datum !== undefined &&
        block.datum !== zeitabgleich.datum
      ) {

        throw new Error(
          "Zeitblock gehört zu anderem Tag."
        );

      }

      this.blockEinfuegen(

        empfangen,

        {

          ...block,

          datum: zeitabgleich.datum

        }

      );

    }

    /* =====================================
       04.3 – BISHERIGEN SERVERSTAND ERHALTEN
       ===================================== */

    const gleicherTag =

      this.datum === tagesziele.datum;

    const neu = gleicherTag

      ? new Map(this.serverBloecke)

      : new Map();

    for (const block of empfangen.values()) {

      this.blockEinfuegen(

        neu,

        block

      );

    }

    /* =====================================
       04.4 – QUITTIERTE BUCHUNGEN ABGLEICHEN
       ===================================== */

    const quittiert =

      new Map(this.quittierteBloecke);

    for (
      const [id, block]
      of quittiert
    ) {

      if (block.datum < tagesziele.datum) {

        quittiert.delete(id);

        continue;

      }

      const server = neu.get(id);

      if (!server) continue;

      // Endgültige Serverbuchungen sind
      // unabhängig von der Revision verbindlich.

      if (
        server.status === "bestaetigt" ||
        server.status === "verworfen"
      ) {

        quittiert.delete(id);

        continue;

      }

      // Vorläufige Buchungen erst entfernen,
      // wenn der Server mindestens dieselbe
      // Revision erreicht hat.

      if (
        server.revision >= block.revision
      ) {

        quittiert.delete(id);

      }

    }

    /* =====================================
       04.5 – VALIDIERTE DATEN ÜBERNEHMEN
       ===================================== */

    this.datum = tagesziele.datum;

    this.tagesziele = tagesziele;

    this.serverBloecke = neu;

    this.quittierteBloecke = quittiert;

    this.bereit = true;

    return true;

  },

  /* =======================================================
     05 – SPEICHERBESTÄTIGUNGEN ÜBERNEHMEN
     ======================================================= */

  speicherungBestaetigen(
    bloecke,
    datum = this.heute()
  ) {

    for (const block of bloecke) {

      if (
        block.bereich !== "training" ||
        block.datum !== datum
      ) continue;

      // Endgültige Serverbuchungen bleiben verbindlich.

      if (this.serverbuchungHatVorrang(block)) {

        this.quittierteBloecke.delete(
          block.zeitblockId
        );

        continue;

      }

      this.blockEinfuegen(

        this.quittierteBloecke,

        block

      );

    }

    // Alte Tage aus dem Zwischenspeicher
    // entfernen.

    for (
      const [id, block]
      of this.quittierteBloecke
    ) {

      if (block.datum < datum) {

        this.quittierteBloecke.delete(id);

      }

    }

  },

  /* =======================================================
     06 – LOKALE ZEITBLÖCKE ERFASSEN
     ======================================================= */

  lokaleBloecke(
    zeitmessung,
    datum
  ) {

    const ergebnis = new Map();

    if (!zeitmessung) {

      return ergebnis;

    }

    const quellen = [

      zeitmessung.zeitbloecke,

      zeitmessung.bestaetigteZeitbloecke,

      zeitmessung.warteschlange

    ];

    for (const quelle of quellen) {

      if (!(quelle instanceof Map)) {

        continue;

      }

      for (const block of quelle.values()) {

        if (
          block.datum !== datum ||
          block.bereich !== "training"
        ) continue;

        if (
          this.serverbuchungHatVorrang(block)
        ) continue;

        this.blockEinfuegen(
          ergebnis,
          block
        );

      }

    }

    return ergebnis;

  },

  /* =======================================================
     07 – TAGESLERNZEIT BERECHNEN
     ======================================================= */

  berechnen(
    fach,
    datum = this.heute(),
    zeitmessung = Zeitmessung
  ) {

    const bloecke = new Map();

    const quellen = [

      this.serverBloecke,

      this.quittierteBloecke,

      this.lokaleBloecke(
        zeitmessung,
        datum
      )

    ];

    for (const quelle of quellen) {

      for (const block of quelle.values()) {

        if (
          block.datum !== datum ||
          block.fach !== fach
        ) continue;

        if (
          quelle !== this.serverBloecke &&
          this.serverbuchungHatVorrang(block)
        ) continue;

        this.blockEinfuegen(
          bloecke,
          block
        );

      }

    }

    let bestaetigt = 0;
    let vorlaeufig = 0;

    let tagestraining = 0;
    let freiesUeben = 0;

    for (const block of bloecke.values()) {

      if (
        block.status === "verworfen"
      ) continue;

      const ms = block.millisekunden;

      if (block.status === "bestaetigt") {

        bestaetigt += ms;

      } else {

        vorlaeufig += ms;

      }

      if (block.modus === "tag") {

        tagestraining += ms;

      } else {

        freiesUeben += ms;

      }

    }

    return {

      datum,

      fach,

      sekunden:
        (bestaetigt + vorlaeufig) / 1000,

      bestaetigteSekunden:
        bestaetigt / 1000,

      vorlaeufigeSekunden:
        vorlaeufig / 1000,

      tagestraining:
        tagestraining / 1000,

      freiesUeben:
        freiesUeben / 1000,

      vollstaendig:

        this.bereit &&
        this.datum === datum

    };

  },

  /* =======================================================
     08 – LERNZEITZIEL UND FORTSCHRITT
     ======================================================= */

  zielLesen(fach) {

    const wert =

      this.tagesziele
        ?.faecher
        ?.[fach]
        ?.lernzeit
        ?.zielMinuten;

    return (

      Number.isInteger(wert) &&
      wert >= 0 &&
      wert <= 60

    ) ? wert : 0;

  },

  fortschrittBerechnen(
    sekunden,
    zielMinuten
  ) {

    if (
      !Number.isFinite(sekunden) ||
      sekunden < 0 ||

      !Number.isInteger(zielMinuten) ||
      zielMinuten < 0 ||
      zielMinuten > 60
    ) {

      throw new Error(
        "Ungültiger Lernzeitfortschritt."
      );

    }

    const zielSekunden =
      zielMinuten * 60;

    const aktiv =
      zielMinuten > 0;

    return {

      zielMinuten,

      zielSekunden,

      aktiv,

      erreicht:

        aktiv &&
        sekunden >= zielSekunden,

      restSekunden:

        aktiv

          ? Math.max(
              0,
              zielSekunden - sekunden
            )

          : 0,

      fortschrittProzent:

        aktiv

          ? Math.min(
              100,
              sekunden / zielSekunden * 100
            )

          : 0

    };

  },

  fachFortschritt(
    fach,
    datum = this.heute(),
    zeitmessung = Zeitmessung
  ) {

    const zeit = this.berechnen(

      fach,

      datum,

      zeitmessung

    );

    const ziel =
      this.zielLesen(fach);

    return {

      ...zeit,

      ...this.fortschrittBerechnen(

        zeit.sekunden,

        ziel

      )

    };

  },

  /* =======================================================
     09 – ZEITFORMATIERUNG
     ======================================================= */

  zeitText(sekunden) {

    const gesamt = Math.max(

      0,

      Math.floor(
        Number(sekunden) || 0
      )

    );

    const stunden =
      Math.floor(gesamt / 3600);

    const minuten =
      Math.floor(gesamt / 60) % 60;

    const rest =
      gesamt % 60;

    if (stunden > 0) {

      return stunden + " h " +
        minuten + " min";

    }

    return minuten + ":" +
      String(rest).padStart(2, "0");

  },

  /* =======================================================
     10 – DIAGNOSE
     ======================================================= */

  normalisierungTesten() {
    return normalisierungTesten();
  },

  serverUebernahmeTesten() {
    return serverUebernahmeTesten();
  },

  revisionskonfliktTesten() {
    return revisionskonfliktTesten();
  },

  status() {

    return {

      version: this.version,

      bereit: this.bereit,

      datum: this.datum,

      serverBloecke:
        this.serverBloecke.size,

      quittierteBloecke:
        this.quittierteBloecke.size,

      mathematik:

        this.fachFortschritt(
          "mathematik"
        )

    };

  }

};

/* =========================================================
   11 – AUTOMATISCHE TESTS
   ========================================================= */

function lernzeitClientTesten() {

  const tests = [];

  const datum = "2026-12-05";

  const gestern = "2026-12-04";

  function pruefen(name, ok) {

    tests.push({

      name,

      ok: Boolean(ok)

    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") +

      name

    );

  }

  // -------------------------------------------------------
  // 11.1 – Isolierte Testobjekte
  // -------------------------------------------------------

  function testobjekt() {

    return {

      ...Lernzeit,

      datum: null,

      tagesziele: null,

      serverBloecke: new Map(),

      quittierteBloecke: new Map(),

      bereit: false

    };

  }

  function lokaleZeit() {

    return {

      zeitbloecke: new Map(),

      bestaetigteZeitbloecke: new Map(),

      warteschlange: new Map()

    };

  }

  function block(
    id,
    sekunden,
    optionen = {}
  ) {

    return {

      datum,

      zeitblockId: id,

      sitzungsId: "TESTSITZUNG",

      fach: "mathematik",

      bereich: "training",

      modus: "tag",

      sekunden,

      status: "vorlaeufig",

      revision: 1,

      ...optionen

    };

  }

  function ziele(
    minuten = 0,
    tag = datum
  ) {

    return {

      version: "1.5.2",

      datum: tag,

      faecher: {

        mathematik: {

          lernzeit: {

            zielMinuten: minuten

          }

        }

      }

    };

  }

  function abgleich(
    bloecke = [],
    tag = datum
  ) {

    return {

      version: "1.5.2",

      datum: tag,

      bloecke

    };

  }

  let test = testobjekt();

  let lokal = lokaleZeit();

  function sekunden(
    fach = "mathematik",
    tag = datum
  ) {

    return test.berechnen(

      fach,

      tag,

      lokal

    ).sekunden;

  }

  // -------------------------------------------------------
  // 11.2 – Serverdaten
  // -------------------------------------------------------

  console.log("===== SERVERDATEN =====");

  pruefen(

    "Ohne Serverdaten nicht vollständig",

    !test.berechnen(
      "mathematik", datum, lokal
    ).vollstaendig

  );

  pruefen(

    "Leere Serverdaten akzeptiert",

    test.serverUebernehmen(
      ziele(),
      abgleich()
    )

  );

  pruefen(

    "Leere Lernzeit ergibt 0 Sekunden",

    sekunden() === 0

  );

  pruefen(

    "Standardziel beträgt 0 Minuten",

    test.zielLesen("mathematik") === 0

  );

  pruefen(

    "Fehlendes Fach hat Standardziel 0",

    test.zielLesen("deutsch") === 0

  );

  pruefen(

    "Alter Server ohne Zusatzdaten akzeptierbar",

    test.serverUebernehmen(
      undefined,
      undefined
    ) === false

  );

  pruefen(

    "Unterschiedliche Datumswerte abgelehnt",

    !test.serverUebernehmen(

      ziele(),

      abgleich([], gestern)

    )

  );

  test.serverUebernehmen(

    ziele(30),

    abgleich([

      block("A", 600, {

        status: "bestaetigt"

      }),

      block("B", 300, {

        modus: "frei"

      })

    ])

  );

  pruefen(

    "Serverlernzeit korrekt geladen",

    sekunden() === 900

  );

  pruefen(

    "Tagestraining korrekt",

    test.berechnen(
      "mathematik", datum, lokal
    ).tagestraining === 600

  );

  pruefen(

    "Freies Üben korrekt",

    test.berechnen(
      "mathematik", datum, lokal
    ).freiesUeben === 300

  );

  pruefen(

    "Bestätigte Zeit korrekt",

    test.berechnen(
      "mathematik", datum, lokal
    ).bestaetigteSekunden === 600

  );

  pruefen(

    "Vorläufige Zeit korrekt",

    test.berechnen(
      "mathematik", datum, lokal
    ).vorlaeufigeSekunden === 300

  );

  // -------------------------------------------------------
  // 11.3 – Doppelte Zeitblöcke
  // -------------------------------------------------------

  console.log("===== ZEITABGLEICH =====");

  lokal.warteschlange.set(

    "B",

    block("B", 300, {

      modus: "frei"

    })

  );

  pruefen(

    "Server und Warteschlange nicht doppelt",

    sekunden() === 900

  );

  lokal.zeitbloecke.set(

    "B",

    block("B", 360, {

      modus: "frei",

      revision: 2

    })

  );

  pruefen(

    "Neueste lokale Revision zählt",

    sekunden() === 960

  );

  lokal.bestaetigteZeitbloecke.set(

    "C",

    block("C", 60, {

      status: "bestaetigt",

      revision: 0

    })

  );

  pruefen(

    "Lokale Sammelblöcke berücksichtigt",

    sekunden() === 1020

  );

  lokal.warteschlange.set(

    "C",

    block("C", 60, {

      status: "bestaetigt"

    })

  );

  pruefen(

    "Sammelblock nicht doppelt gezählt",

    sekunden() === 1020

  );

  lokal.warteschlange.set(

    "D",

    block("D", 120, {

      bereich: "menue"

    })

  );

  pruefen(

    "Menüzeit ausgeschlossen",

    sekunden() === 1020

  );

  lokal.warteschlange.set(

    "E",

    block("E", 120, {

      bereich: "pause"

    })

  );

  pruefen(

    "Pausenzeit ausgeschlossen",

    sekunden() === 1020

  );

  lokal.warteschlange.set(

    "F",

    block("F", 180, {

      fach: "deutsch"

    })

  );

  pruefen(

    "Andere Fächer ausgeschlossen",

    sekunden() === 1020

  );

  pruefen(

    "Andere Fächer separat berechnet",

    sekunden("deutsch") === 180

  );

  // -------------------------------------------------------
  // 11.4 – Inaktivität
  // -------------------------------------------------------

  console.log("===== INAKTIVITÄT =====");

  lokal.warteschlange.set(

    "B",

    block("B", 360, {

      modus: "frei",

      revision: 3,

      status: "verworfen"

    })

  );

  pruefen(

    "Verworfene Zeit vollständig abgezogen",

    sekunden() === 660

  );

  pruefen(

    "Bestätigte Lernzeit bleibt erhalten",

    test.berechnen(

      "mathematik",

      datum,

      lokal

    ).bestaetigteSekunden === 660

  );

  pruefen(

    "Verworfene Zeit nicht vorläufig gezählt",

    test.berechnen(

      "mathematik",

      datum,

      lokal

    ).vorlaeufigeSekunden === 0

  );

  // -------------------------------------------------------
  // 11.5 – Erfolgreiche Speicherung
  // -------------------------------------------------------

  console.log("===== SPEICHERQUITTIERUNG =====");

  test = testobjekt();

  lokal = lokaleZeit();

  test.serverUebernehmen(

    ziele(30),

    abgleich()

  );

  const gespeichert = block(

    "G",

    120,

    {

      status: "bestaetigt"

    }

  );

  lokal.warteschlange.set(

    "G",

    gespeichert

  );

  pruefen(

    "Zeit vor Speicherung sichtbar",

    sekunden() === 120

  );

  test.speicherungBestaetigen(

    [gespeichert],

    datum

  );

  pruefen(

    "Quittierung erzeugt keine Doppelzählung",

    sekunden() === 120

  );

  lokal.warteschlange.clear();

  pruefen(

    "Kein Rücksprung nach Speicherung",

    sekunden() === 120

  );

  test.serverUebernehmen(

    ziele(30),

    abgleich()

  );

  pruefen(

    "Verspäteter Serverstand verliert keine Zeit",

    sekunden() === 120

  );

  pruefen(

    "Quittierter Block bleibt zwischengespeichert",

    test.quittierteBloecke.size === 1

  );

  test.serverUebernehmen(

    ziele(30),

    abgleich([gespeichert])

  );

  pruefen(

    "Serverübernahme ohne Doppelzählung",

    sekunden() === 120

  );

  pruefen(

    "Zwischenspeicher anschließend bereinigt",

    test.quittierteBloecke.size === 0

  );

  // -------------------------------------------------------
  // 11.6 – Verworfene Serverbuchung
  // -------------------------------------------------------

  test = testobjekt();

  lokal = lokaleZeit();

  test.serverUebernehmen(

    ziele(),

    abgleich([

      block("H", 90)

    ])

  );

  const verworfen = block(

    "H",

    90,

    {

      revision: 2,

      status: "verworfen"

    }

  );

  test.speicherungBestaetigen(

    [verworfen],

    datum

  );

  pruefen(

    "Quittierte Verwerfung überschreibt Serverzeit",

    sekunden() === 0

  );

  test.serverUebernehmen(

    ziele(),

    abgleich([

      block("H", 90)

    ])

  );

  pruefen(

    "Alter Serverstand reaktiviert keine Inaktivität",

    sekunden() === 0

  );

  // -------------------------------------------------------
  // 11.7 – Tageswechsel
  // -------------------------------------------------------

  console.log("===== TAGESWECHSEL =====");

  test = testobjekt();

  lokal = lokaleZeit();

  test.serverUebernehmen(

    ziele(30, gestern),

    abgleich([

      block("I", 600, {

        datum: gestern,

        status: "bestaetigt"

      })

    ], gestern)

  );

  pruefen(

    "Vorheriger Tag korrekt",

    sekunden("mathematik", gestern) === 600

  );

  pruefen(

    "Neuer Tag beginnt bei 0",

    sekunden() === 0

  );

  pruefen(

    "Neuer Tag noch nicht vollständig geladen",

    !test.berechnen(

      "mathematik",

      datum,

      lokal

    ).vollstaendig

  );

  lokal.warteschlange.set(

    "J",

    block("J", 15)

  );

  pruefen(

    "Neue lokale Tageszeit zählt sofort",

    sekunden() === 15

  );

  test.serverUebernehmen(

    ziele(30),

    abgleich()

  );

  pruefen(

    "Neuer Serverstand erhält lokale Zeit",

    sekunden() === 15

  );

  // -------------------------------------------------------
  // 11.8 – Lernzeitziel
  // -------------------------------------------------------

  console.log("===== LERNZEITZIELE =====");

  let f = test.fortschrittBerechnen(

    900,

    30

  );

  pruefen(

    "15 von 30 Minuten ergeben 50 Prozent",

    f.fortschrittProzent === 50

  );

  pruefen(

    "Restzeit beträgt 900 Sekunden",

    f.restSekunden === 900

  );

  pruefen(

    "Ziel noch nicht erreicht",

    !f.erreicht

  );

  f = test.fortschrittBerechnen(

    1800,

    30

  );

  pruefen(

    "Ziel exakt erreicht",

    f.erreicht

  );

  pruefen(

    "Zielerreichung ergibt 100 Prozent",

    f.fortschrittProzent === 100

  );

  f = test.fortschrittBerechnen(

    3600,

    30

  );

  pruefen(

    "Fortschrittsbalken auf 100 Prozent begrenzt",

    f.fortschrittProzent === 100

  );

  pruefen(

    "Keine negative Restzeit",

    f.restSekunden === 0

  );

  f = test.fortschrittBerechnen(

    1200,

    0

  );

  pruefen(

    "Null Minuten deaktiviert Ziel",

    !f.aktiv

  );

  pruefen(

    "Deaktiviertes Ziel nicht als erledigt markiert",

    !f.erreicht

  );

  pruefen(

    "Deaktiviertes Ziel ohne Restzeit",

    f.restSekunden === 0

  );

  test.serverUebernehmen(

    ziele(60),

    abgleich()

  );

  pruefen(

    "Geändertes Ziel übernommen",

    test.zielLesen("mathematik") === 60

  );

  pruefen(

    "Zieländerung erhält bisherige Lernzeit",

    sekunden() === 15

  );

  // -------------------------------------------------------
  // 11.9 – Zeitformatierung
  // -------------------------------------------------------

  console.log("===== ZEITFORMATIERUNG =====");

  pruefen(

    "Null Sekunden",

    test.zeitText(0) === "0:00"

  );

  pruefen(

    "Sekunden zweistellig",

    test.zeitText(65) === "1:05"

  );

  pruefen(

    "30 Minuten",

    test.zeitText(1800) === "30:00"

  );

  pruefen(

    "Mehr als eine Stunde",

    test.zeitText(3900) === "1 h 5 min"

  );

  // -------------------------------------------------------
  // 11.10 – Millisekundengenauigkeit
  // -------------------------------------------------------

  test = testobjekt();

  lokal = lokaleZeit();

  test.serverUebernehmen(

    ziele(),

    abgleich([

      block("K", 0.035)

    ])

  );

  lokal.warteschlange.set(

    "L",

    block("L", 0.017)

  );

  pruefen(

    "Millisekunden exakt addiert",

    sekunden() === 0.052

  );

  // -------------------------------------------------------
  // 11.11 – Testergebnis
  // -------------------------------------------------------

  const bestanden = tests.filter(

    test => test.ok

  ).length;

  console.log(

    "================================="

  );

  console.log(

    bestanden + "/" + tests.length +

    " Lernzeit-Client-Tests bestanden."

  );

  console.log(

    "Keine echten Serveranfragen."

  );

  console.log(

    "Keine Tabellendaten verändert."

  );

  return {

    bestanden,

    gesamt: tests.length,

    fehler: tests.filter(

      test => !test.ok

    )

  };

}

/* =========================================================
   12 – AUTOMATISCHE TESTS – API-KOMPATIBILITÄT
   VERSION 1.5.2
   ========================================================= */

function lernzeitApiFormatTesten() {

  const tests = [];

  const datum = "2026-12-05";

  function pruefen(name, ok) {

    tests.push({
      name,
      ok: Boolean(ok)
    });

    console.log(

      (ok ? "OK: " : "FEHLER: ") + name

    );

  }

  // -------------------------------------------------------
  // 12.1 – Isolierte Testumgebung
  // -------------------------------------------------------

  const test = {

    ...Lernzeit,

    datum: null,

    tagesziele: null,

    serverBloecke: new Map(),

    quittierteBloecke: new Map(),

    bereit: false

  };

  const lokal = {

    zeitbloecke: new Map(),

    bestaetigteZeitbloecke: new Map(),

    warteschlange: new Map()

  };

  // -------------------------------------------------------
  // 12.2 – Tatsächliches Serverdatenformat
  // -------------------------------------------------------

  const ziele = {

    version: "1.5.2",

    datum,

    faecher: {

      mathematik: {

        id: "mathematik",

        name: "Mathematik",

        lernzeit: {

          sekunden: 900.125,

          bestaetigteSekunden: 600,

          vorlaeufigeSekunden: 300.125,

          tagestraining: 600,

          freiesUeben: 300.125,

          zielMinuten: 30,

          zielSekunden: 1800,

          aktiv: true,

          erreicht: false

        }

      }

    }

  };

  const abgleich = {

    version: "1.5.2",

    datum,

    bloecke: [

      {

        zeitblockId: "API-A",

        sitzungsId: "TESTSITZUNG",

        fach: "mathematik",

        modus: "tag",

        millisekunden: 600000,

        status: "bestaetigt",

        revision: 5

      },

      {

        zeitblockId: "API-B",

        sitzungsId: "TESTSITZUNG",

        fach: "mathematik",

        modus: "frei",

        millisekunden: 300125,

        status: "vorlaeufig",

        revision: 8

      }

    ]

  };

  function fortschritt() {

    return test.fachFortschritt(

      "mathematik",

      datum,

      lokal

    );

  }

  // -------------------------------------------------------
  // 12.3 – Datenübernahme
  // -------------------------------------------------------

  console.log("===== API-DATENFORMAT =====");

  pruefen(

    "Serverblöcke ohne eigenes Datum akzeptiert",

    test.serverUebernehmen(
      ziele,
      abgleich
    )

  );

  pruefen(

    "Zwei Serverblöcke übernommen",

    test.serverBloecke.size === 2

  );

  pruefen(

    "Datum automatisch ergänzt",

    [...test.serverBloecke.values()]

      .every(b => b.datum === datum)

  );

  pruefen(

    "Originaldaten unverändert",

    abgleich.bloecke.every(

      b => b.datum === undefined

    )

  );

  pruefen(

    "Lernzeit millisekundengenau übernommen",

    fortschritt().sekunden === 900.125

  );

  pruefen(

    "Bestätigte Zeit korrekt",

    fortschritt().bestaetigteSekunden === 600

  );

  pruefen(

    "Vorläufige Zeit korrekt",

    fortschritt().vorlaeufigeSekunden === 300.125

  );

  pruefen(

    "Tagestraining korrekt",

    fortschritt().tagestraining === 600

  );

  pruefen(

    "Freies Üben korrekt",

    fortschritt().freiesUeben === 300.125

  );

  pruefen(

    "Lernzeitziel übernommen",

    fortschritt().zielMinuten === 30

  );

  pruefen(

    "Tagesdaten vollständig",

    fortschritt().vollstaendig

  );

  // -------------------------------------------------------
  // 12.4 – Abweichende Datumsangaben
  // -------------------------------------------------------

  console.log("===== DATUMSPRÜFUNG =====");

  pruefen(

    "Explizites korrektes Datum akzeptiert",

    test.serverUebernehmen(

      ziele,

      {

        ...abgleich,

        bloecke: abgleich.bloecke.map(

          b => ({ ...b, datum })

        )

      }

    )

  );

  let abgelehnt = false;

  try {

    test.serverUebernehmen(

      ziele,

      {

        ...abgleich,

        bloecke: [

          {

            ...abgleich.bloecke[0],

            datum: "2026-12-04"

          }

        ]

      }

    );

  } catch (fehler) {

    abgelehnt = true;

  }

  pruefen(

    "Falsches Blockdatum abgelehnt",

    abgelehnt

  );

  pruefen(

    "Bisherige Lernzeit nach Fehler erhalten",

    fortschritt().sekunden === 900.125

  );

  // -------------------------------------------------------
  // 12.5 – Lokaler Revisionsabgleich
  // -------------------------------------------------------

  console.log("===== REVISIONEN =====");

  lokal.warteschlange.set(

    "API-B",

    {

      ...abgleich.bloecke[1],

      datum,

      bereich: "training"

    }

  );

  pruefen(

    "Identische Revision nicht doppelt gezählt",

    fortschritt().sekunden === 900.125

  );

  lokal.warteschlange.set(

    "API-B",

    {

      ...abgleich.bloecke[1],

      datum,

      bereich: "training",

      millisekunden: 360125,

      revision: 9

    }

  );

  pruefen(

    "Neuere lokale Revision übernommen",

    fortschritt().sekunden === 960.125

  );

  lokal.warteschlange.set(

    "API-B",

    {

      ...abgleich.bloecke[1],

      datum,

      bereich: "training",

      millisekunden: 360125,

      revision: 10,

      status: "verworfen"

    }

  );

  pruefen(

    "Verworfene Zeit vollständig abgezogen",

    fortschritt().sekunden === 600

  );

  // -------------------------------------------------------
  // 12.6 – Verworfene Serverbuchungen
  // -------------------------------------------------------

  console.log("===== VERWORFENE BUCHUNGEN =====");

  lokal.warteschlange.clear();

  const abgleichNeu = {

    ...abgleich,

    bloecke: [

      abgleich.bloecke[0],

      {

        ...abgleich.bloecke[1],

        millisekunden: 0,

        revision: 10,

        status: "verworfen"

      }

    ]

  };

  pruefen(

    "Verworfener Serverblock akzeptiert",

    test.serverUebernehmen(

      ziele,

      abgleichNeu

    )

  );

  pruefen(

    "Verworfener Serverblock zählt nicht",

    fortschritt().sekunden === 600

  );

  lokal.warteschlange.set(

    "API-B",

    {

      ...abgleich.bloecke[1],

      datum,

      bereich: "training",

      revision: 9

    }

  );

  pruefen(

    "Alte Revision reaktiviert keine Lernzeit",

    fortschritt().sekunden === 600

  );

  pruefen(

    "Verworfene Serverrevision bleibt erhalten",

    test.serverBloecke.get("API-B")

      ?.revision === 10

  );

  // -------------------------------------------------------
  // 12.7 – Testergebnis
  // -------------------------------------------------------

  const bestanden = tests.filter(

    t => t.ok

  ).length;

  console.log(

    "================================="

  );

  console.log(

    bestanden + "/" + tests.length +

    " API-Format-Tests bestanden."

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

}

/* =========================================================
   13 – AUTOMATISCHE NORMALISIERUNGSTESTS
   ========================================================= */

function normalisierungTesten() {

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

    function erwartetFehler(name, funktion) {

      pruefen(name, () => {

        try {

          funktion();

          return false;

        } catch (e) {

          return true;

        }

      });

    }

    /* =====================================
       13.1 – ISOLIERTE TESTUMGEBUNG
       ===================================== */

    const test = {

      ...Lernzeit,

      datum: null,

      tagesziele: null,

      serverBloecke: new Map(),

      quittierteBloecke: new Map(),

      bereit: false

    };

    const datum = "2026-12-05";

    const basis = {

      datum,

      zeitblockId: "NORMALISIERUNG-A",

      sitzungsId: "TESTSITZUNG",

      fach: "mathematik",

      modus: "frei",

      bereich: "training",

      status: "vorlaeufig",

      revision: 9,

      millisekunden: 45125

    };

    const lokalVerworfen = {

      ...basis,

      status: "verworfen",

      revision: 10

    };

    const serverVerworfen = {

      ...lokalVerworfen,

      millisekunden: 0

    };

    const original = JSON.stringify(

      lokalVerworfen

    );

    /* =====================================
       13.2 – NORMALISIERUNG
       ===================================== */

    console.log("===== NORMALISIERUNG =====");

    pruefen(

      "Vorläufige Dauer unverändert",

      () =>

        test.blockNormalisieren(basis)

          .millisekunden === 45125

    );

    pruefen(

      "Bestätigte Dauer unverändert",

      () =>

        test.blockNormalisieren({

          ...basis,

          status: "bestaetigt"

        }).millisekunden === 45125

    );

    pruefen(

      "Lokal verworfene Dauer ergibt null",

      () =>

        test.blockNormalisieren(

          lokalVerworfen

        ).millisekunden === 0

    );

    pruefen(

      "Serverseitig verworfene Dauer bleibt null",

      () =>

        test.blockNormalisieren(

          serverVerworfen

        ).millisekunden === 0

    );

    pruefen(

      "Lokaler und serverseitiger Block identisch",

      () =>

        JSON.stringify(

          test.blockNormalisieren(

            lokalVerworfen

          )

        ) ===

        JSON.stringify(

          test.blockNormalisieren(

            serverVerworfen

          )

        )

    );

    pruefen(

      "Sekunden korrekt in Millisekunden umgerechnet",

      () =>

        test.blockNormalisieren({

          ...basis,

          millisekunden: undefined,

          sekunden: 45.125

        }).millisekunden === 45125

    );

    pruefen(

      "Verworfene Sekunden ebenfalls normalisiert",

      () =>

        test.blockNormalisieren({

          ...lokalVerworfen,

          millisekunden: undefined,

          sekunden: 45.125

        }).millisekunden === 0

    );

    pruefen(

      "Revision bleibt erhalten",

      () =>

        test.blockNormalisieren(

          lokalVerworfen

        ).revision === 10

    );

    pruefen(

      "Status bleibt erhalten",

      () =>

        test.blockNormalisieren(

          lokalVerworfen

        ).status === "verworfen"

    );

    pruefen(

      "Zeitblock-ID bleibt erhalten",

      () =>

        test.blockNormalisieren(

          lokalVerworfen

        ).zeitblockId === basis.zeitblockId

    );

    pruefen(

      "Originaldaten unverändert",

      () =>

        JSON.stringify(lokalVerworfen) ===

        original

    );

    /* =====================================
       13.3 – REVISIONSABGLEICH
       ===================================== */

    console.log("===== REVISIONSABGLEICH =====");

    pruefen(

      "Server zuerst und lokale Verwerfung danach",

      () => {

        const index = new Map();

        test.blockEinfuegen(

          index,

          serverVerworfen

        );

        test.blockEinfuegen(

          index,

          lokalVerworfen

        );

        return (

          index.size === 1 &&

          index.get(basis.zeitblockId)

            ?.millisekunden === 0

        );

      }

    );

    pruefen(

      "Lokale Verwerfung zuerst und Server danach",

      () => {

        const index = new Map();

        test.blockEinfuegen(

          index,

          lokalVerworfen

        );

        test.blockEinfuegen(

          index,

          serverVerworfen

        );

        return (

          index.size === 1 &&

          index.get(basis.zeitblockId)

            ?.millisekunden === 0

        );

      }

    );

    pruefen(

      "Neuere Verwerfung ersetzt vorläufige Zeit",

      () => {

        const index = new Map();

        test.blockEinfuegen(index, basis);

        test.blockEinfuegen(

          index,

          lokalVerworfen

        );

        const block = index.get(

          basis.zeitblockId

        );

        return (

          block?.status === "verworfen" &&

          block?.revision === 10 &&

          block?.millisekunden === 0

        );

      }

    );

    pruefen(

      "Alte Revision reaktiviert keine Lernzeit",

      () => {

        const index = new Map();

        test.blockEinfuegen(

          index,

          serverVerworfen

        );

        test.blockEinfuegen(index, basis);

        return (

          index.get(basis.zeitblockId)

            ?.millisekunden === 0 &&

          index.get(basis.zeitblockId)

            ?.revision === 10

        );

      }

    );

    erwartetFehler(

      "Echter Dauerkonflikt weiterhin erkannt",

      () => {

        const index = new Map();

        test.blockEinfuegen(index, basis);

        test.blockEinfuegen(index, {

          ...basis,

          millisekunden: 50000

        });

      }

    );

    erwartetFehler(

      "Echter Statuskonflikt weiterhin erkannt",

      () => {

        const index = new Map();

        test.blockEinfuegen(index, basis);

        test.blockEinfuegen(index, {

          ...basis,

          status: "bestaetigt"

        });

      }

    );

    /* =====================================
       13.4 – VALIDIERUNG
       ===================================== */

    console.log("===== VALIDIERUNG =====");

    erwartetFehler(

      "Negative verworfene Dauer abgelehnt",

      () => test.blockNormalisieren({

        ...lokalVerworfen,

        millisekunden: -1

      })

    );

    erwartetFehler(

      "Unendliche verworfene Dauer abgelehnt",

      () => test.blockNormalisieren({

        ...lokalVerworfen,

        millisekunden: Infinity

      })

    );

    erwartetFehler(

      "Ungültige Revision abgelehnt",

      () => test.blockNormalisieren({

        ...lokalVerworfen,

        revision: -1

      })

    );

    erwartetFehler(

      "Ungültiger Status abgelehnt",

      () => test.blockNormalisieren({

        ...basis,

        status: "unbekannt"

      })

    );

    erwartetFehler(

      "Fehlende Dauer abgelehnt",

      () => test.blockNormalisieren({

        ...lokalVerworfen,

        millisekunden: undefined

      })

    );

    /* =====================================
       13.5 – TESTERGEBNIS
       ===================================== */

    const bestanden = tests.filter(

      t => t.ok

    ).length;

    console.log("=================================");

    console.log(

      bestanden + "/" + tests.length +

      " Normalisierungs-Tests bestanden."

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

  }

/* =========================================================
   14 – AUTOMATISCHE SERVERÜBERNAHME-TESTS
   ========================================================= */

function serverUebernahmeTesten() {

    const tests = [];

    function pruefen(name, funktion) {

      let ok = false;

      let fehler = "";

      try {

        ok = Boolean(funktion());

      } catch (e) {

        fehler = e.message;

      }

      tests.push({ name, ok, fehler });

      console.log(

        (ok ? "OK: " : "FEHLER: ") +

        name +

        (fehler ? " – " + fehler : "")

      );

    }

    /* =====================================
       ISOLIERTE TESTUMGEBUNG
       ===================================== */

    const datum = "2026-12-05";

    const morgen = "2026-12-06";

    const gestern = "2026-12-04";

    function umgebung() {

      return {

        ...Lernzeit,

        datum: null,

        tagesziele: null,

        serverBloecke: new Map(),

        quittierteBloecke: new Map(),

        bereit: false

      };

    }

    function block(optionen = {}) {

      return {

        datum,

        zeitblockId: "SERVER-A",

        sitzungsId: "TESTSITZUNG",

        fach: "mathematik",

        modus: "frei",

        bereich: "training",

        status: "vorlaeufig",

        revision: 5,

        millisekunden: 60000,

        ...optionen

      };

    }

    function laden(
      test,
      bloecke = [],
      tag = datum,
      minuten = 30
    ) {

      return test.serverUebernehmen(

        {

          version: "1.5.2",

          datum: tag,

          faecher: {

            mathematik: {

              lernzeit: {

                zielMinuten: minuten

              }

            }

          }

        },

        {

          version: "1.5.2",

          datum: tag,

          bloecke

        }

      );

    }

    function sekunden(test, tag = datum) {

      return test.berechnen(

        "mathematik",

        tag,

        {

          zeitbloecke: new Map(),

          bestaetigteZeitbloecke: new Map(),

          warteschlange: new Map()

        }

      ).sekunden;

    }

    /* =====================================
       14.1 – VERSPÄTETE SERVERANTWORTEN
       ===================================== */

    console.log(
      "===== VERSPÄTETE SERVERANTWORTEN ====="
    );

    pruefen(

      "Bekannter Serverblock bleibt erhalten",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        laden(test, []);

        return sekunden(test) === 60;

      }

    );

    pruefen(

      "Ältere Revision überschreibt keine neuere",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            revision: 6,

            millisekunden: 90000

          })

        ]);

        laden(test, [block()]);

        return sekunden(test) === 90;

      }

    );

    pruefen(

      "Neuere vorläufige Revision übernommen",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        laden(test, [

          block({

            revision: 6,

            millisekunden: 90000

          })

        ]);

        return sekunden(test) === 90;

      }

    );

    pruefen(

      "Neue Server-ID ergänzt bisherigen Bestand",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        laden(test, [

          block({

            zeitblockId: "SERVER-B"

          })

        ]);

        return (

          test.serverBloecke.size === 2 &&

          sekunden(test) === 120

        );

      }

    );

    pruefen(

      "Identische Antwort zählt nicht doppelt",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        laden(test, [block()]);

        return sekunden(test) === 60;

      }

    );

    pruefen(

      "Verworfene Zeit bleibt verworfen",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            revision: 6,

            status: "verworfen"

          })

        ]);

        laden(test, [block()]);

        return sekunden(test) === 0;

      }

    );

    /* =====================================
       14.2 – ENDGÜLTIGE SERVERBUCHUNGEN
       ===================================== */

    console.log(
      "===== ENDGÜLTIGE SERVERBUCHUNGEN ====="
    );

    pruefen(

      "Bestätigter Serverblock bleibt verbindlich",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            status: "bestaetigt"

          })

        ]);

        test.speicherungBestaetigen([

          block({

            revision: 6,

            status: "verworfen"

          })

        ], datum);

        laden(test, [

          block({

            status: "bestaetigt"

          })

        ]);

        return (

          sekunden(test) === 60 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Verworfener Serverblock bleibt verbindlich",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            status: "verworfen"

          })

        ]);

        test.speicherungBestaetigen([

          block({

            revision: 6,

            status: "bestaetigt"

          })

        ], datum);

        laden(test, [

          block({

            status: "verworfen"

          })

        ]);

        return (

          sekunden(test) === 0 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Endgültiger Serverstatus mit gleicher Revision",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen([

          block({

            status: "verworfen"

          })

        ], datum);

        laden(test, [

          block({

            status: "bestaetigt"

          })

        ]);

        return (

          sekunden(test) === 60 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Endgültiger Serverblock nicht überschrieben",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            status: "bestaetigt"

          })

        ]);

        laden(test, [

          block({

            revision: 6,

            status: "verworfen"

          })

        ]);

        return sekunden(test) === 60;

      }

    );

    /* =====================================
       14.3 – QUITTIERTE BUCHUNGEN
       ===================================== */

    console.log(
      "===== QUITTIERTE BUCHUNGEN ====="
    );

    pruefen(

      "Fehlende Serverbuchung bleibt quittiert",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        laden(test, []);

        return (

          sekunden(test) === 60 &&

          test.quittierteBloecke.size === 1

        );

      }

    );

    pruefen(

      "Neuere Quittierung bleibt erhalten",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen([

          block({

            revision: 6,

            millisekunden: 90000

          })

        ], datum);

        laden(test, [block()]);

        return (

          sekunden(test) === 90 &&

          test.quittierteBloecke.size === 1

        );

      }

    );

    pruefen(

      "Gleiche Serverrevision bereinigt Quittierung",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        laden(test, [block()]);

        return (

          sekunden(test) === 60 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Neuere Serverrevision bereinigt Quittierung",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        laden(test, [

          block({

            revision: 6,

            millisekunden: 90000

          })

        ]);

        return (

          sekunden(test) === 90 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    pruefen(

      "Bereinigte Quittierung geht nicht verloren",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        laden(test, [block()]);

        laden(test, []);

        return (

          sekunden(test) === 60 &&

          test.quittierteBloecke.size === 0

        );

      }

    );

    /* =====================================
       14.4 – TAGESWECHSEL
       ===================================== */

    console.log("===== TAGESWECHSEL =====");

    pruefen(

      "Neuer Tag beginnt ohne alte Serverblöcke",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        laden(test, [], morgen);

        return (

          test.serverBloecke.size === 0 &&

          sekunden(test, morgen) === 0

        );

      }

    );

    pruefen(

      "Alte Quittierungen werden entfernt",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        laden(test, [], morgen);

        return test.quittierteBloecke.size === 0;

      }

    );

    pruefen(

      "Verspäteter Vortag wird abgelehnt",

      () => {

        const test = umgebung();

        laden(test, []);

        return (

          laden(test, [], gestern) === false &&

          test.datum === datum

        );

      }

    );

    pruefen(

      "Neue Tagesdaten werden nicht zurückgesetzt",

      () => {

        const test = umgebung();

        laden(test, [

          block({

            datum: morgen

          })

        ], morgen);

        laden(test, [block()], datum);

        return (

          test.datum === morgen &&

          sekunden(test, morgen) === 60

        );

      }

    );

    /* =====================================
       14.5 – VALIDIERUNG UND DATENINTEGRITÄT
       ===================================== */

    console.log(
      "===== VALIDIERUNG UND DATENINTEGRITÄT ====="
    );

    pruefen(

      "Fehlerhafte Antwort verändert Bestand nicht",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        try {

          laden(test, [

            block({

              zeitblockId: "SERVER-B"

            }),

            block({

              datum: gestern

            })

          ]);

          return false;

        } catch (e) {

          return (

            test.serverBloecke.size === 1 &&

            sekunden(test) === 60

          );

        }

      }

    );

    pruefen(

      "Echter Revisionskonflikt bleibt erkennbar",

      () => {

        const test = umgebung();

        laden(test, [block()]);

        try {

          laden(test, [

            block({

              millisekunden: 90000

            })

          ]);

          return false;

        } catch (e) {

          return sekunden(test) === 60;

        }

      }

    );

    pruefen(

      "Geändertes Lernzeitziel übernommen",

      () => {

        const test = umgebung();

        laden(test, [block()], datum, 30);

        laden(test, [], datum, 20);

        return (

          test.zielLesen("mathematik") === 20 &&

          sekunden(test) === 60

        );

      }

    );

    pruefen(

      "Serverantwort bleibt unverändert",

      () => {

        const test = umgebung();

        const daten = [block()];

        const vorher = JSON.stringify(daten);

        laden(test, daten);

        return JSON.stringify(daten) === vorher;

      }

    );

    pruefen(

      "Fehlerhafte Antwort bereinigt keine Quittierung",

      () => {

        const test = umgebung();

        test.speicherungBestaetigen(

          [block()],

          datum

        );

        try {

          laden(test, [

            block(),

            block({

              datum: gestern

            })

          ]);

          return false;

        } catch (e) {

          return (

            test.quittierteBloecke.size === 1 &&

            sekunden(test) === 60

          );

        }

      }

    );

    /* =====================================
       14.6 – TESTERGEBNIS
       ===================================== */

    const bestanden = tests.filter(

      t => t.ok

    ).length;

    console.log("=================================");

    console.log(

      bestanden + "/" + tests.length +

      " Serverübernahme-Tests bestanden."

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

  }

/* =========================================================
   15 – AUTOMATISCHE REVISIONSKONFLIKT-TESTS
   VERSION 1.5.2
   ========================================================= */

function revisionskonfliktTesten() {

  const tests = [];
  const datum = "2026-12-05";

  function pruefen(name, fn) {

    let ok = false;
    let fehler = "";

    try {
      ok = Boolean(fn());
    } catch (e) {
      fehler = e.message;
    }

    tests.push({ name, ok, fehler });

    console.log(
      (ok ? "OK: " : "FEHLER: ") +
      name +
      (fehler ? " – " + fehler : "")
    );

  }

  function erwartetFehler(fn) {
    try {
      fn();
      return false;
    } catch (e) {
      return true;
    }
  }

  function block(o = {}) {

    return {
      datum,
      zeitblockId: "REVISION-A",
      sitzungsId: "TESTSITZUNG",
      fach: "mathematik",
      modus: "frei",
      bereich: "training",
      status: "bestaetigt",
      revision: 1,
      millisekunden: 60000,
      ...o
    };

  }

  function umgebung(server = block()) {

    const test = {
      ...Lernzeit,
      datum,
      bereit: true,
      tagesziele: null,
      serverBloecke: new Map(),
      quittierteBloecke: new Map()
    };

    const lokal = {
      zeitbloecke: new Map(),
      bestaetigteZeitbloecke: new Map(),
      warteschlange: new Map()
    };

    if (server) {
      test.blockEinfuegen(
        test.serverBloecke,
        server
      );
    }

    return {
      test,
      lokal,
      sekunden: () =>
        test.berechnen(
          "mathematik",
          datum,
          lokal
        ).sekunden
    };

  }

  /* -------------------------------------------------------
     15.1 – Endgültige Serverbuchungen
     ------------------------------------------------------- */

  console.log("===== SERVERPRIORITÄT =====");

  pruefen(
    "Gleiche Revision mit lokaler Verwerfung",
    () => {
      const u = umgebung();
      u.test.speicherungBestaetigen([
        block({ status: "verworfen" })
      ], datum);
      return u.sekunden() === 60;
    }
  );

  pruefen(
    "Widersprüchliche Quittierung nicht gespeichert",
    () => {
      const u = umgebung();
      u.test.speicherungBestaetigen([
        block({ status: "verworfen" })
      ], datum);
      return u.test.quittierteBloecke.size === 0;
    }
  );

  pruefen(
    "Neuere Verwerfung überschreibt Server nicht",
    () => {
      const u = umgebung();
      u.test.speicherungBestaetigen([
        block({
          revision: 2,
          status: "verworfen"
        })
      ], datum);
      return u.sekunden() === 60;
    }
  );

  pruefen(
    "Verworfener Serverblock bleibt bei null",
    () => {
      const u = umgebung(
        block({ status: "verworfen" })
      );
      u.test.speicherungBestaetigen(
        [block()], datum
      );
      return u.sekunden() === 0;
    }
  );

  pruefen(
    "Lokale Warteschlange überschreibt Server nicht",
    () => {
      const u = umgebung();
      u.lokal.warteschlange.set(
        "REVISION-A",
        block({ status: "verworfen" })
      );
      return u.sekunden() === 60;
    }
  );

  pruefen(
    "Lokaler Sammelblock überschreibt Server nicht",
    () => {
      const u = umgebung();
      u.lokal.bestaetigteZeitbloecke.set(
        "REVISION-A",
        block({ millisekunden: 90000 })
      );
      return u.sekunden() === 60;
    }
  );

  pruefen(
    "Alte widersprüchliche Quittierung ignoriert",
    () => {
      const u = umgebung();
      u.test.blockEinfuegen(
        u.test.quittierteBloecke,
        block({ status: "verworfen" })
      );
      return u.sekunden() === 60;
    }
  );

  pruefen(
    "Identische endgültige Buchung zählt einmal",
    () => {
      const u = umgebung();
      u.lokal.warteschlange.set(
        "REVISION-A",
        block()
      );
      return u.sekunden() === 60;
    }
  );

  /* -------------------------------------------------------
     15.2 – Vorläufige Buchungen
     ------------------------------------------------------- */

  console.log("===== VORLÄUFIGE BUCHUNGEN =====");

  pruefen(
    "Neuere vorläufige Revision bleibt zulässig",
    () => {
      const u = umgebung(
        block({ status: "vorlaeufig" })
      );
      u.test.speicherungBestaetigen([
        block({
          status: "vorlaeufig",
          revision: 2,
          millisekunden: 90000
        })
      ], datum);
      return u.sekunden() === 90;
    }
  );

  pruefen(
    "Vorläufige Zeit darf verworfen werden",
    () => {
      const u = umgebung(
        block({ status: "vorlaeufig" })
      );
      u.test.speicherungBestaetigen([
        block({
          status: "verworfen",
          revision: 2
        })
      ], datum);
      return u.sekunden() === 0;
    }
  );

  pruefen(
    "Neue lokale Buchung bleibt sichtbar",
    () => {
      const u = umgebung(null);
      u.lokal.warteschlange.set(
        "REVISION-A",
        block()
      );
      return u.sekunden() === 60;
    }
  );

  /* -------------------------------------------------------
     15.3 – Datenintegrität
     ------------------------------------------------------- */

  console.log("===== DATENINTEGRITÄT =====");

  pruefen(
    "Widersprüchliche Sitzungs-ID erkannt",
    () => {
      const u = umgebung();
      return erwartetFehler(() =>
        u.test.speicherungBestaetigen([
          block({ sitzungsId: "ANDERE" })
        ], datum)
      );
    }
  );

  pruefen(
    "Widersprüchlicher Modus erkannt",
    () => {
      const u = umgebung();
      return erwartetFehler(() =>
        u.test.speicherungBestaetigen([
          block({ modus: "tag" })
        ], datum)
      );
    }
  );

  pruefen(
    "Widersprüchliches Fach erkannt",
    () => {
      const u = umgebung();
      return erwartetFehler(() =>
        u.test.speicherungBestaetigen([
          block({ fach: "deutsch" })
        ], datum)
      );
    }
  );

  pruefen(
    "Ungültige Dauer weiterhin abgelehnt",
    () => {
      const u = umgebung();
      return erwartetFehler(() =>
        u.test.speicherungBestaetigen([
          block({ millisekunden: -1 })
        ], datum)
      );
    }
  );

  pruefen(
    "Echter Dauerkonflikt weiterhin erkannt",
    () => {
      const u = umgebung(null);
      const index = new Map();

      u.test.blockEinfuegen(index, block());

      return erwartetFehler(() =>
        u.test.blockEinfuegen(
          index,
          block({ millisekunden: 90000 })
        )
      );
    }
  );

  pruefen(
    "Echter Statuskonflikt weiterhin erkannt",
    () => {
      const u = umgebung(null);
      const index = new Map();

      u.test.blockEinfuegen(index, block());

      return erwartetFehler(() =>
        u.test.blockEinfuegen(
          index,
          block({ status: "verworfen" })
        )
      );
    }
  );

  pruefen(
    "Serverbuchung bleibt unverändert",
    () => {
      const u = umgebung();

      const vorher = JSON.stringify(
        [...u.test.serverBloecke.values()]
      );

      u.test.speicherungBestaetigen([
        block({ status: "verworfen" })
      ], datum);

      return vorher === JSON.stringify(
        [...u.test.serverBloecke.values()]
      );
    }
  );

  /* -------------------------------------------------------
     15.4 – Testergebnis
     ------------------------------------------------------- */

  const bestanden =
    tests.filter(t => t.ok).length;

  console.log(
    bestanden + "/" + tests.length +
    " Revisionskonflikt-Tests bestanden."
  );

  return {
    bestanden,
    gesamt: tests.length,
    fehler: tests.filter(t => !t.ok)
  };

}

/* =========================================================
   ENDE – LERNZEIT VERSION 1.5.2
   ========================================================= */
