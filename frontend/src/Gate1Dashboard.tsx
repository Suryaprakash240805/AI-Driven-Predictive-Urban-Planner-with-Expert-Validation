import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Check, X, AlertCircle } from 'lucide-react';
import { useAuthStore } from './store';

export function Gate1Dashboard() {
  const [projects, setProjects] = useState([]);
  const token = useAuthStore(state => state.token);

  const fetchProjects = async () => {
    const res = await fetch('http://127.0.0.1:8000/projects/', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      setProjects(data);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleVerify = async (projectId: number, status: string) => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}/verify?status=${status}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      fetchProjects();
    }
  };

  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-yellow-400" /> Gate 1 Verification Queue
      </h2>
      
      {projects.length === 0 ? (
        <div className="glass-panel p-8 text-center text-textMuted flex flex-col items-center">
          <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
          <p>No parcels pending verification.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {projects.filter((p: any) => p.land_parcel?.verification_status === 'pending').map((project: any) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={project.id} 
              className="glass-panel p-6 flex justify-between items-center"
            >
              <div>
                <h3 className="font-semibold text-lg">{project.title}</h3>
                <p className="text-sm text-textMuted mb-2">Type: {project.project_type}</p>
                <div className="flex gap-4 text-xs font-mono bg-black/30 p-2 rounded-lg border border-white/5">
                  <span>Lat: {project.land_parcel?.coordinates?.[0]?.lat}</span>
                  <span>Lng: {project.land_parcel?.coordinates?.[0]?.lng}</span>
                  <span>Dim: {project.land_parcel?.dimensions?.width}m x {project.land_parcel?.dimensions?.length}m</span>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => handleVerify(project.id, 'rejected')}
                  className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition flex items-center gap-2"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
                <button 
                  onClick={() => handleVerify(project.id, 'verified')}
                  className="px-4 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> Verify
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
