import React, { useState, useEffect, useRef } from 'react';
import { APIProvider, Map, Marker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

// Asegúrate de tener el icono en tu carpeta src
import iconoFuego from './fuego.png';

const ControladorMapa = ({ posicion }) => {
  const map = useMap();
  useEffect(() => {
    if (map && posicion) map.panTo(posicion);
  }, [map, posicion]);
  return null;
};

const MonitorAyutlaCompleto = () => {
  const MY_API_KEY = 'AIzaSyDRASHIcMkyA0XKmdyQkZXr-56LM-G439Y';
  const centroSolicitado = { lat: 17.02712, lng: -96.16743 };
  
  const [posicionEnfoque, setPosicionEnfoque] = useState(centroSolicitado);
  const [reporte, setReporte] = useState({ 
    paraje: '', 
    gravedad: 'Baja',
    vientoDir: 'Norte',
    vientoVel: '',
    humedad: '',
    notas: ''
  });
  
  const [alertas, setAlertas] = useState([]);
  const [tipoMapa, setTipoMapa] = useState('roadmap');
  const [obteniendoGPS, setObteniendoGPS] = useState(false);

  const inputRef = useRef(null);
  const places = useMapsLibrary('places');

  // Autocompletado
  useEffect(() => {
    if (!places || !inputRef.current) return;
    const ac = new places.Autocomplete(inputRef.current, {
      fields: ['geometry', 'name'],
      componentRestrictions: { country: 'mx' }
    });
    ac.addListener('place_changed', () => {
      const place = ac.getPlace();
      if (place.geometry?.location) {
        const coords = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
        setPosicionEnfoque(coords);
        setReporte(prev => ({ ...prev, paraje: place.name }));
      }
    });
  }, [places]);

  const manejarClickMapa = (e) => {
    const coords = { lat: e.detail.latLng.lat, lng: e.detail.latLng.lng };
    setPosicionEnfoque(coords);
    setReporte(prev => ({ ...prev, paraje: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` }));
  };

  // --- FUNCIÓN DE UBICACIÓN RECUPERADA ---
  const obtenerMiUbicacion = () => {
    if (!navigator.geolocation) return alert("Tu navegador no soporta GPS");
    setObteniendoGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPosicionEnfoque(coords);
        setReporte(prev => ({ ...prev, paraje: "Mi ubicación actual" }));
        setObteniendoGPS(false);
      },
      () => {
        alert("Error al obtener acceso al GPS");
        setObteniendoGPS(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const registrarIncendio = (e) => {
    e.preventDefault();
    const nuevaAlerta = {
      ...reporte,
      id: Date.now(),
      pos: posicionEnfoque,
      hora: new Date().toLocaleTimeString()
    };
    setAlertas(prev => [nuevaAlerta, ...prev]);
    setReporte({ paraje: '', gravedad: 'Baja', vientoDir: 'Norte', vientoVel: '', humedad: '', notas: '' });
  };

  const calcularPropagacion = (dir) => {
    const r = { 'Norte': 'Sur', 'Sur': 'Norte', 'Este': 'Oeste', 'Oeste': 'Este', 'Noreste': 'Suroeste', 'Sureste': 'Noroeste', 'Suroeste': 'Noreste', 'Noroeste': 'Sureste' };
    return r[dir] || '---';
  };

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-black font-mono overflow-hidden">
      
      {/* MAPA */}
      <div className="flex-1 relative">
        <APIProvider apiKey={MY_API_KEY} libraries={['places']}>
          <Map
            defaultCenter={centroSolicitado}
            center={posicionEnfoque}
            defaultZoom={15}
            mapTypeId={tipoMapa}
            disableDefaultUI={true}
            onClick={manejarClickMapa}
          >
            <Marker position={posicionEnfoque} zIndex={100} icon={{ url: iconoFuego, scaledSize: { width: 45, height: 45 }, anchor: { x: 22, y: 45 } }} />
            {alertas.map(a => (
              <Marker key={a.id} position={a.pos} opacity={0.6} />
            ))}
            <ControladorMapa posicion={posicionEnfoque} />
          </Map>
        </APIProvider>

        <button 
          onClick={() => setTipoMapa(tipoMapa === 'roadmap' ? 'satellite' : 'roadmap')}
          className="absolute top-4 left-4 z-10 bg-zinc-900 text-orange-500 px-4 py-2 rounded border border-orange-600 text-[10px] font-bold"
        >
          {tipoMapa === 'roadmap' ? '🛰️ SATÉLITE' : '🗺️ MAPA'}
        </button>
      </div>

      {/* PANEL TÉCNICO */}
      <aside className="w-full md:w-96 bg-zinc-950 border-l border-orange-900 p-5 flex flex-col overflow-y-auto shadow-2xl">
        <header className="mb-4 border-b border-orange-900 pb-2">
          <h1 className="text-orange-500 font-black text-xl italic leading-none uppercase">Predicción Táctica</h1>
          <p className="text-[9px] text-zinc-600 uppercase mt-1">Ayutla Mixe - 17.027, -96.167</p>
        </header>

        {/* BOTÓN GPS RECUPERADO */}
        <button 
          onClick={obtenerMiUbicacion}
          className={`w-full mb-4 py-3 text-[10px] font-bold border rounded transition-all ${obteniendoGPS ? 'bg-zinc-800 border-zinc-700 text-zinc-500' : 'bg-blue-900 border-blue-500 text-white hover:bg-blue-800 shadow-[0_0_10px_rgba(30,58,138,0.5)]'}`}
        >
          {obteniendoGPS ? '🛰️ OBTENIENDO COORDENADAS...' : '📍 USAR MI UBICACIÓN ACTUAL'}
        </button>

        <form onSubmit={registrarIncendio} className="space-y-4">
          <input 
            ref={inputRef}
            className="w-full bg-zinc-900 border border-zinc-800 p-3 text-xs text-orange-100 outline-none focus:border-orange-500 rounded"
            placeholder="Lugar o Paraje"
            value={reporte.paraje}
            onChange={(e) => setReporte({...reporte, paraje: e.target.value})}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[8px] text-zinc-500 uppercase font-bold">Viento desde:</label>
              <select 
                className="w-full bg-zinc-900 border border-zinc-800 p-2 text-[10px] text-white outline-none rounded"
                value={reporte.vientoDir}
                onChange={(e) => setReporte({...reporte, vientoDir: e.target.value})}
              >
                {['Norte', 'Sur', 'Este', 'Oeste', 'Noreste', 'Sureste', 'Suroeste', 'Noroeste'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[8px] text-zinc-500 uppercase font-bold">Viento (km/h):</label>
              <input 
                type="number"
                className="w-full bg-zinc-900 border border-zinc-800 p-2 text-[10px] text-white outline-none rounded"
                placeholder="Velocidad"
                value={reporte.vientoVel}
                onChange={(e) => setReporte({...reporte, vientoVel: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[8px] text-zinc-500 uppercase font-bold">Humedad %:</label>
              <input 
                type="number"
                className="w-full bg-zinc-900 border border-zinc-800 p-2 text-[10px] text-white outline-none rounded"
                placeholder="Humedad"
                value={reporte.humedad}
                onChange={(e) => setReporte({...reporte, humedad: e.target.value})}
              />
            </div>
            <div>
              <label className="text-[8px] text-zinc-500 uppercase font-bold">Gravedad:</label>
              <select 
                className="w-full bg-zinc-900 border border-zinc-800 p-2 text-[10px] text-white outline-none rounded"
                value={reporte.gravedad}
                onChange={(e) => setReporte({...reporte, gravedad: e.target.value})}
              >
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Crítica</option>
              </select>
            </div>
          </div>

          <textarea 
            className="w-full bg-zinc-900 border border-zinc-800 p-2 text-[10px] text-zinc-300 h-16 outline-none rounded focus:border-orange-500"
            placeholder="Topografía, combustible o notas..."
            value={reporte.notas}
            onChange={(e) => setReporte({...reporte, notas: e.target.value})}
          />

          <button className="w-full bg-orange-600 py-4 font-black text-black text-[10px] uppercase tracking-widest hover:bg-orange-500 shadow-lg rounded transition-all active:scale-95">
            Generar Informe y Predicción
          </button>
        </form>

        <div className="mt-8 flex-1 border-t border-zinc-900 pt-4">
          <p className="text-[9px] text-zinc-700 font-bold uppercase mb-4 italic">Bitácora de Riesgos</p>
          <div className="space-y-4">
            {alertas.map(a => (
              <div key={a.id} className="bg-zinc-900 p-3 border-l-2 border-orange-600 rounded-r shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-orange-200 font-bold text-[10px] uppercase truncate flex-1">{a.paraje}</span>
                  <span className="text-[8px] text-zinc-600">{a.hora}</span>
                </div>
                
                <div className="bg-black/40 p-2 border border-zinc-800 rounded">
                  <p className="text-[8px] text-orange-500 uppercase font-black text-center mb-1">Análisis de Avance</p>
                  <p className="text-[11px] text-white font-black text-center italic">
                    Propagación hacia el {calcularPropagacion(a.vientoDir)}
                  </p>
                  <p className="text-[8px] text-zinc-500 text-center mt-1">
                    Viento: {a.vientoVel} km/h | Humedad: {a.humedad}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default MonitorAyutlaCompleto;