'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authAPI } from '@/lib/api';
import { setCookie } from '@/lib/cookies';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import { Sparkles, ArrowRight, Upload, User, Mail, Lock, FileText } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(1, 'Full name is required'),
});

type FormData = z.infer<typeof schema>;

// Full-page Neural Network Animation (same as home page)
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

export default function CandidateRegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: (files) => setResumeFile(files[0]),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const formData = new FormData();
      formData.append('email', data.email);
      formData.append('password', data.password);
      formData.append('full_name', data.full_name);
      formData.append('role', 'candidate');
      if (resumeFile) formData.append('resume', resumeFile);
      const response = await authAPI.register(formData);
      return response.data;
    },
    onSuccess: (data) => {
      localStorage.setItem('accessToken', data.access);
      localStorage.setItem('refreshToken', data.refresh);
      localStorage.setItem('userRole', data.role);
      setCookie('accessToken', data.access);
      setCookie('userRole', data.role);
      queryClient.setQueryData(['user'], {
        id: data.id || 'pending',
        email: data.email,
        role: data.role,
        full_name: data.full_name,
      });
      router.push('/candidate/jobs');
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Registration failed');
    },
  });

  const onSubmit = (data: FormData) => {
    if (!resumeFile) {
      setError('Please upload your resume (PDF)');
      return;
    }
    setError(null);
    mutation.mutate(data);
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen relative">
      {/* Full‑page neural network background */}
      <NeuralNetworkAnimation />

      {/* Back to home button – matches candidate button style (outline teal) */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/">
          <Button variant="outline" className="border-2 border-[black] text-[Black] hover:bg-[black]/5 rounded-full px-5 cursor-pointer">
            ← Back to Home
          </Button>
        </Link>
      </div>

      {/* Registration form – solid white background, no blur */}
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="relative z-10 w-full max-w-md bg-white/80 rounded-3xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] flex items-center justify-center shadow-md mx-auto mb-4">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-[#1A1F71] mb-2">Join as Candidate</h1>
            <p className="text-[#707070]">Create your account and upload your resume</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#707070]" />
              <Input 
                placeholder="Full Name" 
                {...register('full_name')} 
                className="pl-10 rounded-full border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8] h-12"
              />
              {errors.full_name && <p className="text-red-500 text-sm ml-2">{errors.full_name.message}</p>}
            </div>

            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#707070]" />
              <Input 
                type="email" 
                placeholder="Email" 
                {...register('email')} 
                className="pl-10 rounded-full border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8] h-12"
              />
              {errors.email && <p className="text-red-500 text-sm ml-2">{errors.email.message}</p>}
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#707070]" />
              <Input 
                type="password" 
                placeholder="Password" 
                {...register('password')} 
                className="pl-10 rounded-full border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8] h-12"
              />
              {errors.password && <p className="text-red-500 text-sm ml-2">{errors.password.message}</p>}
            </div>

            {/* Resume Upload */}
            <div>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  isDragActive ? 'border-[#00CFC8] bg-[#00CFC8]/5' : 'border-[#E5E5E5] hover:border-[#00CFC8] hover:bg-[#00CFC8]/5'
                }`}
              >
                <input {...getInputProps()} />
                <FileText className="h-6 w-6 text-[#707070] mx-auto mb-2" />
                {resumeFile ? (
                  <p className="text-[#00CFC8] font-medium">📄 {resumeFile.name}</p>
                ) : (
                  <p className="text-[#707070]">Drag & drop your resume PDF here, or click to browse</p>
                )}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">{error}</div>
            )}

            <Button
              type="submit"
              className="w-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full py-6 text-lg shadow-md hover:shadow-xl transition-all cursor-pointer"
              disabled={isSubmitting || mutation.isPending}
            >
              {mutation.isPending ? (
                'Creating account...'
              ) : (
                <>
                  Create Account <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-[#707070] mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-[#00CFC8] font-medium hover:underline cursor-pointer">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}