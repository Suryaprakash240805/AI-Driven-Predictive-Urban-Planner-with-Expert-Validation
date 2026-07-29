import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Check, X, AlertCircle, Sparkles, Layout } from 'lucide-react';
import { useAuthStore } from './store';

export function Gate2Dashboard() {
  const [projects, setProjects] = useState<any[]>([]);
  const token = useAuthStore(state => state.token);

  const fetchProjects = async () => {
    const res = await fetch('http://127.0.0.1:8000/projects/', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      // Filter for projects in gate_2_pending
      setProjects(data.filter((p: any) => p.status === 'gate_2_pending'));
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleVerify = async (projectId: number, candId: number, status: string) => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}/candidates/${candId}/verify?status=${status}`, {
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
        <Sparkles className="w-5 h-5 text-purple-400" /> Gate 2 Design Review Queue
      </h2>
      
      {projects.length === 0 ? (
        <div className="glass-panel p-8 text-center text-textMuted flex flex-col items-center">
          <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
          <p>No layouts pending design review.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {projects.map((project: any) => (
            <div key={project.id} className="glass-panel p-6">
              <h3 className="font-semibold text-lg mb-4">{project.title} - Candidate Layouts</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {project.layout_candidates.filter((c:any) => c.status === 'pending').map((cand: any, idx: number) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={cand.id} 
                    className="p-4 rounded-xl border border-white/10 bg-white/5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-lg text-primary">Option {chr(65 + idx)}</span>
                        <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded">Score: {(cand.score * 100).toFixed(0)}</span>
                      </div>
                      
                      <div className="my-4 h-48 w-full rounded-lg overflow-hidden border border-white/10 bg-[#0f172a]">
                        <LayoutPreview geometry={cand.geometry} dimensions={project.land_parcel.dimensions} />
                      </div>

                      <p className="text-xs text-textMuted mb-4">{cand.rationale}</p>
                      
                      {/* Mini viz of metrics */}
                      <div className="space-y-2 mb-4 text-xs font-mono">
                        <div className="flex justify-between"><span>Building Area:</span> <span>{cand.geometry.metrics.building_area.toFixed(0)}m²</span></div>
                        <div className="flex justify-between"><span>Road Area:</span> <span>{cand.geometry.metrics.road_area.toFixed(0)}m²</span></div>
                        <div className="flex justify-between text-emerald-400"><span>Garden/Green:</span> <span>{cand.geometry.metrics.garden_area.toFixed(0)}m²</span></div>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 mt-4">
                      <button 
                        onClick={() => handleVerify(project.id, cand.id, 'rejected')}
                        className="flex-1 py-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition flex justify-center items-center gap-1 text-sm"
                      >
                        <X className="w-4 h-4" /> Reject
                      </button>
                      <button 
                        onClick={() => handleVerify(project.id, cand.id, 'approved')}
                        className="flex-1 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition flex justify-center items-center gap-1 text-sm font-medium"
                      >
                        <Check className="w-4 h-4" /> Select
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LayoutPreview({ geometry, dimensions }: { geometry: any, dimensions: any }) {
  const width = dimensions?.width || 100;
  const length = dimensions?.length || 100;
  
  return (
    <svg viewBox={`0 0 ${width} ${length}`} className="w-full h-full object-contain p-2" style={{ backgroundColor: '#0B0F19' }}>
      {/* Background (Garden/Unused) */}
      <rect x="0" y="0" width={width} height={length} fill="#064e3b" />
      
      {/* Boundary Wall */}
      <rect x="0" y="0" width={width} height={length} fill="none" stroke="#475569" strokeWidth={Math.max(1, width/100)} />
      
      {/* Roads */}
      {geometry.road_segments?.map((road: any, i: number) => (
        <line 
          key={`road-${i}`} 
          x1={road.start.x} y1={road.start.y} 
          x2={road.end.x} y2={road.end.y} 
          stroke="#475569" 
          strokeWidth={road.width} 
          strokeLinecap="square" 
        />
      ))}
      
      {/* Buildings */}
      {geometry.buildings?.map((b: any, i: number) => (
        <rect 
          key={`build-${i}`} 
          x={b.x} y={b.y} 
          width={b.width} height={b.length} 
          fill="#94a3b8" 
          stroke="#cbd5e1" 
          strokeWidth={Math.max(0.5, width/200)} 
        />
      ))}
      
      {/* Gates */}
      {geometry.entry_gate && (
        <circle cx={geometry.entry_gate.x} cy={geometry.entry_gate.y} r={Math.max(2, width/50)} fill="#34d399" />
      )}
      {geometry.exit_gate && (
        <circle cx={geometry.exit_gate.x} cy={geometry.exit_gate.y} r={Math.max(2, width/50)} fill="#f87171" />
      )}
    </svg>
  );
}

function chr(code: number) {
  return String.fromCharCode(code);
}
