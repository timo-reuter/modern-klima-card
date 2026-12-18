# Modern Klima Card

Eine eigenständige Home-Assistant-Custom-Card zur modernen Anzeige von **Temperatur**, **Luftfeuchtigkeit** und **Akkustand**. Gestaltet im einheitlichen Design-System der *Modern*-Kartenreihe.

![Modern Klima Card hell](modern-temp-sensor-hell.png)

![Modern Klima Card dunkel](modern-temp-sensor-dunkel.png)

## Funktionen

- **Temperatur-Hero:** Große Anzeige mit dynamischer Status-Farbe (**Kühl** Blau, **Angenehm** Orange, **Warm** Rot) und passendem Ambient-Glow.
- **Skalenbalken:** Visualisiert den aktuellen Wert auf einer frei konfigurierbaren Temperatur-Skala (`temp_min` bis `temp_max`).
- **Luftfeuchtigkeit-Kachel:** Zeigt Prozentwert, Balken und Bewertung (*Trocken*, *Optimal*, *Feucht*).
- **Akku-Kachel & Header-Badge:** Zeigt den Batteriestand inklusive Warnfarbe bei niedrigem Ladezustand (`battery_low_threshold`).
- **Keine Abhängigkeiten:** Reines Web Component (Shadow DOM), Dark- & Light-Mode über Home-Assistant-Theme-Variablen.
- **Visueller UI-Editor:** Alle Sensoren, Titel und Schwellenwerte lassen sich direkt in der Oberfläche einstellen.

## Installation

### Über HACS (Empfohlen)
1. Öffne **HACS** → **Drei-Punkte-Menü** → **Benutzerdefinierte Repositories**.
2. URL: `https://github.com/timo-reuter/modern-klima-card`
3. Kategorie: **Dashboard** → **Hinzufügen** → Installieren → Browser neu laden.

### Manuell
1. Kopiere `modern-klima-card.js` nach `/config/www/modern-klima-card.js`.
2. Registriere die Ressource unter **Einstellungen → Dashboards → Ressourcen**:
   - **URL:** `/local/modern-klima-card.js?v=1.0`
   - **Typ:** `JavaScript-Modul`
3. Dashboard hart neu laden (`Strg + F5` bzw. `Cmd + Shift + R`).

## Konfiguration

```yaml
type: custom:modern-klima-card
title: "Klima"
subtitle: "Temperatur und Luftfeuchte"
temperature_entity: sensor.klima_temperatur
humidity_entity: sensor.klima_luftfeuchtigkeit
battery_entity: sensor.klima_batterie
temp_min: 10
temp_max: 35
cold_threshold: 18
warm_threshold: 24
battery_low_threshold: 20
```

## Lizenz

MIT – siehe [LICENSE](LICENSE).
