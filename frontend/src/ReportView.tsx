import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText, CheckCircle, Download } from 'lucide-react';
import { useAuthStore } from './store';

export function ReportView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);
  const [project, setProject] = useState<any>(null);

  useEffect(() => {
    fetch(`http://127.0.0.1:8000/projects/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setProject(data));
  }, [id, token]);

  if (!project) return <div className="p-8 text-center">Loading Report...</div>;

  const approvedCand = project.layout_candidates?.find((c: any) => c.status === 'approved');

  const handleExport = async () => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${id}/export`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project_${id}_layout.svg`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col items-center">
      <div className="w-full max-w-5xl">
        <button onClick={() => navigate('/')} className="text-textMuted hover:text-white flex items-center gap-2 mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-10"
        >
          <div className="flex justify-between items-start mb-8 border-b border-white/10 pb-8">
            <div>
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 flex items-center gap-3">
                <FileText className="w-8 h-8 text-blue-400" /> Final Project Report
              </h1>
              <p className="text-textMuted mt-2 text-lg">{project.title} ({project.project_type})</p>
            </div>
            
            <button onClick={handleExport} className="btn-primary py-2 px-4 flex items-center gap-2">
              <Download className="w-4 h-4" /> Export SVG
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-semibold mb-4 text-emerald-400 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" /> Executive Summary
              </h2>
              <div className="p-6 rounded-xl bg-emerald-900/20 border border-emerald-500/20">
                <p className="text-textMuted leading-relaxed">
                  This project has successfully passed Gate 1 (Geospatial Verification), Gate 2 (Design Professional Selection), and Gate 3 (Final Engineering Sign-off).
                </p>
                <div className="mt-4 p-4 bg-black/30 rounded-lg border border-white/5 font-mono text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-textMuted">Project ID:</span> <span>{project.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-textMuted">Date:</span> <span>{new Date(project.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-textMuted">AI Score:</span> 
                    <span className="text-emerald-400">{(approvedCand?.score * 100).toFixed(0)} / 100</span>
                  </div>
                </div>
              </div>

              <h2 className="text-xl font-semibold mt-8 mb-4">AI Design Rationale</h2>
              <div className="p-6 rounded-xl bg-white/5 border border-white/10">
                <p className="text-textMuted italic">"{approvedCand?.rationale}"</p>
              </div>
              
              <h2 className="text-xl font-semibold mt-8 mb-4">Area Breakdown</h2>
              <div className="space-y-3 font-mono">
                <div className="flex justify-between p-3 rounded bg-white/5"><span>Total Area:</span> <span>{approvedCand?.geometry.metrics.total_area.toFixed(0)}m²</span></div>
                <div className="flex justify-between p-3 rounded bg-white/5"><span>Building Area:</span> <span>{approvedCand?.geometry.metrics.building_area.toFixed(0)}m²</span></div>
                <div className="flex justify-between p-3 rounded bg-white/5"><span>Road Area:</span> <span>{approvedCand?.geometry.metrics.road_area.toFixed(0)}m²</span></div>
                <div className="flex justify-between p-3 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><span>Garden/Green Area:</span> <span>{approvedCand?.geometry.metrics.garden_area.toFixed(0)}m²</span></div>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold mb-4">2D Spatial Layout</h2>
              <div className="h-[600px] w-full rounded-xl overflow-hidden border border-white/10 bg-[#0f172a]">
                {approvedCand && (
                  <LayoutPreview geometry={approvedCand.geometry} dimensions={project.land_parcel.dimensions} />
                )}
              </div>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
}

function LayoutPreview({ geometry, dimensions }: { geometry: any, dimensions: any }) {
  const width = dimensions?.width || 100;
  const length = dimensions?.length || 100;
  
  return (
    <svg viewBox={`0 0 ${width} ${length}`} className="w-full h-full object-contain p-2" style={{ backgroundColor: '#0B0F19' }}>
      <rect x="0" y="0" width={width} height={length} fill="#064e3b" />
      <rect x="0" y="0" width={width} height={length} fill="none" stroke="#475569" strokeWidth={Math.max(1, width/100)} />
      {geometry.road_segments?.map((road: any, i: number) => (
        <line key={`road-${i}`} x1={road.start.x} y1={road.start.y} x2={road.end.x} y2={road.end.y} stroke="#475569" strokeWidth={road.width} strokeLinecap="square" />
      ))}
      {geometry.buildings?.map((b: any, i: number) => (
        <rect key={`build-${i}`} x={b.x} y={b.y} width={b.width} height={b.length} fill="#94a3b8" stroke="#cbd5e1" strokeWidth={Math.max(0.5, width/200)} />
      ))}
      {geometry.entry_gate && <circle cx={geometry.entry_gate.x} cy={geometry.entry_gate.y} r={Math.max(2, width/50)} fill="#34d399" />}
      {geometry.exit_gate && <circle cx={geometry.exit_gate.x} cy={geometry.exit_gate.y} r={Math.max(2, width/50)} fill="#f87171" />}
    </svg>
  );
}
