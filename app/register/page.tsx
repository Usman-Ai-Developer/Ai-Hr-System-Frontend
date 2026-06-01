'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Sparkles, ArrowRight, User, Briefcase } from 'lucide-react';

// ---------- Neural Network Animation (same as home page) ----------
const NeuralNetworkAnimation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const nodesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    baseColor: { r: number; g: number; b: number };
    intensityPhase: number;
    isCentral: boolean;
  }>>([]);
  const dimsRef = useRef({ width: 0, height: 0 });
  const mousePosRef = useRef<{ x: number; y: number } | null>(null);

  const getBrainPoint = (width: number, height: number, index: number, total: number) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const t = index / total;
    let x, y;
    if (t < 0.6) {
      const angle = Math.random() * Math.PI * 2;
      const radX = (0.2 + Math.random() * 0.3) * width;
      const radY = (0.2 + Math.random() * 0.3) * height;
      x = centerX + Math.cos(angle) * radX;
      y = centerY + Math.sin(angle) * radY * 0.9;
    } else if (t < 0.8) {
      const angle = Math.random() * Math.PI * 0.8 + Math.PI * 0.6;
      const radX = (0.4 + Math.random() * 0.2) * width;
      const radY = (0.3 + Math.random() * 0.25) * height;
      x = centerX - Math.abs(Math.cos(angle) * radX);
      y = centerY + Math.sin(angle) * radY * 0.8;
    } else {
      const angle = Math.random() * Math.PI * 0.8 - Math.PI * 0.2;
      const radX = (0.4 + Math.random() * 0.2) * width;
      const radY = (0.3 + Math.random() * 0.25) * height;
      x = centerX + Math.abs(Math.cos(angle) * radX);
      y = centerY + Math.sin(angle) * radY * 0.8;
    }
    x += (Math.random() - 0.5) * 15;
    y += (Math.random() - 0.5) * 15;
    x = Math.min(Math.max(x, 15), width - 15);
    y = Math.min(Math.max(y, 15), height - 15);
    return { x, y };
  };

  const initNodes = (width: number, height: number) => {
    const nodeCount = Math.min(350, Math.floor(width * height / 3000));
    const nodes = [];
    for (let i = 0; i < nodeCount; i++) {
      const { x, y } = getBrainPoint(width, height, i, nodeCount);
      const isCentral = (Math.abs(x - width/2) < width*0.3 && Math.abs(y - height/2) < height*0.3);
      let r, g, b;
      if (isCentral) {
        r = 200 + Math.random() * 55;
        g = 100 + Math.random() * 100;
        b = 50 + Math.random() * 80;
      } else {
        r = 50 + Math.random() * 80;
        g = 100 + Math.random() * 100;
        b = 180 + Math.random() * 75;
      }
      nodes.push({
        x, y,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        radius: 2.5 + Math.random() * 3,
        baseColor: { r, g, b },
        intensityPhase: Math.random() * Math.PI * 2,
        isCentral,
      });
    }
    nodesRef.current = nodes;
  };

  const updateNodes = (width: number, height: number) => {
    const nodes = nodesRef.current;
    for (let node of nodes) {
      node.x += node.vx;
      node.y += node.vy;
      if (node.x < 5) { node.x = 5; node.vx *= -0.7; }
      if (node.x > width - 5) { node.x = width - 5; node.vx *= -0.7; }
      if (node.y < 5) { node.y = 5; node.vy *= -0.7; }
      if (node.y > height - 5) { node.y = height - 5; node.vy *= -0.7; }
      node.vx += (Math.random() - 0.5) * 0.02;
      node.vy += (Math.random() - 0.5) * 0.02;
      const maxSpeed = 0.5;
      node.vx = Math.min(maxSpeed, Math.max(-maxSpeed, node.vx));
      node.vy = Math.min(maxSpeed, Math.max(-maxSpeed, node.vy));
      node.intensityPhase += 0.015;
    }
  };

  const draw = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);
    const nodes = nodesRef.current;
    if (nodes.length === 0) return;

    const connectionDistance = Math.min(width, height) * 0.22;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < connectionDistance) {
          const intensityI = 0.6 + Math.sin(nodes[i].intensityPhase) * 0.4;
          const intensityJ = 0.6 + Math.sin(nodes[j].intensityPhase) * 0.4;
          const opacity = (1 - distance / connectionDistance) * 0.35 * (intensityI + intensityJ) / 2;
          const r = (nodes[i].baseColor.r + nodes[j].baseColor.r) / 2;
          const g = (nodes[i].baseColor.g + nodes[j].baseColor.g) / 2;
          const b = (nodes[i].baseColor.b + nodes[j].baseColor.b) / 2;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      }
    }

    for (const node of nodes) {
      const intensity = 0.5 + Math.sin(node.intensityPhase) * 0.5;
      let r = node.baseColor.r + (node.isCentral ? intensity * 60 : intensity * 30);
      let g = node.baseColor.g + intensity * 50;
      let b = node.baseColor.b + intensity * 25;
      r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);

      const glowRadius = node.radius * 2.5;
      const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, glowRadius);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(node.x - node.radius * 0.2, node.y - node.radius * 0.2, node.radius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + intensity * 0.5})`;
      ctx.fill();
    }

    if (mousePosRef.current) {
      const { x: mx, y: my } = mousePosRef.current;
      for (const node of nodes) {
        const dx = node.x - mx;
        const dy = node.y - my;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 80) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(mx, my);
          ctx.strokeStyle = `rgba(255, 200, 100, ${0.5 * (1 - distance / 80)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, node.radius * 3);
          gradient.addColorStop(0, `rgba(255, 200, 100, 0.35)`);
          gradient.addColorStop(1, 'rgba(255, 200, 100, 0)');
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }
      }
    }
  }, []);

  const animate = useCallback(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = dimsRef.current.width;
    const height = dimsRef.current.height;
    if (width === 0 || height === 0) return;
    updateNodes(width, height);
    draw(ctx, width, height);
    animationRef.current = requestAnimationFrame(animate);
  }, [draw]);

  const setupCanvas = useCallback(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width === 0 || height === 0) return;
    canvas.width = width;
    canvas.height = height;
    dimsRef.current = { width, height };
    initNodes(width, height);
  }, []);

  useEffect(() => {
    setupCanvas();

    const handleResize = () => setupCanvas();

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        mousePosRef.current = { x, y };
      } else {
        mousePosRef.current = null;
      }
    };

    const handleMouseLeave = () => {
      mousePosRef.current = null;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      if (animationRef.current !== undefined) cancelAnimationFrame(animationRef.current);
    };
  }, [setupCanvas, animate]);

  return (
    <div ref={containerRef} className="fixed inset-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full block" style={{ background: 'transparent' }} />
    </div>
  );
};

// ---------- Register Page with Light Background Panel ----------
export default function RegisterPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      {/* Full-page neural network background */}
      <NeuralNetworkAnimation />

      {/* Back to home button - using candidate button style */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/">
<Button 
  variant="outline" 
  className="border-2 border-[#1A1F71] text-[#1A1F71] hover:bg-[#1A1F71]/5 rounded-full px-5 cursor-pointer">
                ← Back to Home
          </Button>
        </Link>
      </div>

      {/* Light background panel to make content prominent */}
      <div className="relative z-10 w-full max-w-md bg-white/30 backdrop-blur-sm rounded-3xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] flex items-center justify-center shadow-md mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[#1A1F71] mb-2">Create an Account</h1>
          <p className="text-[#707070]">Choose your account type to get started</p>
        </div>

        <div className="space-y-4">
          <Link href="/register/candidate" className="block">
            <Button className="w-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full py-6 text-lg shadow-md hover:shadow-xl transition-all group cursor-pointer">
              <User className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              I'm a Candidate
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>

          <Link href="/register/hr" className="block">
            <Button variant="outline" className="w-full border-2 border-[#1A1F71] text-[#1A1F71] hover:bg-[#1A1F71]/5 rounded-full py-6 text-lg shadow-md hover:shadow-xl transition-all group cursor-pointer">
              <Briefcase className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              I'm an HR Recruiter
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

        <p className="text-center text-sm text-[#707070] mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-[#00CFC8] font-medium hover:underline cursor-pointer">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}