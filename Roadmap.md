# Lerntrainer – Roadmap

Reihenfolge gemäß aktueller Absprache. Erledigungsstatus älterer Funktionen ist noch mit dem vollständigen Projekt abzugleichen.

**Stand: 12.12.2026**

Stabiler Zwischenstand: Lerntrainer 1.6.0 · Elternzentrale 1.6.3 · Backend 1.5.2.

## 1. Aktuelle Arbeiten und Fehlerbehebung
- [x] Startbanner mit Schriftzug und Originalproportionen (vom Nutzer bestätigt).
- [x] Startbildschirm auf 85 % umgestellt (Tablet-Hochformat; Gerätetest offen).
- [x] Darstellung mit 85 % akzeptiert; Versionsanzeige bleibt unter dem scrollbaren Inhalt.
- [x] Vier Fachkacheln und Platzhaltermenüs auf Fire HD testen (vom Nutzer bestätigt).

- [ ] Einheitliche Fachkacheln mit statischen Vorschau-Tageszielen auf Fire HD prüfen (1.5.4).

- [ ] Automatische Bildschirmgrößenanpassung (geplant: Lerntrainer 1.7.0; vor Freigabe).
  - Verfügbare Bildschirmbreite und -höhe automatisch berücksichtigen; Hoch- und Querformat.
  - Rechenaufgabe, Eingabefelder, Zahlenblock und Überprüfen ohne Scrollen auf unterstützten Geräten; Training beenden sichtbar halten.
  - Statistik und Fortschrittsanzeigen kompakt anpassen; Tablet-Optik möglichst erhalten.
  - Startseite, Trainingsübersicht, freies Üben und Tagestraining einschließlich Division mit Rest auf iPhone und Fire HD 10 testen.

## 2. Sicherheit und Entwicklungsumgebung
- [ ] Produktiv- und Entwicklungsumgebung trennen.
- [ ] Unabhängige Tests ohne echte Lerndaten; laufenden Lernbetrieb erhalten.
- [ ] Datensicherheit prüfen, echte Daten sichern, Testdaten zurücksetzen.
- [ ] Tagesziele einstellen und Produktivversion freigeben (erst nach erfolgreicher Bildschirmgrößenanpassung und abschließenden Funktions- und Gerätetests).

## 3. Elternzentrale und Demo-Modus
- [x] Fachverwaltung: Sichtbarkeit und Anzeigereihenfolge über gemeinsame Einstellungen.
  - [x] Drag & Drop per Maus und Touch; große Anzeigen-/Ausblenden-Schaltflächen.
  - [x] Zentrale Speicherung und Übernahme im Lerntrainer; geräteübergreifende Synchronisierung über den Aktualisierungsbutton der Elternzentrale.
  - [x] Größere Aufklapppfeile und Details ein-/ausblenden als Schaltfläche (1.6.3; vom Nutzer bestätigt).
- [ ] Demo als vierter Reiter neben Statistik, Schwächen und Einstellungen.
- [ ] Demo-Aufgaben- und Lernzeitziele einstellbar machen.
- [ ] Tagesmission und freies Üben im Demo-Modus ohne Speicherung in echten Lerndaten.

## 4. Belohnungssystem und Goldkonto
- [ ] Goldbelohnungen in Belohnungssystem umbenennen; aufklappbare Unterbereiche.
- [ ] Manuelle Goldbuchungen und konfigurierbare Belohnungen.
- [ ] Rangnamen, Goldgrenzen und zusätzliche Ränge konfigurierbar machen.
- [ ] Gemeinsames fachübergreifendes Goldkonto; später Goldshop.

## 5. Statistik und Lernfortschritt
- [ ] Langzeitstatistik, Gesamtlernzeit und Schwächenauswertung.
- [ ] Erfolgsanzeigen für Tagesziele, Bonus, Lernzeit und Rangfortschritt.

## 6. Langfristige Erweiterungen (zuletzt)
- [ ] Auswählbare Designs und designunabhängige Erfolgsanzeigen.
- [ ] Manuelle Rangliste.
- [ ] Lernfunktionen Deutsch, Englisch und HSU.
- [ ] Weitergehende geräteübergreifende Optimierung.
