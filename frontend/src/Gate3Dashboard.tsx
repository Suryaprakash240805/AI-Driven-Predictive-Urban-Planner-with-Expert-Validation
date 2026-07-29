import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Check, X, AlertCircle, FileCheck } from 'lucide-react';
import { useAuthStore } from './store';

export function Gate3Dashboard() {
  const [projects, setProjects] = useState<any[]>([]);
  const token = useAuthStore(state => state.token);

  const fetchProjects = async () => {
    const res = await fetch('http://127.0.0.1:8000/projects/', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      // Filter for projects in gate_3_pending
      // Only engineers see this queue.
      setProjects(data.filter((p: any) => p.status === 'gate_3_pending'));
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleSignoff = async (projectId: number, status: string) => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}/final_signoff?status=${status}`, {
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
        <FileCheck className="w-5 h-5 text-blue-400" /> Gate 3 Final Sign-off Queue
      </h2>
      
      {projects.length === 0 ? (
        <div className="glass-panel p-8 text-center text-textMuted flex flex-col items-center">
          <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
          <p>No projects pending final sign-off.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {projects.map((project: any) => {
            const approvedLayout = project.layout_candidates.find((c:any) => c.status === 'approved');
            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={project.id} 
                className="glass-panel p-6 flex justify-between items-center"
              >
                <div>
                  <h3 className="font-semibold text-lg">{project.title} <span className="text-sm font-normal text-emerald-400 border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 rounded-full ml-2">Design Approved</span></h3>
                  <p className="text-sm text-textMuted mb-2">Final audit trail review required before output handoff.</p>
                  {approvedLayout && (
                    <div className="text-xs text-textMuted bg-black/20 p-2 rounded border border-white/5 inline-block">
                      Selected Candidate ID: {approvedLayout.id} | Score: {(approvedLayout.score * 100).toFixed(0)}
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleSignoff(project.id, 'rejected')}
                    className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition flex items-center gap-2"
                  >
                    <X className="w-4 h-4" /> Reject (Restart)
                  </button>
                  <button 
                    onClick={() => handleSignoff(project.id, 'approved')}
                    className="px-4 py-2 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30 transition flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" /> Final Approve
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  );
}
