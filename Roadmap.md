# Lerntrainer – Roadmap

**Stand: 13.12.2026**

Priorisiert nach tatsächlicher Arbeitsreihenfolge. Offene Aufgaben stehen zuerst, abgeschlossene Arbeiten separat am Ende.

Versionen: PROD-Frontend 1.7.4 mit UI-Korrekturen · DEV 1.8.0 · DEV-Backend 1.5.2.

## 1. Höchste Priorität – Stabilisierung und Backend (ab 14.12.2026)

1. DEV SERVER: automatischen Archivierungslauf prüfen (Grenzdatum 14.12.2026, keine offene Bereinigung, keine doppelten Archiveinträge).
2. NutzungszeitArchiv und Nutzungszeit kontrollieren; historische Gesamtnutzungszeit ohne Verlust, Goldkonto vor neuen Aufgaben 65 Gold, Tageswechsel und Tagesfortschritt prüfen.
3. Neue Trainingsaufgaben lösen und automatische Auswertung nach dem Fünf-Minuten-Trigger prüfen.
4. Erst danach Backend-Codebereinigung (Teil 4.1 Formatierung, 4.2 Redundanzen, 4.3 Performance) anhand des hochgeladenen DEV-Backend-ZIP beginnen.

- [ ] Automatische Archivierung und Tageswechsel erfolgreich bestätigen.
- [ ] Backend-Codebereinigung: Formatierung, Versionskommentare, Redundanzen, Tabellenzugriffe und Performance.
- [ ] DEV LOCAL / DEV SERVER Funktionstests, PROD-Übernahme und kurzer PROD-Test.
- [ ] Vollständige Datensicherung und Rückkehrmöglichkeit sicherstellen.

## 2. Offizieller Start für Jonas – PROD zurücksetzen und freigeben

- [ ] Produktivdaten vor dem Zurücksetzen vollständig sichern.
- [ ] Umfang des Resets gemeinsam festlegen: bisherige Test- und Lerndaten, Statistiken, Goldkonto, Tagesfortschritt und Nutzungszeit einschließlich Archiv; Einstellungen und Zugangsschlüssel gezielt erhalten, sofern vereinbart.
- [ ] Reset zunächst im DEV testen; anschließend PROD kontrolliert zurücksetzen.
- [ ] Leeren Ausgangsstand und korrekte Einstellungen kontrollieren.
- [ ] PROD offiziell für Jonas freigeben und Startdatum dokumentieren. Ab diesem Zeitpunkt beginnt seine offizielle Lernhistorie.

## 3. Erste große Erweiterung nach offizieller Freigabe

- [ ] GitHub-Ordnerstruktur im DEV einführen: CSS, JS-Kern, Fächer, Elternzentrale, Bilder, Dokumentation; DEV-spezifische Dateien separat.
- [ ] Bestehende URLs erhalten, Dateiverweise anpassen und alte Dateien bei PROD-Übernahme gezielt entfernen.
- [ ] Mathematik modularisieren: zentrale mathe.js, separate Module für die fünf bestehenden Rechenarten; gemeinsame Logik wiederverwenden.
- [ ] Regressionstests aller bisherigen Funktionen vor Einführung neuer Aufgabenarten.
- [ ] Platzhalteraufgaben: eigener Hauptschalter; Addition, Subtraktion, Multiplikation, Division und Division mit Rest unabhängig von normalen Rechenarten auswählbar; Positionen einschließlich Ergebnis und Rest konfigurierbar; nur eindeutige Lösungen.
- [ ] Runden: eigener Hauptschalter; Zehner, Hunderter und Tausender einzeln auswählbar; eigener Zahlenraum und Schwierigkeit; Auf- und Abrunden, Grenzfälle und bereits gerundete Zahlen (z. B. 1.447 auf Hunderter = 1.400).
- [ ] Beide neuen Aufgabenarten zunächst deaktiviert ausliefern; Untereinstellungen beim Deaktivieren erhalten.
- [ ] Vollständige Integration in Tagestraining, freies Training, Statistik, Wiederholung, Gold und Lernzeit sowie DEV LOCAL und DEV SERVER.
- [ ] Erste große DEV-zu-PROD-Freigabe nach Jonas’ offizieller Freigabe: vollständiges Updatepaket, möglichst ein GitHub-Commit, keine manuellen Quellcodeänderungen, keine DEV-Dateien in PROD, keine Datenverluste, keine Tablet-Änderungen; kurzer PROD-Test und Rückkehrmöglichkeit.

## 4. Weitere geplante Erweiterungen – Reihenfolge als Vorschlag

### 4.1 Elternzentrale und Demo-Modus

- [ ] Demo als vierter Reiter neben Statistik, Schwächen und Einstellungen.
- [ ] Demo-Aufgaben- und Lernzeitziele einstellbar machen.
- [ ] Tagesmission und freies Üben im Demo-Modus ohne Speicherung in echten Lerndaten.

### 4.2 Belohnungssystem und Goldkonto

- [ ] Goldbelohnungen in Belohnungssystem umbenennen; aufklappbare Unterbereiche.
- [ ] Manuelle Goldbuchungen und konfigurierbare Belohnungen.
- [ ] Rangnamen, Goldgrenzen und zusätzliche Ränge konfigurierbar machen.
- [ ] Gemeinsames fachübergreifendes Goldkonto; später Goldshop.

### 4.3 Statistik und Lernfortschritt

- [ ] Langzeitstatistik, Gesamtlernzeit und Schwächenauswertung.
- [ ] Erfolgsanzeigen für Tagesziele, Bonus, Lernzeit und Rangfortschritt.

### 4.4 Noch offene Darstellungsprüfung

- [ ] Einheitliche Fachkacheln mit statischen Vorschau-Tageszielen auf Fire HD prüfen (1.5.4).

## 5. Dauerhafte Freigaberegeln

- [ ] Vor jeder PROD-Freigabe aktuelle Sicherung, vollständiges Updatepaket und Rückkehrmöglichkeit sicherstellen.
- DEV LOCAL → DEV SERVER → Freigabe → PROD; keine DEV-Dateien in PROD.
- Bestehende URLs, Einstellungen und offizielle Lerndaten bei regulären Updates erhalten.
- Roadmap nach abgeschlossenen Arbeitsschritten aktualisieren.

## 6. Langfristige Erweiterungen

- [ ] Automatische Bildschirmgrößenanpassung.
  - Verfügbare Bildschirmbreite und -höhe automatisch berücksichtigen; Hoch- und Querformat.
  - Rechenaufgabe, Eingabefelder, Zahlenblock und Überprüfen ohne Scrollen auf unterstützten Geräten; Training beenden sichtbar halten.
  - Statistik und Fortschrittsanzeigen kompakt anpassen; Tablet-Optik möglichst erhalten.
  - Startseite, Trainingsübersicht, freies Üben und Tagestraining einschließlich Division mit Rest auf iPhone und Fire HD 10 testen.
- [ ] Automatische Schwierigkeitsanpassung.
- [ ] Auswählbare Designs und designunabhängige Erfolgsanzeigen.
- [ ] Manuelle Rangliste.
- [ ] Lernfunktionen Deutsch, Englisch und HSU.
- [ ] Weitergehende geräteübergreifende Optimierung.
- [ ] PROD-Paketerstellung automatisieren.

## 7. Abgeschlossene Arbeiten

### 7.1 Frontend und bisheriger Produktivbetrieb

- [x] Startbanner mit Schriftzug und Originalproportionen (vom Nutzer bestätigt).
- [x] Startbildschirm auf 85 % umgestellt (Tablet-Hochformat; Gerätetest offen).
- [x] Darstellung mit 85 % akzeptiert; Versionsanzeige bleibt unter dem scrollbaren Inhalt.
- [x] Vier Fachkacheln und Platzhaltermenüs auf Fire HD testen (vom Nutzer bestätigt).
- [x] Feinschliff Trainings- und Nebenansichten bis 1.7.4.
- [x] Frontend-Codebereinigung im DEV: Infrastruktur, Lerntrainer und Elternzentrale; Funktionstests erfolgreich.
- [x] Bisheriger Produktivbetrieb ermöglicht; offizielle Freigabe nach Reset steht noch aus.

### 7.2 Sicherheit und DEV

- [x] Produktiv- und Entwicklungsumgebung trennen: DEV LOCAL, DEV SERVER und PROD.
- [x] Unabhängige Tests ohne echte Lerndaten; laufenden Lernbetrieb erhalten.
- [x] Getrennte Google Sheets, Apps-Script-Projekte und Zugangsschlüssel; Produktionsdaten unverändert bei DEV-Tests.
- [x] Sicherung des stabilen Ausgangsstands 1.7.4 (Frontend, Backend, Google Sheets).
- [x] DEV-Start standardmäßig LOCAL; Moduswechsel und Lerntrainer-Button; orange LOCAL, grün SERVER.
- [x] DEV-Archivierung: 36/36 Logiktests, Trockenlauf, manuelle Archivierung und Wiederanlauf ohne doppelte Archivdaten; automatische Auswertung alle fünf Minuten getestet.

### 7.3 Elternzentrale

- [x] Fachverwaltung: Sichtbarkeit und Anzeigereihenfolge über gemeinsame Einstellungen.
  - [x] Drag & Drop per Maus und Touch; große Anzeigen-/Ausblenden-Schaltflächen.
  - [x] Zentrale Speicherung und Übernahme im Lerntrainer; geräteübergreifende Synchronisierung über den Aktualisierungsbutton der Elternzentrale.
  - [x] Größere Aufklapppfeile und Details ein-/ausblenden als Schaltfläche (1.6.3; vom Nutzer bestätigt).
- [x] Speicher- und Verwerfen-Schaltflächen in fixierter Fach-Kopfzeile.
- [x] Dialog bei ungespeicherten Änderungen: Abbrechen und bleiben, Verwerfen und verlassen, Speichern und verlassen.
- [x] Tatsächliche Änderungen erkennen; Rückkehr zum gespeicherten Wert entfernt Warnung.
- [x] DEV-Funktionstests und anschließende PROD-Übernahme der UI-Korrekturen; 10/10 PROD-Tests bestätigt.

## Hinweise

Bis zum Archivierungstest keine Änderungen am laufenden DEV-Backend. PROD-Backend bis zur gesonderten Freigabe unverändert. Ältere offene Punkte bleiben bis zur gesonderten Prüfung offen. Der genaue Resetumfang und die Reihenfolge der späteren Erweiterungen sind noch abzustimmen.
