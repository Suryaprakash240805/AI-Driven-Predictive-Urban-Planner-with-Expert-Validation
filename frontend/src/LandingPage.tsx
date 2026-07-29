import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Map } from 'lucide-react';
import ShinyText from './ShinyText';
import BorderGlow from './BorderGlow';

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="cursor-pointer group flex flex-col items-center text-center"
        onClick={() => navigate('/auth')}
      >
        <BorderGlow
          className="w-24 h-24 mb-8 transition-transform duration-500 group-hover:scale-110"
          borderRadius={24}
          edgeSensitivity={40}
          glowColor="217 91 60"
          backgroundColor="rgba(255, 255, 255, 0.05)"
          glowRadius={35}
          animated={true}
        >
          <div className="w-full h-full flex items-center justify-center rounded-3xl group-hover:bg-primary/20 transition-all duration-500 backdrop-blur-md">
            <Map className="text-white group-hover:text-primary w-12 h-12 transition-colors duration-500" />
          </div>
        </BorderGlow>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight drop-shadow-2xl mb-4 group-hover:scale-105 transition-transform duration-500">
          <ShinyText
            text={<>AI Driven Predictive<br/>Urban Planner</>}
            speed={3}
            delay={0}
            color="#ffffff"
            shineColor="#3B82F6"
            spread={120}
            direction="left"
          />
        </h1>
        
        <p className="text-textMuted text-lg tracking-widest uppercase mt-6 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center gap-2">
          Click to enter <span className="text-primary">→</span>
        </p>
      </motion.div>
    </div>
  );
}
