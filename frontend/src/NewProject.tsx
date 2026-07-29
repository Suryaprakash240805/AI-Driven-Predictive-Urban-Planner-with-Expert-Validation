import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Expand, Save, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from './store';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix for default Leaflet icon paths in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapClickHandler({ setLat, setLng, position, setPosition }: { setLat: (lat: string) => void, setLng: (lng: string) => void, position: L.LatLng | null, setPosition: (p: L.LatLng) => void }) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      setLat(e.latlng.lat.toFixed(6));
      setLng(e.latlng.lng.toFixed(6));
    },
  });
  return position === null ? null : <Marker position={position} />;
}

export function NewProject() {
  const [title, setTitle] = useState('');
  const [projectType, setProjectType] = useState('private');
  const [width, setWidth] = useState('');
  const [length, setLength] = useState('');
  const [lat, setLat] = useState('28.6139');
  const [lng, setLng] = useState('77.2090');
  const [position, setPosition] = useState<L.LatLng | null>(L.latLng(28.6139, 77.2090));
  
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      project_type: projectType,
      land_parcel: {
        coordinates: [{ lat: parseFloat(lat), lng: parseFloat(lng) }],
        dimensions: { width: parseFloat(width), length: parseFloat(length), area: parseFloat(width) * parseFloat(length) }
      }
    };

    const res = await fetch('http://127.0.0.1:8000/projects/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      navigate('/');
    } else {
      alert("Error submitting parcel.");
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col items-center">
      <div className="w-full max-w-[1400px]">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/')} className="text-textMuted hover:text-white flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <div>
            <h1 className="text-2xl font-bold text-right">Submit Land Parcel</h1>
            <p className="text-textMuted text-right text-sm">Enter your project details and pick your exact land coordinates.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: THE MAP CARD */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-8 glass-panel p-2 flex flex-col h-[70vh] min-h-[600px] w-full"
          >
            <div className="flex-grow w-full rounded-xl overflow-hidden relative z-0 h-full">
              <MapContainer center={[28.6139, 77.2090]} zoom={12} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapClickHandler setLat={setLat} setLng={setLng} position={position} setPosition={setPosition} />
              </MapContainer>
              <div className="absolute top-4 left-4 z-[400] bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10 shadow-lg pointer-events-none">
                <p className="text-sm font-medium text-white flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> Interactive Location Map</p>
                <p className="text-xs text-textMuted mt-1">Click anywhere to place your land parcel pin.</p>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: THE FORM CARD */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-4 glass-panel p-8 flex flex-col space-y-6"
          >
            <div>
              <label className="block text-sm font-medium text-textMuted mb-1">Project Title</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-4 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-colors" placeholder="e.g., Green Valley Villa" />
            </div>

            <div>
              <label className="block text-sm font-medium text-textMuted mb-1">Project Type</label>
              <select value={projectType} onChange={e => setProjectType(e.target.value)} className="w-full bg-surface border border-white/10 rounded-lg py-2 px-4 focus:border-primary/50">
                <option value="private">Private House Construction</option>
                <option value="complex">Residential Complex</option>
                <option value="commercial">Commercial Land Use</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Latitude</label>
                <input type="number" step="any" required value={lat} onChange={e => { setLat(e.target.value); if(e.target.value && lng) setPosition(L.latLng(parseFloat(e.target.value), parseFloat(lng))); }} className="w-full bg-transparent border-b border-white/20 py-1 focus:outline-none focus:border-primary" placeholder="28.6139" />
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Longitude</label>
                <input type="number" step="any" required value={lng} onChange={e => { setLng(e.target.value); if(e.target.value && lat) setPosition(L.latLng(parseFloat(lat), parseFloat(e.target.value))); }} className="w-full bg-transparent border-b border-white/20 py-1 focus:outline-none focus:border-primary" placeholder="77.2090" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-textMuted mb-1 flex items-center gap-2"><Expand className="w-4 h-4 text-secondary" /> Width (m)</label>
                <input type="number" required value={width} onChange={e => setWidth(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-4 focus:border-primary/50" placeholder="30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-textMuted mb-1 flex items-center gap-2"><Expand className="w-4 h-4 text-secondary" /> Length (m)</label>
                <input type="number" required value={length} onChange={e => setLength(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-4 focus:border-primary/50" placeholder="40" />
              </div>
            </div>

            <div className="pt-4 mt-auto">
              <button type="submit" className="w-full btn-primary flex justify-center items-center gap-2 py-3 text-lg font-semibold shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                <Save className="w-5 h-5" /> Submit for Verification
              </button>
            </div>
          </motion.div>
          
        </form>
      </div>
    </div>
  );
}
