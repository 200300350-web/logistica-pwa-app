import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const truckIcon = L.divIcon({
  className: 'bg-transparent',
  html: '<div style="font-size: 32px; filter: drop-shadow(0px 2px 4px rgba(0,0,0,0.5));">🚚</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16]
});

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

// ==========================================
// VISTA DEL CLIENTE
// ==========================================
function ClientDashboard({ trackingNumber, onExit }) {
  const [orderData, setOrderData] = useState(null);
  const [view, setView] = useState('MAIN'); 
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [receiverName, setReceiverName] = useState('');
  
  // Estado para el modal de confirmación
  const [confirmDialog, setConfirmDialog] = useState(null);

  useEffect(() => {
    const orderRef = doc(db, 'entregas', trackingNumber);
    const unsubscribe = onSnapshot(orderRef, (docSnap) => {
      if (docSnap.exists()) {
        setOrderData(docSnap.data());
      } else {
        setOrderData({ status: 'NO_EXISTE' });
      }
    });
    return () => unsubscribe();
  }, [trackingNumber]);

  // Congela la acción y abre el modal si los datos son válidos
  const triggerConfirm = (type) => {
    if (type === 'RESCHEDULE' && !rescheduleTime) return alert("Selecciona un horario");
    if (type === 'OTHER' && receiverName.trim().length < 3) return alert("Ingresa nombre y apellido");
    setConfirmDialog(type);
  };

  // Ejecuta la escritura en la base de datos tras confirmar
  const executeConfirm = async () => {
    const type = confirmDialog;
    setConfirmDialog(null);
    const orderRef = doc(db, 'entregas', trackingNumber);
    
    if (type === 'AVAILABLE') {
      await setDoc(orderRef, { status: 'EN_RUTA', receiver: 'Titular' }, { merge: true });
    } else if (type === 'RESCHEDULE') {
      await setDoc(orderRef, { status: 'REPROGRAMADO', time: rescheduleTime }, { merge: true });
    } else if (type === 'OTHER') {
      await setDoc(orderRef, { status: 'EN_RUTA', receiver: receiverName }, { merge: true });
    }
  };

  if (!orderData) return <div className="text-center p-10">Cargando...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-4 flex flex-col items-center relative">
      {/* MODAL DE CONFIRMACIÓN */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm text-center shadow-2xl">
            <div className="text-5xl mb-4">⚠️</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">¿Estás seguro?</h3>
            <p className="text-gray-600 mb-6 text-sm">Confirma si deseas proceder con esta opción para la entrega de tu paquete.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDialog(null)} className="flex-1 bg-gray-200 text-gray-800 font-bold py-3 rounded-xl transition-all hover:bg-gray-300">
                Cancelar
              </button>
              <button onClick={executeConfirm} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl transition-all hover:bg-blue-700">
                Sí, confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-md flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-blue-600">Rastreo de Paquete</h1>
        <button onClick={onExit} className="text-red-500 font-bold text-sm">Salir</button>
      </div>

      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-200">
        <div className="bg-blue-600 p-4 text-white text-center">
          <p className="text-sm opacity-90">Guía:</p>
          <h2 className="text-2xl font-bold tracking-widest">{trackingNumber}</h2>
        </div>
        
        <div className="p-6 text-center">
          {orderData.status === 'NO_EXISTE' && (
            <p className="text-red-500 font-bold">Esta guía no existe o ya fue entregada.</p>
          )}

          {orderData.status === 'PENDIENTE' && view === 'MAIN' && (
            <div className="space-y-4">
              <div className="text-4xl mb-2">📦</div>
              <h2 className="text-xl font-bold text-gray-800 mb-4">Tu paquete está listo para entregarse</h2>
              <p className="text-sm text-gray-500 mb-4">Por favor, confirma cómo deseas recibirlo:</p>
              
              <button onClick={() => triggerConfirm('AVAILABLE')} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-xl shadow">
                1. Disponible para recibirlo
              </button>
              <button onClick={() => setView('RESCHEDULE')} className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-xl shadow">
                2. Reprogramar entrega
              </button>
              <button onClick={() => setView('OTHER')} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-xl shadow">
                3. Recibirá otra persona
              </button>
            </div>
          )}

          {orderData.status === 'PENDIENTE' && view === 'RESCHEDULE' && (
            <div className="space-y-4 text-left">
              <h3 className="font-bold text-lg text-gray-800 text-center">Reprogramar Entrega</h3>
              <label className="block text-sm font-medium text-gray-700">Selecciona el nuevo horario:</label>
              <select value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 bg-gray-50">
                <option value="">Seleccionar horario...</option>
                <option value="Hoy 12:00 PM - 2:00 PM">Hoy 12:00 PM - 2:00 PM</option>
                <option value="Hoy 4:00 PM - 6:00 PM">Hoy 4:00 PM - 6:00 PM</option>
                <option value="Mañana 9:00 AM - 12:00 PM">Mañana 9:00 AM - 12:00 PM</option>
              </select>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setView('MAIN')} className="flex-1 bg-gray-200 text-gray-800 font-bold py-3 rounded-xl">Volver</button>
                <button onClick={() => triggerConfirm('RESCHEDULE')} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl">Confirmar</button>
              </div>
            </div>
          )}

          {orderData.status === 'PENDIENTE' && view === 'OTHER' && (
            <div className="space-y-4 text-left">
              <h3 className="font-bold text-lg text-gray-800 text-center">Autorizar a otra persona</h3>
              <label className="block text-sm font-medium text-gray-700">Nombre y Apellido de quien recibe:</label>
              <input 
                type="text" 
                value={receiverName} 
                onChange={(e) => setReceiverName(e.target.value)} 
                placeholder="Ej. Juan Pérez" 
                className="w-full border border-gray-300 rounded-xl p-3 bg-gray-50 uppercase"
              />
              <div className="flex gap-2 mt-4">
                <button onClick={() => setView('MAIN')} className="flex-1 bg-gray-200 text-gray-800 font-bold py-3 rounded-xl">Volver</button>
                <button onClick={() => triggerConfirm('OTHER')} className="flex-1 bg-orange-600 text-white font-bold py-3 rounded-xl">Confirmar</button>
              </div>
            </div>
          )}

          {orderData.status === 'EN_RUTA' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-green-600">¡Tu paquete va en camino!</h2>
              {orderData.receiver !== 'Titular' && (
                <p className="text-sm bg-orange-100 text-orange-800 p-2 rounded-lg font-bold">Entregar a: {orderData.receiver}</p>
              )}
              {!orderData.location ? (
                <div className="py-8 animate-pulse"><div className="text-4xl mb-4">📡</div><p className="text-gray-600 font-bold">Conectando con el GPS...</p></div>
              ) : (
                <div className="w-full h-80 bg-gray-200 rounded-xl overflow-hidden border border-gray-300 relative z-0">
                  <MapContainer center={[orderData.location.lat, orderData.location.lng]} zoom={17} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[orderData.location.lat, orderData.location.lng]} icon={truckIcon} />
                    <MapCenterUpdater center={[orderData.location.lat, orderData.location.lng]} />
                  </MapContainer>
                </div>
              )}
            </div>
          )}

          {orderData.status === 'REPROGRAMADO' && (
            <div className="py-8 space-y-4">
              <div className="text-5xl">🗓️</div>
              <h2 className="text-2xl font-bold text-gray-800">Entrega Reprogramada</h2>
              <p className="text-gray-600">Tu entrega ha sido confirmada para:</p>
              <p className="font-bold text-lg text-blue-600">{orderData.time}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// VISTA DE LA EMPRESA / REPARTIDOR
// ==========================================
function DriverDashboard({ companyCode, onExit }) {
  const [guiaInput, setGuiaInput] = useState('');
  const [activeGuia, setActiveGuia] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [clientStatus, setClientStatus] = useState(null);
  const [clientData, setClientData] = useState(null);

  useEffect(() => {
    if (!activeGuia) return;
    const unsubscribe = onSnapshot(doc(db, 'entregas', activeGuia), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setClientStatus(data.status);
        setClientData(data);
      }
    });
    return () => unsubscribe();
  }, [activeGuia]);

  const iniciarViaje = async (e) => {
    e.preventDefault();
    if (!guiaInput) return;
    const guia = guiaInput.toUpperCase();
    const orderRef = doc(db, 'entregas', guia);
    await setDoc(orderRef, { status: 'PENDIENTE', location: null, empresa: companyCode });
    setActiveGuia(guia);
  };

  const notificarPorWhatsApp = () => {
    const url = "https://logistica-pwa-9de54.web.app";
    const mensaje = `📦 ¡Hola! Tu paquete de Logística está listo para entregarse.\n\nPor favor, ingresa al siguiente enlace para confirmar si estás disponible, si recibe otra persona o si deseas reprogramar:\n${url}\n\nIngresa tu número de guía: *${activeGuia}*`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const encenderGPS = () => {
    setIsTracking(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.watchPosition(
        (position) => {
          setDoc(doc(db, 'entregas', activeGuia), { 
            location: { lat: position.coords.latitude, lng: position.coords.longitude } 
          }, { merge: true });
        },
        (error) => {
          alert("Asegúrate de darle permiso de Ubicación a tu navegador.");
          setIsTracking(false);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-4 flex flex-col items-center">
      <div className="w-full max-w-md flex justify-between items-center mb-4 text-white">
        <h1 className="text-xl font-bold text-orange-500">Panel Repartidor</h1>
        <button onClick={onExit} className="text-red-400 font-bold text-sm">Cerrar Sesión</button>
      </div>

      <div className="bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-700 p-6">
        {!activeGuia ? (
          <form onSubmit={iniciarViaje} className="space-y-4">
            <h2 className="text-white font-bold text-lg mb-2">Ingresar nueva entrega</h2>
            <input type="text" value={guiaInput} onChange={(e) => setGuiaInput(e.target.value)} placeholder="Ej. GUIA-001" className="w-full bg-gray-900 text-white border border-gray-600 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 uppercase text-center font-bold" />
            <button type="submit" className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 px-4 rounded-xl">Crear Ruta de Entrega</button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="bg-gray-900 p-4 rounded-xl text-center border border-gray-600">
              <p className="text-gray-400 text-sm">Guía Activa:</p>
              <p className="text-2xl font-bold text-white tracking-widest">{activeGuia}</p>
            </div>

            {clientStatus === 'PENDIENTE' && (
              <div className="bg-yellow-900/50 border border-yellow-500 p-4 rounded-xl text-center animate-pulse">
                <p className="text-yellow-400 font-bold">Esperando confirmación del cliente...</p>
              </div>
            )}
            
            {clientStatus === 'REPROGRAMADO' && (
              <div className="bg-red-900/50 border border-red-500 p-4 rounded-xl text-center">
                <p className="text-red-400 font-bold text-lg">⚠️ Cliente Reprogramó</p>
                <p className="text-white mt-1">Horario: {clientData?.time}</p>
                <button onClick={() => {setActiveGuia(null); setGuiaInput('');}} className="mt-4 w-full bg-gray-700 text-white font-bold py-2 rounded-lg">Cerrar Guía</button>
              </div>
            )}

            {clientStatus === 'EN_RUTA' && clientData?.receiver !== 'Titular' && (
              <div className="bg-orange-900/50 border border-orange-500 p-4 rounded-xl text-center">
                <p className="text-orange-400 font-bold">⚠️ Recibirá otra persona:</p>
                <p className="text-white text-xl font-bold uppercase mt-1">{clientData?.receiver}</p>
              </div>
            )}

            <button onClick={notificarPorWhatsApp} className="w-full bg-green-500 hover:bg-green-400 text-white font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2">
              <span>💬</span> Enviar mensaje al cliente
            </button>

            {(clientStatus === 'EN_RUTA' || clientStatus === 'PENDIENTE') && !isTracking ? (
              <button onClick={encenderGPS} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2">
                <span>📍</span> Encender GPS y Transmitir
              </button>
            ) : isTracking ? (
              <div className="bg-blue-900/50 border border-blue-500 p-4 rounded-xl text-center animate-pulse">
                <p className="text-blue-400 font-bold">📡 Transmitiendo ubicación real...</p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// PANTALLA PRINCIPAL (PUERTAS DE ACCESO)
// ==========================================
export default function App() {
  const [loginMode, setLoginMode] = useState('CLIENT'); 
  const [loggedClientGuia, setLoggedClientGuia] = useState(null);
  const [loggedCompanyCode, setLoggedCompanyCode] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (loginMode === 'DRIVER') {
        const code = inputValue.toUpperCase();
        const docSnap = await getDoc(doc(db, 'clientes_b2b', code));
        if (docSnap.exists() && docSnap.data().activo === true) {
          setLoggedCompanyCode(code);
        } else {
          setError('Contraseña inválida.');
        }
      } else {
        if (inputValue.trim().length > 0) {
          setLoggedClientGuia(inputValue.toUpperCase());
        } else {
          setError('Ingresa un número de guía válido.');
        }
      }
    } catch (err) {
      setError('Error de conexión a internet.');
    }
    setIsLoading(false);
  };

  if (loggedClientGuia) return <ClientDashboard trackingNumber={loggedClientGuia} onExit={() => setLoggedClientGuia(null)} />;
  if (loggedCompanyCode) return <DriverDashboard companyCode={loggedCompanyCode} onExit={() => setLoggedCompanyCode(null)} />;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-100">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-sm border border-gray-200">
        <div className="flex bg-gray-200 p-1 rounded-xl mb-8">
          <button onClick={() => { setLoginMode('CLIENT'); setInputValue(''); setError(''); }} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${loginMode === 'CLIENT' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>📦 Rastrear</button>
          <button onClick={() => { setLoginMode('DRIVER'); setInputValue(''); setError(''); }} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${loginMode === 'DRIVER' ? 'bg-gray-800 shadow text-white' : 'text-gray-500'}`}>🏢 Empresa</button>
        </div>
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">{loginMode === 'CLIENT' ? 'Sigue tu paquete' : 'Acceso Operativo'}</h1>
          <p className="text-gray-500 text-sm mt-2">{loginMode === 'CLIENT' ? 'Ingresa el número de guía que te enviaron' : 'Ingresa la contraseña maestra'}</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder={loginMode === 'CLIENT' ? "Ej. GUIA-001" : "Contraseña"} className="w-full bg-gray-50 text-gray-900 border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 uppercase text-center font-bold tracking-widest" />
          {error && <p className="text-red-500 text-sm text-center font-bold">{error}</p>}
          <button type="submit" disabled={isLoading} className={`w-full font-bold py-3 px-4 rounded-xl transition-all text-white ${loginMode === 'CLIENT' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-800 hover:bg-gray-900'}`}>{isLoading ? 'Cargando...' : 'Entrar'}</button>
        </form>
      </div>
    </div>
  );
}