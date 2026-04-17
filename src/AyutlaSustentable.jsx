import React, { useState, useEffect, useRef } from 'react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';

import iconoFuego from './fuego.png';

const ControladorMapa = ({ posicion }) => {
  const map = useMap();
  useEffect(() => {
    if (map && posicion) map.panTo(posicion);
  }, [map, posicion]);
  return null;
};

const FuegoAyuukCompleto = () => {
  const MY_API_KEY = 'AIzaSyDRASHIcMkyA0XKmdyQkZXr-56LM-G439Y';
  const centroAyutla = { lat: 17.02712, lng: -96.16743 };

  // --- ESTADOS ---
  const [idioma, setIdioma] = useState('es');
  const [posicionEnfoque, setPosicionEnfoque] = useState(centroAyutla);
  const [obteniendoGPS, setObteniendoGPS] = useState(false);
  const [tipoMapa, setTipoMapa] = useState('roadmap');
  const [alertas, setAlertas] = useState([]); // Aquí se guardan los incendios
  
  const [reporte, setReporte] = useState({ 
    paraje: '', 
    vientoDir: 'Norte', 
    vientoVel: '', 
    notas: '' 
  });

  // --- TRADUCCIONES ---
  const textos = {
    es: {
      titulo: "FUEGO AYUUK",
      subtitulo: "Sistema de Monitoreo - Ayutla",
      btnGps: "📍 MI UBICACIÓN ACTUAL",
      gpsCargando: "🛰️ LOCALIZANDO...",
      labelLugar: "Lugar / Paraje",
      placeholderLugar: "¿Dónde está el fuego?",
      labelViento: "Viento desde:",
      labelVel: "Velocidad (km/h)",
      btnRegistrar: "REGISTRAR INFORME",
      historial: "Bitácora de Riesgos",
      avance: "Avance hacia el",
      btnMapa: "🗺️ MAPA",
      btnSatelite: "🛰️ SATÉLITE",
      cambiarIdioma: "CAMBIAR A AYUUK"
    },
    ayuuk: {
      titulo: "JËÑ AYUUK",
      subtitulo: "Tukya'ayë' jëñ - Ayutla",
      btnGps: "📍 JÄÄYTS JA NTSUTS",
      gpsCargando: "🛰️ TUKYI'I...",
      labelLugar: "Tsä'äny / Paraje",
      placeholderLugar: "¿Jatits ja jëñ?",
      labelViento: "Poj jatits:",
      labelVel: "Tsë'ëky (km/h)",
      btnRegistrar: "JËÑ JËXP",
      historial: "Jëñ Jëxp Ayö'ök",
      avance: "Jyë'ëny jatits",
      btnMapa: "🗺️ TUJ",
      btnSatelite: "🛰️ JÄÄY",
      cambiarIdioma: "CAMBIAR A ESPAÑOL"
    }
  };

  const t = textos[idioma];

  // --- FUNCIONES ---
  const obtenerMiUbicacion = () => {
    if (!navigator.geolocation) return alert("GPS no soportado");
    setObteniendoGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPosicionEnfoque(coords);
        setReporte(prev => ({ ...prev, paraje: idioma === 'es' ? "Mi ubicación detectada" : "Jääyts ja ntsuts" }));
        setObteniendoGPS(false);
      },
      () => {
        alert("Error al acceder al GPS");
        setObteniendoGPS(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const manejarGuardado = (e) => {
    e.preventDefault();
    if (!reporte.paraje) return alert("Escribe un lugar");

    const nuevoPunto = {
      ...reporte,
      id: Date.now(),
      pos: posicionEnfoque,
      hora: new Date().toLocaleTimeString()
    };

    setAlertas([nuevoPunto, ...alertas]);
    // Resetear formulario para el siguiente reporte
    setReporte({ paraje: '', vientoDir: 'Norte', vientoVel: '', notas: '' });
  };

  const calcularPropagacion = (dir) => {
    const r = { 'Norte': 'Sur', 'Sur': 'Norte', 'Este': 'Oeste', 'Oeste': 'Este' };
    return r[dir] || dir;
  };

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-black font-mono overflow-hidden text-white">
      
      {/* SECCIÓN MAPA */}
      <div className="flex-1 relative">
        <APIProvider apiKey={MY_API_KEY}>
          <Map
            defaultCenter={centroAyutla}
            center={posicionEnfoque}
            defaultZoom={15}
            mapTypeId={tipoMapa}
            disableDefaultUI={true}
            onClick={(e) => setPosicionEnfoque({ lat: e.detail.latLng.lat, lng: e.detail.latLng.lng })}
          >
            {/* Marcador de enfoque (fuego actual) */}
            <Marker position={posicionEnfoque} icon={{ url: iconoFuego, scaledSize: { width: 45, height: 45 } }} />
            
            {/* Marcadores guardados anteriormente */}
            {alertas.map(a => (
              <Marker key={a.id} position={a.pos} opacity={0.6} />
            ))}
            
            <ControladorMapa posicion={posicionEnfoque} />
          </Map>
        </APIProvider>

        {/* CONTROLES FLOTANTES */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
          <button 
            onClick={() => setTipoMapa(tipoMapa === 'roadmap' ? 'satellite' : 'roadmap')}
            className="bg-zinc-900 border border-orange-600 px-4 py-2 rounded text-[10px] font-bold text-orange-500 shadow-xl"
          >
            {tipoMapa === 'roadmap' ? t.btnSatelite : t.btnMapa}
          </button>
          
          <button 
            onClick={() => setIdioma(idioma === 'es' ? 'ayuuk' : 'es')}
            className="bg-orange-600 text-black px-4 py-2 rounded text-[10px] font-black shadow-xl"
          >
            {t.cambiarIdioma}
          </button>
        </div>
      </div>

      {/* PANEL LATERAL */}
      <aside className="w-full md:w-96 bg-zinc-950 border-l border-orange-900 p-6 flex flex-col overflow-y-auto">
        <header className="mb-6 border-b border-orange-900 pb-2">
          <h1 className="text-orange-500 font-black text-2xl italic">{t.titulo}</h1>
          <p className="text-[10px] text-zinc-500 uppercase">{t.subtitulo}</p>
        </header>

        {/* BOTÓN OBTENER GPS */}
        <button 
          onClick={obtenerMiUbicacion}
          className={`w-full mb-6 py-4 text-[10px] font-bold rounded shadow-lg transition-all ${obteniendoGPS ? 'bg-zinc-800 border border-zinc-700 text-zinc-500' : 'bg-blue-900 border border-blue-500 text-white hover:bg-blue-800'}`}
        >
          {obteniendoGPS ? t.gpsCargando : t.btnGps}
        </button>

        <form onSubmit={manejarGuardado} className="space-y-5">
          <div>
            <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">{t.labelLugar}</label>
            <input 
              className="w-full bg-zinc-900 border border-zinc-800 p-3 text-sm text-orange-100 outline-none focus:border-orange-500 rounded"
              placeholder={t.placeholderLugar}
              value={reporte.paraje}
              onChange={(e) => setReporte({...reporte, paraje: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">{t.labelViento}</label>
              <select 
                className="w-full bg-zinc-900 border border-zinc-800 p-3 text-xs text-white rounded outline-none"
                value={reporte.vientoDir}
                onChange={(e) => setReporte({...reporte, vientoDir: e.target.value})}
              >
                <option value="Norte">Norte</option>
                <option value="Sur">Sur</option>
                <option value="Este">Este</option>
                <option value="Oeste">Oeste</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1 block">{t.labelVel}</label>
              <input 
                type="number" 
                className="w-full bg-zinc-900 border border-zinc-800 p-3 text-xs text-white rounded outline-none" 
                placeholder="0"
                value={reporte.vientoVel}
                onChange={(e) => setReporte({...reporte, vientoVel: e.target.value})}
              />
            </div>
          </div>

          <button className="w-full bg-orange-600 py-4 font-black text-black text-xs rounded hover:bg-orange-500 transition-colors shadow-[0_0_20px_rgba(234,88,12,0.3)]">
            {t.btnRegistrar}
          </button>
        </form>

        <div className="mt-10">
          <p className="text-[10px] text-zinc-700 font-bold uppercase mb-4 border-b border-zinc-900 pb-1 italic">{t.historial}</p>
          <div className="space-y-4">
            {alertas.length === 0 ? (
              <p className="text-[10px] text-zinc-800 text-center italic">No hay reportes guardados.</p>
            ) : (
              alertas.map(a => (
                <div key={a.id} className="bg-zinc-900/50 p-3 border-l-2 border-orange-600 rounded">
                  <div className="flex justify-between items-start">
                    <span className="text-orange-200 text-[11px] font-bold uppercase">{a.paraje}</span>
                    <span className="text-[8px] text-zinc-600">{a.hora}</span>
                  </div>
                  <p className="text-[10px] text-white mt-2 italic">
                    {t.avance} {calcularPropagacion(a.vientoDir)}
                  </p>
                  <p className="text-[9px] text-zinc-500 mt-1">{a.vientoVel} km/h</p>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default FuegoAyuukCompleto;