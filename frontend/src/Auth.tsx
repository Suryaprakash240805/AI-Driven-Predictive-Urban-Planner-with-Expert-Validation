import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from './store';
import { User } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const setToken = useAuthStore(state => state.setToken);

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const res = await fetch('http://127.0.0.1:8000/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: tokenResponse.access_token, role })
        });
        
        if (!res.ok) throw new Error('Google authentication failed');
        
        const data = await res.json();
        setToken(data.access_token);
        navigate('/dashboard');
      } catch (err: any) {
        setError(err.message || 'An error occurred with Google Auth');
      }
    },
    onError: () => setError('Google authentication failed')
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (isLogin) {
        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);

        const res = await fetch('http://127.0.0.1:8000/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });
        
        if (!res.ok) throw new Error('Invalid credentials');
        
        const data = await res.json();
        setToken(data.access_token);
        navigate('/dashboard');
      } else {
        const res = await fetch('http://127.0.0.1:8000/users/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role })
        });
        
        if (!res.ok) throw new Error('Failed to register. Email may exist.');
        
        setIsLogin(true);
        setError('Registration successful! Please log in.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    }
  };

  const meshStyle = {
    backgroundColor: '#e0f2fe',
    backgroundImage: `
      radial-gradient(at 20% 30%, hsla(196,100%,65%,1) 0px, transparent 50%),
      radial-gradient(at 80% 20%, hsla(189,100%,56%,1) 0px, transparent 50%),
      radial-gradient(at 80% 80%, hsla(200,100%,70%,1) 0px, transparent 50%),
      radial-gradient(at 20% 80%, hsla(195,100%,50%,1) 0px, transparent 50%)
    `
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex p-4 relative z-[100]">
      
      {/* LEFT PANEL - The Brand Graphic */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="hidden lg:flex w-1/2 rounded-[2rem] relative overflow-hidden flex-col justify-between p-12 shadow-2xl" 
        style={meshStyle}
      >
        {/* Dotted Halftone Overlay to match screenshot */}
        <div 
          className="absolute inset-0 opacity-30 mix-blend-overlay" 
          style={{ backgroundImage: 'radial-gradient(#000 1.5px, transparent 1.5px)', backgroundSize: '8px 8px' }} 
        />
        
        {/* Top Brand Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 bg-[#18181b] rounded-xl flex items-center justify-center p-2.5 shadow-lg">
             <div className="grid grid-cols-2 gap-[3px] w-full h-full">
               <div className="bg-white rounded-sm"></div>
               <div className="bg-white rounded-sm"></div>
               <div className="bg-white rounded-sm"></div>
             </div>
          </div>
          <span className="font-bold text-2xl tracking-tight text-[#09090b]">UrbanPlanner</span>
        </div>

        {/* Bottom Headline */}
        <div className="relative z-10">
          <h1 className="text-[3.5rem] font-bold text-[#09090b] leading-[1.1] tracking-tight">
            AI Driven <br/> Predictive Urban Planner
          </h1>
        </div>
      </motion.div>

      {/* RIGHT PANEL - The Auth Form */}
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10"
      >
         <div className="w-full max-w-[480px]">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-10">{isLogin ? 'Sign in' : 'Sign up'}</h2>
            
            {/* Social Buttons */}
            <div className="space-y-4 mb-8">
               <button type="button" className="w-full bg-[#1f1f22] hover:bg-[#27272a] text-white border border-white/5 rounded-xl py-4 flex items-center justify-center gap-3 font-medium transition-colors text-base shadow-sm">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.26-.74 3.58-.79 1.76-.02 3.19.74 4.14 2.1-3.32 1.83-2.73 6.34.58 7.64-.81 1.74-2.11 3.5-3.38 3.22z"/><path d="M12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.02 4.47-3.74 4.25z"/></svg>
                  {isLogin ? 'Sign in with Apple' : 'Sign up with Apple'}
               </button>
               <button type="button" onClick={() => handleGoogleLogin()} className="w-full bg-[#1f1f22] hover:bg-[#27272a] text-white border border-white/5 rounded-xl py-4 flex items-center justify-center gap-3 font-medium transition-colors text-base shadow-sm">
                  <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  {isLogin ? 'Sign in with Google' : 'Sign up with Google'}
               </button>
            </div>

            <div className="flex items-center gap-4 mb-8">
              <div className="h-[1px] flex-1 bg-white/5"></div>
              <span className="text-sm text-zinc-500 lowercase">or</span>
              <div className="h-[1px] flex-1 bg-white/5"></div>
            </div>

            {error && (
              <div className={`p-3 rounded-lg mb-6 text-sm border ${error.includes('successful') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
               <input 
                 type="email" 
                 placeholder="Email" 
                 required
                 value={email}
                 onChange={e => setEmail(e.target.value)}
                 className="w-full bg-[#1f1f22] border border-white/5 rounded-xl px-5 py-4 text-base text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-sm" 
               />
               <input 
                 type="password" 
                 placeholder="Password" 
                 required
                 value={password}
                 onChange={e => setPassword(e.target.value)}
                 className="w-full bg-[#1f1f22] border border-white/5 rounded-xl px-5 py-4 text-base text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors shadow-sm" 
               />
               
               {!isLogin && (
                 <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                     <User className="h-5 w-5 text-zinc-500" />
                   </div>
                   <select 
                     value={role}
                     onChange={e => setRole(e.target.value)}
                     className="w-full bg-[#1f1f22] border border-white/5 rounded-xl py-4 pl-12 pr-5 text-base text-white focus:outline-none focus:border-zinc-500 transition-colors appearance-none shadow-sm"
                   >
                     <option value="user">Project Owner (User)</option>
                     <option value="engineer">Civil Engineer (Gate 1 & 3)</option>
                     <option value="designer">Design Expert (Gate 2)</option>
                   </select>
                 </div>
               )}
               
               <button type="submit" className="w-full bg-white hover:bg-zinc-200 text-[#09090b] rounded-xl py-4 text-base font-semibold transition-colors mt-4 shadow-sm">
                 {isLogin ? 'Sign in' : 'Create account'}
               </button>
            </form>

            <div className="mt-8 flex flex-col items-center gap-3 text-sm">
               {isLogin && <button className="text-[#3b82f6] hover:text-blue-400 transition-colors font-medium">Forgot password?</button>}
               
               <div className="text-zinc-400">
                 {isLogin ? "No account? " : "Already have an account? "}
                 <button onClick={() => setIsLogin(!isLogin)} className="text-[#3b82f6] hover:text-blue-400 transition-colors font-medium">
                   {isLogin ? "Sign up" : "Sign in"}
                 </button>
               </div>
            </div>

         </div>
      </motion.div>
    </div>
  );
}
