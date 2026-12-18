# Modern Klima Card

Eine moderne Home-Assistant-Custom-Card für Raumklima-Sensoren mit **Temperatur**, **Luftfeuchtigkeit** und **Akkustand** – im einheitlichen Design-System der *Modern Temperature Chart Card*, des *Modern Mehrfach-Dimm-Schalters*, des *Modern Mehrfach-Schalters*, des *Modern Rollo-Schalters*, des *Modern Zeitplans* und der *Modern Shelly 3EM*.

![Modern Klima Card](https://raw.githubusercontent.com/timo-reuter/modern-klima-card/main/modern-temp-sensor-hell.png)

## Highlights

- **Temperatur-Hero mit Dynamik:** Färbt Wert, Status-Pill und Ambient-Glow automatisch nach Temperaturbereich (**Kühl** Blau, **Angenehm** Orange, **Warm** Rot).
- **Temperatur-Skalenbalken:** Zeigt die aktuelle Position zwischen frei wählbaren Minimal- und Maximalwerten (Standard: `10 °C` bis `35 °C`).
- **Luftfeuchte & Akku auf einen Blick:** Zwei Kacheln mit Fortschrittsbalken und Komfort-/Lade-Bewertung sowie einem kompakten Batterie-Badge im Header.
- **Dark- & Light-Mode + UI-Editor:** Vollständig an Home-Assistant-Themes angepasst, ohne externe Abhängigkeiten.

## Beispiel-Konfiguration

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
