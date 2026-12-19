# English 6 – Lernportal

Web-App zum Üben von Englisch in Klasse 6 (Gymnasium NRW, passend zu **Access G9, Ausgabe 2019, Band 2**).
Läuft im Browser auf Handy, Tablet und PC, lässt sich auf den Homescreen legen und funktioniert offline.

## Was drin ist

- **Tägliches Training**: Vokabeln (Karteikarten mit Wiederholung in Abständen) und Grammatik gemischt.
  Schwerpunkt ist die aktuelle Unit, ältere Units werden automatisch wiederholt.
- **Vokabeln**: neue Wörter zuerst als Multiple Choice, später eintippen (Deutsch → Englisch).
  Kleine Tippfehler zählen als „fast richtig“. Vorlesen mit britischer Stimme (Sprachausgabe des Browsers).
- **Grammatik**: kurze Erklärung auf Deutsch, Beispiele, Signalwörter. Übungstypen: Lückentext,
  Multiple Choice, Sätze bauen, Fehler finden.
- **Probe-Klassenarbeit** pro Unit, optional mit Zeitlimit, Auswertung erst am Ende.
- **Motivation**: Tagesziel, Streak, Sterne pro Unit, Abzeichen.
- **Eltern-Ansicht** (4-stellige PIN): Aktivität, schwache Wörter und Grammatikthemen, gemeldete
  Aufgaben, Import der Buch-Vokabeln, Export/Import des Fortschritts.

## Datenschutz

Keine Konten, kein Server. Der Fortschritt liegt nur im Browser (localStorage).
Die Vokabellisten aus dem Schulbuch sind urheberrechtlich geschützt und gehören **nicht** in dieses
öffentliche Repository. Sie werden in der Eltern-Ansicht lokal importiert und verlassen das Gerät nicht.

## Inhalte bearbeiten

Alle Inhalte liegen in `src/content/units/unitN.json` (eigene Vokabeln, Grammatik, Übungen).

- Neue Unit: JSON-Datei anlegen (Aufbau wie `unit3.json`) und in `src/content/index.ts` eintragen.
- Aktuelle Unit für die Startseite: `FOCUS_UNIT_ID` in `src/content/index.ts`.
- Datenmodell: `src/types.ts`. Übungs-IDs müssen eindeutig sein; gemeldete Aufgaben zeigen die ID an.
- `npm test` prüft u. a., dass alle Übungen lösbar und die IDs eindeutig sind.

## Entwickeln

```bash
npm install
npm run dev      # Entwicklungsserver
npm test         # Tests
npm run build    # Produktions-Build nach dist/
```

Bei jedem Push auf `main` baut GitHub Actions die Seite und veröffentlicht sie auf GitHub Pages
(`.github/workflows/deploy.yml`). Einmalig nötig: unter *Settings → Pages* als Quelle „GitHub Actions“ wählen.
