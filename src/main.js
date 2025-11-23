import './style.css'
import PocketBase from 'pocketbase';
const pb = new PocketBase('http://127.0.0.1:8090');

var map = L.map("map", {
  maxBounds: [[-90, -180], [90, 180]],
  maxBoundsViscosity: 1.0
}).setView([30, 0], 2);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  minZoom: 2,
  noWrap : true,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

let markersArray = [];

const aggiornaStatistiche = (processedData) => {
  const markerCount = processedData.length;
  
  //solo dati con una temperatura valida
  const temperaturesData = processedData.filter(d => d.temperatura !== null && d.temperatura !== undefined);
  
  let tempMedia = "--";
  let tempMax = "--";
  let tempMin = "--";
  
  if (temperaturesData.length > 0) {
    const temperatures = temperaturesData.map(d => d.temperatura);
    const somma = temperatures.reduce((acc, temp) => acc + temp, 0);
    tempMedia = (somma / temperatures.length).toFixed(1);
    tempMax = Math.max(...temperatures).toFixed(1);
    tempMin = Math.min(...temperatures).toFixed(1);
  }
  
  document.getElementById('marker-count').textContent = markerCount;
  document.getElementById('temp-avg').textContent = `${tempMedia} °C`;
  document.getElementById('temp-max').textContent = `${tempMax} °C`;
  document.getElementById('temp-min').textContent = `${tempMin} °C`;
}

const caricaDati = async () => {
  try {
    //rimozione marker esistenti
    markersArray.forEach(marker => {
      map.removeLayer(marker);
    });
    markersArray = [];
    
    const resultList = await pb.collection('meteo').getList();
    const items = resultList.items;
    console.log(items);
    
    const processedData = items.map((item) => {
      return {
        id: item.id,
        descrizione: item.descrizione,
        longitude: item.geopoint.lon,
        latitude: item.geopoint.lat,
        temperatura: item.temperatura,
        created: item.created,
        updated: item.updated
      };
    });
    
    processedData.forEach((d) => {
      const coloreTemperatura = (temp) => {
        if (temp === null || temp === undefined || !isFinite(Number(temp))) return '#95a5a6';
        const t = Number(temp);
        if (t <= 0) return '#0077ff';
        if (t > 0 && t <= 10) return '#2ecc71';
        if (t > 10 && t <= 20) return '#f1c40f';
        if (t > 20) return '#e74c3c';
        return '#95a5a6';
      };

      const color = coloreTemperatura(d.temperatura);
      const circle = L.circle([d.latitude, d.longitude], {
        color: color,
        fillColor: color,
        fillOpacity: 0.5,
        radius: 10000
      }).addTo(map).bindPopup(`${d.descrizione} <br>Temperatura: ${d.temperatura} °C <br>Lat: ${d.latitude} <br>Lon: ${d.longitude}`);

      markersArray.push(circle);
    });

    aggiornaStatistiche(processedData);
    
  } catch (error) {
    console.error("Errore nel caricamento dei dati:", error);
  }
}

caricaDati();

const legend = L.control({position: 'bottomright'});
legend.onAdd = function(map) {
  const div = L.DomUtil.create('div','legend');
  div.innerHTML = '<div class="legend-title">Legenda</div>' +
    '<div><i style="background:#0077ff"></i> \u2264 0 °C</div>' +
    '<div><i style="background:#2ecc71"></i> 1-10 °C</div>' +
    '<div><i style="background:#f1c40f"></i> 11-20 °C</div>' +
    '<div><i style="background:#e74c3c"></i> > 20 °C</div>' +
    '<div><i style="background:#95a5a6"></i> No data</div>';
  return div;
};
legend.addTo(map);

const creaRecord = async (lat, lng) => {
  let desc = "Posizione sconosciuta";
  let temperatura = null;
  
  try {
    //nome della "contea" con nominatim
    const nominatimResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=8`);
    if (nominatimResponse.ok) {
      const nominatimData = await nominatimResponse.json();
      if (nominatimData.name) {
        desc = nominatimData.name;
      } else if (nominatimData.display_name) {
        //se name non è disponibile
        desc = nominatimData.display_name.split(',')[0];
      }
    }
  } catch (error) {
    console.error("Errore nel recupero del nome della città:", error);
  }
  
  try {
    //temperatura attuale con open-meteo
    const meteoResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`);
    if (meteoResponse.ok) {
      const meteoData = await meteoResponse.json();
      if (meteoData.current_weather && meteoData.current_weather.temperature !== undefined) {
        temperatura = meteoData.current_weather.temperature;
        console.log(`Temperatura ottenuta: ${temperatura}°C`);
      }
    }
  } catch (error) {
    console.error("Errore nel recupero della temperatura:", error);
  }
  
  try {
    const data = {
      "descrizione": desc,
      "geopoint": {
        "lat": lat,
        "lon": lng
      },
      "temperatura": temperatura
    };
    
    const record = await pb.collection('meteo').create(data);
    console.log('Nuovo record creato:', record);

    //aggiorna lista
    caricaDati();
    
  } catch (error) {
    console.error("Errore nella creazione del record:", error);
    alert('Errore nella creazione del punto: ' + error.message);
  }
}

map.on('click', function(e) {
  const lat = e.latlng.lat;
  const lng = e.latlng.lng;
  
  console.log(`Click sulla mappa - Lat: ${lat}, Lng: ${lng}`);
  
  if (confirm(`Vuoi creare un nuovo punto alle coordinate:\nLatitudine: ${lat.toFixed(6)}\nLongitudine: ${lng.toFixed(6)}?`)) {
    creaRecord(lat, lng);
  }
});