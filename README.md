# Vision of Language - Voice Intelligence App

Eine Desktop-Anwendung, die Spracheingaben aufnimmt, transkribiert und durch KI-gestützte Verarbeitung anreichert. Das Ergebnis ist direkt nutzbar - als strukturierte Notiz, formatierte E-Mail, Aufgabenliste oder in anderen Formaten.

> **Download:** [Windows Installer (v0.1.0)](https://github.com/PatrCodet/erverlast-challenge-pw/releases/tag/v0.1.0) — Setup.exe herunterladen, installieren, API-Key eintragen, fertig.

## Das Problem

Im Arbeitsalltag entstehen viele Gedanken, die schnell festgehalten werden müssen - aber Tippen unterbricht den Workflow. Diese App ermöglicht es, einfach zu sprechen und ein fertig formatiertes, nutzbares Ergebnis zu erhalten.

## Features

### Kern-Funktionen
- **Sprachaufnahme** - Ein-Klick oder Hotkey-gesteuert mit visueller Feedback-Anzeige
- **KI-Transkription** - Google Gemini 2.0 Flash für schnelle, präzise Transkription
- **Globale Hotkeys** - Aufnahme von überall starten (auch bei minimierter App)
- **Auto-Paste** - Ergebnis direkt ins aktive Fenster einfügen
- **Export** - Als .md oder .txt Datei speichern
- **History** - Frühere Aufnahmen durchsuchen und wiederverwenden
- **Editierbares Ergebnis** - Text kann vor dem Kopieren bearbeitet werden

### Enrichment-Modi
| Modus | Beschreibung |
|-------|--------------|
| **Note** | Strukturierte Notizen mit Markdown-Formatierung |
| **Email** | Professionelle E-Mail-Entwürfe (Sprache wird beibehalten) |
| **Tasks** | Extrahiert Aufgaben als Todo-Liste |
| **Summary** | Kompakte Zusammenfassung |
| **Polish** | Grammatik- und Stil-Verbesserungen |
| **Translate** | Übersetzung in 19 Sprachen |
| **Code** | Technische Dokumentation |
| **Template** | Eigene Vorlagen definieren |

### Erweiterte Features
- **Notizen mit Kalender** - Notizen nach Datum organisieren, mit Übertragungs-Funktion für unerledigte Einträge
- **Google Calendar Integration** - Termine direkt aus Sprache erstellen (OAuth erforderlich)
- **Gmail Integration** - E-Mails direkt versenden (OAuth erforderlich)
- **Voice Journal** - Tagebuch mit Stimmungsanalyse
- **Continuous Recording** - Lange Aufnahmen in Segmenten verarbeiten
- **Multi-Speaker** - Verschiedene Sprecher erkennen (experimentell)
- **Offline-Modus** - Lokale Transkription mit Whisper (erfordert Modell-Download)
- **AI Chat** - Assistent für Fragen zur App und den Daten

## Tech Stack

| Komponente | Technologie |
|------------|-------------|
| Desktop Runtime | Tauri v2 (Rust) - ~15MB Bundle |
| Frontend | Next.js 16, React 18, TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| State Management | Zustand |
| AI/LLM | Google Gemini 2.0 Flash |
| Persistenz | Tauri Store (JSON) |

## Architektur

```
vision-of-language/
├── src-tauri/              # Tauri Rust Backend
│   ├── src/
│   │   ├── main.rs         # App Entry Point
│   │   ├── lib.rs          # Module Setup & Tauri Commands
│   │   ├── hotkeys.rs      # Globale Tastenkürzel
│   │   ├── clipboard.rs    # Clipboard & Auto-Paste
│   │   ├── settings.rs     # Persistente Einstellungen & Notes
│   │   ├── whisper.rs      # Offline Transkription
│   │   └── speaker.rs      # Speaker Enrollment
│   └── tauri.conf.json     # Tauri Konfiguration
│
├── src/                    # Next.js Frontend
│   ├── app/
│   │   ├── page.tsx        # Hauptseite
│   │   └── widget/         # Floating Widget
│   ├── components/         # React Komponenten
│   ├── hooks/              # Custom Hooks (Audio, Settings, etc.)
│   ├── lib/                # Utilities & API-Clients
│   │   ├── gemini.ts       # Gemini API Integration
│   │   ├── googleAuth.ts   # Google OAuth Flow
│   │   ├── googleCalendar.ts
│   │   ├── gmail.ts
│   │   └── notesStorage.ts
│   ├── stores/             # Zustand Stores
│   └── types/              # TypeScript Definitionen
│
└── package.json
```

## Voraussetzungen

### Erforderlich
- [Node.js](https://nodejs.org/) 18 oder höher
- [Rust](https://www.rust-lang.org/tools/install) 1.70 oder höher
- [Google Gemini API Key](https://aistudio.google.com/apikey) (kostenlos)

### Windows
- Visual Studio Build Tools mit C++ Workload
- WebView2 (auf Windows 10/11 vorinstalliert)

### macOS
```bash
xcode-select --install
```

### Linux
```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
```

## Schnellstart - Schritt für Schritt

### 1. Repository klonen
```bash
git clone https://github.com/PatrCodet/erverlast-challenge-pw.git
cd erverlast-challenge-pw
```

### 2. Dependencies installieren
```bash
npm install
```

### 3. App starten (Entwicklungsmodus)
```bash
npm run tauri dev
```
> Die App öffnet sich automatisch. Beim ersten Start dauert der Rust-Build einige Minuten.

### 4. Gemini API Key einrichten
1. Öffne [Google AI Studio](https://aistudio.google.com/apikey)
2. Melde dich mit deinem Google-Konto an
3. Klicke "Create API Key"
4. In der App: Klicke auf das Zahnrad (Settings) oder drücke `Ctrl+Shift+S`
5. Füge den API Key ein und klicke "Save Settings"

### 5. Erste Aufnahme
1. Klicke auf den Mikrofon-Button oder drücke `Ctrl+Shift+Space`
2. Sprich deinen Text
3. Klicke erneut zum Stoppen
4. Das Ergebnis erscheint im Result-Bereich

## Production Build

```bash
npm run tauri build
```

Die Installer werden erstellt in:
- Windows: `src-tauri/target/release/bundle/nsis/Vision of Language_x.x.x_x64-setup.exe`
- Windows MSI: `src-tauri/target/release/bundle/msi/Vision of Language_x.x.x_x64_en-US.msi`

## Tastenkürzel

### Standardmäßig aktiviert (global)

| Kürzel | Aktion |
|--------|--------|
| `Ctrl+Shift+Space` | Aufnahme starten/stoppen |
| `Ctrl+Shift+V` | Auto-Paste ins aktive Fenster |
| `Ctrl+Shift+E` | Ergebnis exportieren |
| `Ctrl+Shift+S` | Einstellungen öffnen |
| `Ctrl+Shift+1` bis `5` | Clipboard-Slot abrufen |

### In der App

| Kürzel | Aktion |
|--------|--------|
| `1` - `8` | Enrichment-Modus wechseln |
| `Escape` | Fenster minimieren |

### Standardmäßig deaktiviert (in Settings → Shortcuts aktivierbar)

| Kürzel | Aktion |
|--------|--------|
| `Ctrl+Shift+C` | Continuous Recording starten |
| `Ctrl+Shift+B` | Bookmark setzen (Continuous Recording) |
| `Ctrl+Shift+W` | Floating Widget ein-/ausblenden |
| `Ctrl+Shift+6` bis `0` | Clipboard-Slots 6-10 |

## Optionale Features einrichten

### Google Calendar & Gmail
Für das direkte Erstellen von Kalendereinträgen und Versenden von E-Mails:

1. Öffne [Google Cloud Console](https://console.cloud.google.com/)
2. Erstelle ein neues Projekt
3. Aktiviere "Google Calendar API" und "Gmail API"
4. Erstelle OAuth 2.0 Credentials (Desktop App)
5. In der App unter Settings → Integrations:
   - Client ID und Client Secret einfügen
   - "Google-Konto verbinden" klicken
   - Auth-Code aus dem Browser kopieren und einfügen

### Offline-Transkription (Whisper)
Für Transkription ohne Internetverbindung:
1. In Settings → Transcription Mode auf "Offline" stellen
2. Whisper-Modell wird beim ersten Gebrauch heruntergeladen
3. Hinweis: Offline-Modus unterstützt kein Enrichment (nur Transkription)

## Design-Entscheidungen

### Warum Tauri statt Electron?
- **Bundle-Größe**: ~15MB vs 150MB+
- **RAM-Verbrauch**: Deutlich geringer
- **Performance**: Native Rust-Backend
- **Sicherheit**: Modernes Sandboxing

### Warum Gemini 2.0 Flash?
- Kann Audio direkt verarbeiten (keine separate Transcription-API nötig)
- Schnelle Antwortzeiten (wichtig für Voice-Apps)
- Ein API-Key für Transkription und Enrichment
- Gute Mehrsprachigkeit (Deutsch/Englisch)
- Kostenloser Tier verfügbar (mit Rate-Limits)

### Warum Zustand für State Management?
- Minimaler Boilerplate
- TypeScript-first
- Einfache Persistierung
- Keine Provider-Wrapper nötig

## Bekannte Einschränkungen

- **Rate Limits**: Der kostenlose Gemini-Tier hat Limits (~15 Anfragen/Minute). Bei intensiver Nutzung kann Error 429 auftreten.
- **Offline-Enrichment**: Im Offline-Modus (Whisper) ist nur Transkription möglich, kein Enrichment.
- **Multi-Speaker**: Die Sprechererkennung ist experimentell und erfordert vorheriges Enrollment.
- **Google OAuth**: Erfordert manuelle Einrichtung in der Google Cloud Console.

## Troubleshooting

### "API key is required"
→ Gemini API Key in Settings eintragen

### Aufnahme startet nicht
→ Mikrofon-Berechtigung in Windows-Einstellungen prüfen

### Error 429 (Rate Limit)
→ Einige Minuten warten oder auf bezahlten Gemini-Plan upgraden

### Build schlägt fehl
```bash
# Rust installiert?
rustc --version

# Windows: Visual Studio Build Tools installiert?
# Neu installieren von https://visualstudio.microsoft.com/visual-cpp-build-tools/
```

### Hotkeys funktionieren nicht
→ Andere App könnte die Tastenkombination blockieren. In Settings können Hotkeys angepasst werden.

## Scripts

| Script | Beschreibung |
|--------|--------------|
| `npm run dev` | Next.js Dev Server (nur Frontend) |
| `npm run tauri dev` | Komplette App im Entwicklungsmodus |
| `npm run tauri build` | Production Build mit Installer |
| `npm run test:run` | Tests ausführen |
| `npm run lint` | ESLint prüfen |
| `npm run typecheck` | TypeScript prüfen |

## Lizenz

**PolyForm Noncommercial 1.0.0**

Dieser Code darf nur für nicht-kommerzielle Zwecke verwendet werden. Siehe [LICENSE](./LICENSE) für Details.
