'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Mic, Brain, FileText, BarChart3, Sparkles,
  CheckCircle, ArrowRight, Star, Shield, Zap,
  Globe, Award, Users, ChevronRight,
  Mail, Phone, MapPin, Cpu, Network
} from 'lucide-react';

// Full-page Neural Network Animation (remains behind everything)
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

export default function HomePage() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (status === 'success' && user) {
      const destination = user.role === 'hr' ? '/hr/dashboard' : '/candidate/jobs';
      router.replace(destination);
    }
  }, [user, status, router]);

  if (status === 'pending') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#EFFFFF] via-white to-white">
        <div className="text-lg text-[#707070]">Loading...</div>
      </div>
    );
  }
  if (user) return null;

  const features = [
    { icon: <FileText className="w-8 h-8" />, title: "Resume Parsing", description: "Candidates upload PDF resumes and our AI instantly extracts skills, experience, and qualifications.", color: "from-[#00CFC8] to-[#1A1F71]" },
    { icon: <Brain className="w-8 h-8" />, title: "AI-Generated Questions", description: "Personalized interview questions based on job requirements and candidate’s background.", color: "from-[#27AE60] to-[#00CFC8]" },
    { icon: <Mic className="w-8 h-8" />, title: "Video Interviews", description: "Record answers at your own pace. Our AI transcribes and analyses responses automatically.", color: "from-[#F2C94C] to-[#27AE60]" },
    { icon: <BarChart3 className="w-8 h-8" />, title: "Smart Scoring", description: "Instant scores on communication, relevance, confidence, and overall fit for HR review.", color: "from-[#1A1F71] to-[#00CFC8]" }
  ];

  const stats = [
    { value: "10K+", label: "Active Users", icon: <Users className="w-5 h-5" /> },
    { value: "98%", label: "Customer Satisfaction", icon: <Award className="w-5 h-5" /> },
    { value: "50K+", label: "Interviews Conducted", icon: <Mic className="w-5 h-5" /> },
    { value: "4.9", label: "User Rating", icon: <Star className="w-5 h-5" /> }
  ];

  const testimonials = [
    { name: "Sarah Johnson", role: "HR Manager at TechCorp", content: "This platform transformed our hiring process. We now screen candidates 3x faster with AI-powered interviews and get better insights.", rating: 5, image: "https://randomuser.me/api/portraits/women/68.jpg" },
    { name: "Michael Chen", role: "Recruiting Lead at InnovateTech", content: "The resume parsing and automatic question generation save us hours every week. Highly recommended for any HR team.", rating: 5, image: "https://randomuser.me/api/portraits/men/32.jpg" },
    { name: "Emily Rodriguez", role: "Talent Acquisition at GlobalSoft", content: "Candidates love the flexibility of pre-recorded video interviews. The AI evaluation helps us make data-driven hiring decisions.", rating: 5, image: "https://randomuser.me/api/portraits/women/45.jpg" }
  ];

  const faqs = [
    { q: "How does the AI interview work?", a: "HR creates job postings with required skills. Candidates apply and receive personalised AI-generated questions. They record video answers, and our AI evaluates communication, relevance, and confidence." },
    { q: "Is candidate data secure?", a: "Yes. All video recordings are automatically deleted after evaluation. Only transcripts and scores are stored. We never share data with third parties." },
    { q: "Can HR customise the interview questions?", a: "Questions are generated automatically based on job description and candidate’s resume, but HR can also edit them manually if needed." },
    { q: "How accurate is the AI scoring?", a: "Our system uses advanced language models and emotion detection to provide consistent, unbiased evaluations. HR always makes the final decision." }
  ];

  return (
    <div className="min-h-screen relative">
      {/* Full‑page background animation – behind everything */}
      <NeuralNetworkAnimation />

      {/* Navigation – semi‑transparent to let neurons peek through */}
      <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50 border-b border-[#E5E5E5] shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] flex items-center justify-center shadow-md">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-[#1A1F71]">AI HR System</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-[#707070] hover:text-[#00CFC8] transition-colors cursor-pointer">Features</a>
            <a href="#how-it-works" className="text-[#707070] hover:text-[#00CFC8] transition-colors cursor-pointer">How It Works</a>
            <a href="#testimonials" className="text-[#707070] hover:text-[#00CFC8] transition-colors cursor-pointer">Testimonials</a>
            <a href="#faq" className="text-[#707070] hover:text-[#00CFC8] transition-colors cursor-pointer">FAQ</a>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => router.push('/login')} className="rounded-full cursor-pointer">Login</Button>
            <Button className="bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full px-6 shadow-md hover:shadow-lg transition-all cursor-pointer" onClick={() => router.push('/register')}>Get Started</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section – solid white background to completely block the animation (bounce back) */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="bg-white/90 rounded-3xl p-8 shadow-xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#00CFC8]/10 rounded-full mb-6">
                <Zap className="w-4 h-4 text-[#00CFC8]" />
                <span className="text-[#00CFC8] font-medium">AI-Powered Hiring Platform</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-[#1A1F71] mb-6 leading-tight">
                Hire Smarter with <span className="text-[#00CFC8]">AI</span> Interviews
              </h1>
              <p className="text-xl text-[#707070] mb-8 leading-relaxed">
                Automate your recruitment pipeline: resume parsing, AI-generated questions, video interviews, and smart candidate scoring—all in one platform.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button className="bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all cursor-pointer" onClick={() => router.push('/register/hr')}>
                  Start Hiring Now <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button variant="outline" className="rounded-full px-8 py-6 text-lg border-2 border-[#00CFC8] text-[#00CFC8] hover:bg-[#00CFC8]/10 cursor-pointer" onClick={() => router.push('/register/candidate')}>
                  Join as Candidate <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </div>
            {/* Right side can be empty or a decorative element – the animation appears behind this whole section, but the left column's solid background blocks it */}
            <div className="hidden md:block"></div>
          </div>
        </div>
      </section>

      {/* The rest of the sections keep semi‑transparent backgrounds so the animation shines through */}
      <section className="py-12 px-6 bg-white/80 backdrop-blur-sm border-y border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-[#00CFC8]/10 flex items-center justify-center text-[#00CFC8] mb-3">{stat.icon}</div>
                <div className="text-3xl font-bold text-[#1A1F71]">{stat.value}</div>
                <div className="text-sm text-[#707070]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-6 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-[#1A1F71] mb-4">Powerful Recruitment Tools</h2>
            <p className="text-xl text-[#707070] max-w-2xl mx-auto">Everything you need to find the best candidates faster</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:border-[#00CFC8] transition-all hover:shadow-xl group bg-white/90 backdrop-blur-sm">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-5 text-white group-hover:scale-110 transition-transform`}>{feature.icon}</div>
                <h3 className="text-xl font-semibold text-[#1A1F71] mb-2">{feature.title}</h3>
                <p className="text-[#707070] leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-6 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-[#1A1F71] mb-4">How It Works</h2>
            <p className="text-xl text-[#707070]">From job posting to hiring decision in three steps</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Post a Job", desc: "HR creates a job listing with required skills and experience.", icon: <FileText className="w-8 h-8" /> },
              { step: "02", title: "Candidates Apply", desc: "Candidates upload resumes and receive personalised AI interview questions.", icon: <Users className="w-8 h-8" /> },
              { step: "03", title: "Review & Hire", desc: "HR reviews AI scores, transcripts, and makes data-driven hiring decisions.", icon: <CheckCircle className="w-8 h-8" /> }
            ].map((item, idx) => (
              <div key={idx} className="relative">
                <div className="flex flex-col items-center text-center p-8 rounded-3xl bg-gradient-to-b from-white/90 to-[#EFFFFF]/80 backdrop-blur-sm border-2 border-[#E5E5E5] hover:shadow-xl transition-all">
                  <div className="w-20 h-20 rounded-full bg-[#00CFC8]/10 flex items-center justify-center text-[#00CFC8] mb-4">{item.icon}</div>
                  <div className="text-6xl font-bold text-[#00CFC8]/20 mb-2">{item.step}</div>
                  <h3 className="text-2xl font-bold text-[#1A1F71] mb-3">{item.title}</h3>
                  <p className="text-[#707070]">{item.desc}</p>
                </div>
                {idx < 2 && <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2"><ChevronRight className="w-8 h-8 text-[#00CFC8]" /></div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="testimonials" className="py-20 px-6 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-[#1A1F71] mb-4">Trusted by HR Teams</h2>
            <p className="text-xl text-[#707070]">Hear from companies using AI HR System</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t, idx) => (
              <Card key={idx} className="p-8 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-xl transition-all bg-white/90 backdrop-blur-sm">
                <div className="flex gap-1 mb-4">{[...Array(t.rating)].map((_, i) => <Star key={i} className="w-5 h-5 fill-[#F2C94C] text-[#F2C94C]" />)}</div>
                <p className="text-[#707070] mb-6 italic leading-relaxed">"{t.content}"</p>
                <div className="flex items-center gap-3"><img src={t.image} alt={t.name} className="w-12 h-12 rounded-full object-cover" /><div><div className="font-semibold text-[#1A1F71]">{t.name}</div><div className="text-sm text-[#707070]">{t.role}</div></div></div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-20 px-6 bg-white/70 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12"><h2 className="text-4xl font-bold text-[#1A1F71] mb-4">Frequently Asked Questions</h2><p className="text-xl text-[#707070]">Common questions about our platform</p></div>
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <details key={idx} className="group border border-[#E5E5E5] rounded-2xl p-6 hover:shadow-md transition-all bg-white/80 backdrop-blur-sm">
                <summary className="flex justify-between items-center cursor-pointer list-none"><span className="font-semibold text-lg text-[#1A1F71]">{faq.q}</span><span className="text-[#00CFC8] group-open:rotate-180 transition-transform"><ChevronRight className="w-5 h-5" /></span></summary>
                <p className="mt-4 text-[#707070] leading-relaxed pl-2 border-l-2 border-[#00CFC8]">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <Card className="p-12 rounded-3xl bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] text-white text-center shadow-xl">
            <h2 className="text-4xl font-bold mb-4">Ready to Streamline Your Hiring?</h2>
            <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">Join hundreds of companies using AI HR to find top talent faster and fairer.</p>
            <div className="flex flex-wrap justify-center gap-4"><Button className="bg-white text-[#00CFC8] hover:bg-white/90 rounded-full px-8 py-6 text-lg shadow-lg cursor-pointer" onClick={() => router.push('/register')}>Get Started For Free <ArrowRight className="ml-2 w-5 h-5" /></Button></div>
          </Card>
        </div>
      </section>

      <footer className="bg-[#1A1F71] text-white pt-16 pb-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div><div className="flex items-center gap-2 mb-4"><div className="w-10 h-10 rounded-full bg-[#00CFC8] flex items-center justify-center"><Sparkles className="w-6 h-6 text-white" /></div><span className="font-bold text-xl">AI HR System</span></div><p className="text-white/70 mb-4">Automated interviews with AI-powered evaluation and insights.</p></div>
            <div><h4 className="font-semibold mb-4">Product</h4><ul className="space-y-2 text-white/70"><li><a href="#features" className="hover:text-white transition-colors cursor-pointer">Features</a></li><li><a href="#how-it-works" className="hover:text-white transition-colors cursor-pointer">How It Works</a></li><li><a href="#" className="hover:text-white transition-colors cursor-pointer">Ai HR</a></li></ul></div>
            <div><h4 className="font-semibold mb-4">Company</h4><ul className="space-y-2 text-white/70"><li><a href="#" className="hover:text-white transition-colors cursor-pointer">About</a></li><li><a href="#" className="hover:text-white transition-colors cursor-pointer">Contact</a></li></ul></div>
            <div><h4 className="font-semibold mb-4">Contact</h4><ul className="space-y-2 text-white/70"><li className="flex items-center gap-2"><Mail className="w-4 h-4" /> devusman0105@gmail.com</li><li className="flex items-center gap-2"><Phone className="w-4 h-4" /> +92 3215013196</li><li className="flex items-center gap-2"><MapPin className="w-4 h-4" /> Pakistan</li></ul></div>
          </div>
          <div className="border-t border-white/20 pt-8 text-center text-white/70 text-sm"><p>&copy; 2025 AI HR System. All rights reserved.</p><p>Hafiz Usman | Moazzam Maqbool</p></div>
        </div>
      </footer>

      <style>{`
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(0,207,200,0.4), 0 0 40px rgba(26,31,113,0.2); transform: scale(1); }
          50% { box-shadow: 0 0 40px rgba(0,207,200,0.8), 0 0 80px rgba(26,31,113,0.4); transform: scale(1.02); }
        }
        .animate-pulse-glow {
          animation: pulse-glow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}