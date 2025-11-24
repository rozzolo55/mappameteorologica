# Mappa Meteorologica
## Preview
Applicazione web che visualizzi una mappa interattiva e consenta di registrare punti tramite click, ottenendo per ciascuno nome del luogo e temperatura attuale tramite API

## Creato da
- Rozzini Luca

## Fonti e servizi utilizzati
- Leaflet – Mappa interattiva
- PocketBase – Gestione dei dati e API locali
- Open-Meteo – Dati meteorologici
- Nominatim / OpenStreetMap – Geocoding e informazioni sui luoghi
- Dati geografici © OpenStreetMap contributors

## Funzionalità
Per ciascun punto si registrano:
- Coordinate geografiche (latitudine e longitudine)
- Temperatura attuale in quel luogo
- Nome della località utilizzando la geolocalizzazione inversa

Ogni volta che un punto viene registrato, le informazioni vengono salvate in un database e un marker, con colore che varia in base alla temperatura e spiegato da un'apposita legenda, viene creato sulla mappa con un popup che mostra i dati salvati.

Inoltre vengono calcolate e visualizzate delle statistiche sui dati raccolti:
- Numero di punti registrati
- Temperatura media
- Temperatura massima
- Temperatura minima
