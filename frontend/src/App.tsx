import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Map, Layers, ShieldCheck, LogOut, Plus, Zap, Download, Trash2, FileText } from 'lucide-react';
import { AuthPage } from './Auth';
import { NewProject } from './NewProject';
import { Gate1Dashboard } from './Gate1Dashboard';
import { Gate2Dashboard } from './Gate2Dashboard';
import { Gate3Dashboard } from './Gate3Dashboard';
import { ReportView } from './ReportView';
import { LandingPage } from './LandingPage';
import Prism from './Prism';
import { useAuthStore } from './store';
import { useEffect, useState, useRef } from 'react';
import { jwtDecode } from 'jwt-decode';
import { ParticleCard, GlobalSpotlight } from './MagicBento';

function Dashboard() {
  const logout = useAuthStore(state => state.logout);
  const token = useAuthStore(state => state.token);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);
  const [userRole, setUserRole] = useState('user');
  const [userEmail, setUserEmail] = useState('');
  const gridRef = useRef<HTMLElement>(null);

  const fetchData = () => {
    fetch('http://127.0.0.1:8000/users/me', {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => res.json()).then(data => {
      setUserRole(data.role);
      setUserEmail(data.email);
    });

    fetch('http://127.0.0.1:8000/projects/', {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => res.json()).then(data => setProjects(data));
  };

  useEffect(() => {
    if (token) {
      try {
        fetchData();
      } catch (e) {}
    }
  }, [token]);

  const handleGenerate = async (projectId: number) => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}/generate`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      fetchData(); // refresh to show updated status
    }
  };

  const handleExport = async (projectId: number) => {
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}/export`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project_${projectId}_layout.svg`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const handleDelete = async (projectId: number) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    const res = await fetch(`http://127.0.0.1:8000/projects/${projectId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      fetchData();
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col items-center">
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-6xl flex justify-between items-center mb-12 glass-panel px-8 py-4"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Map className="text-primary w-5 h-5" />
          </div>
          <span className="font-bold text-xl hidden sm:inline-block">
            AI Driven Predictive Urban Planner
          </span>
          <span className="ml-4 text-xs px-2 py-1 bg-white/10 rounded-full border border-white/20 uppercase tracking-wider">{userRole}</span>
        </div>
        <nav className="flex gap-6 items-center">
          {userEmail.endsWith('@gmail.com') && (
            <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-zinc-300">
               <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
               {userEmail}
            </div>
          )}
          <Link to="/" className="text-textMuted hover:text-white transition-colors">Projects</Link>
          <button onClick={logout} className="text-red-400 hover:text-red-300 transition-colors flex items-center gap-1">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </nav>
      </motion.header>

      <main className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-6 bento-section" ref={gridRef}>
        <GlobalSpotlight gridRef={gridRef} glowColor="59, 130, 246" />
        
        <div className="col-span-2">
          {userRole === 'engineer' && (
            <>
              <Gate1Dashboard />
              <Gate3Dashboard />
            </>
          )}
          
          {userRole === 'designer' && <Gate2Dashboard />}
          
          {userRole === 'user' && (
            <ParticleCard 
              className="p-6 magic-bento-card magic-bento-card--border-glow h-full"
              glowColor="59, 130, 246"
              style={{ '--glow-color': '59, 130, 246', backgroundColor: '#120F17' }}
              enableTilt={false}
              clickEffect={true}
              enableMagnetism={false}
              particleCount={12}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Layers className="w-5 h-5 text-primary" /> My Land Parcels
                </h2>
                <button onClick={() => navigate('/new')} className="btn-primary py-1.5 px-3 text-sm flex items-center gap-1">
                  <Plus className="w-4 h-4" /> New
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="h-64 border border-white/5 rounded-xl bg-black/20 flex flex-col items-center justify-center text-textMuted">
                  <Map className="w-12 h-12 mb-4 opacity-50" />
                  <p>No parcels submitted yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((p: any) => (
                    <div key={p.id} className="p-4 rounded-xl border border-white/10 bg-white/5 flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold">{p.title}</h3>
                        <p className="text-sm text-textMuted">Status: <span className="text-yellow-400">{p.status === 'draft' ? p.land_parcel?.verification_status : p.status}</span></p>
                      </div>
                      
                      {p.status === 'stage_a_ready' && (
                        <button onClick={() => handleGenerate(p.id)} className="px-3 py-1.5 rounded bg-blue-500/20 text-blue-400 text-sm flex items-center gap-1 hover:bg-blue-500/30 transition">
                          <Zap className="w-4 h-4" /> Generate Layouts
                        </button>
                      )}
                      
                      {p.status === 'final_approved' && (
                        <div className="flex gap-2">
                          <button onClick={() => navigate(`/report/${p.id}`)} className="px-3 py-1.5 rounded bg-blue-500/20 text-blue-400 text-sm flex items-center gap-1 hover:bg-blue-500/30 transition">
                            <FileText className="w-4 h-4" /> View Full Report
                          </button>
                          <button onClick={() => handleExport(p.id)} className="px-3 py-1.5 rounded bg-emerald-500/20 text-emerald-400 text-sm flex items-center gap-1 hover:bg-emerald-500/30 transition">
                            <Download className="w-4 h-4" /> Export 2D Plan
                          </button>
                        </div>
                      )}
                      
                      <button onClick={() => handleDelete(p.id)} className="p-2 ml-2 rounded text-textMuted hover:text-red-400 hover:bg-red-500/10 transition" title="Delete Project">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </ParticleCard>
          )}
        </div>

        <ParticleCard 
          className="p-6 flex flex-col gap-4 h-fit magic-bento-card magic-bento-card--border-glow"
          glowColor="59, 130, 246"
          style={{ '--glow-color': '59, 130, 246', backgroundColor: '#120F17' }}
          enableTilt={false}
          clickEffect={true}
          enableMagnetism={false}
          particleCount={6}
        >
          <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-secondary" /> Workflow Stats
          </h2>
          
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
            <p className="text-3xl font-bold text-white">{projects.length}</p>
            <p className="text-sm text-textMuted">Total Projects</p>
          </div>
        </ParticleCard>
      </main>
    </div>
  )
}

function ProtectedRoute({ children }: { children: JSX.Element }) {
  const token = useAuthStore(state => state.token);
  if (!token) {
    return <Navigate to="/auth" />;
  }
  return children;
}

import { GoogleOAuthProvider } from '@react-oauth/google';

function App() {
  const GOOGLE_CLIENT_ID = "542355772987-gubguj3t71e4jchn9cgqgovcte9s25k6.apps.googleusercontent.com";

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="fixed inset-0 -z-10" style={{ width: '100%', height: '100vh', position: 'fixed', top: 0, left: 0 }}>
        <Prism
          animationType="rotate"
          timeScale={0.5}
          height={3.5}
          baseWidth={5.5}
          scale={3.6}
          hueShift={0}
          colorFrequency={1}
          noise={0}
          glow={1}
        />
      </div>
      <Router>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/new" element={
            <ProtectedRoute>
              <NewProject />
            </ProtectedRoute>
          } />
          <Route path="/report/:id" element={
            <ProtectedRoute>
              <ReportView />
            </ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/" element={<LandingPage />} />
        </Routes>
      </Router>
    </GoogleOAuthProvider>
  )
}

export default App;
