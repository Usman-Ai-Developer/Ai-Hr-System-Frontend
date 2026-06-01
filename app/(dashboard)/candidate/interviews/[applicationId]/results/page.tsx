// app/(dashboard)/candidate/interviews/[applicationId]/results/page.tsx
'use client';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { applicationsAPI, analysisAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, ArrowLeft, CheckCircle, AlertCircle, TrendingUp, Brain, Award, ThumbsUp, Lightbulb } from 'lucide-react';
import { motion, useSpring, useTransform, MotionValue } from 'framer-motion';
import { useEffect, useState } from 'react';

// Helper to safely render a MotionValue as text
function AnimatedNumber({ value }: { value: MotionValue<number> }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const unsubscribe = value.on("change", (latest) => {
      setDisplay(Math.round(latest));
    });
    return unsubscribe;
  }, [value]);
  return <>{display}</>;
}

// Animated Progress Bar (linear, used elsewhere)
function AnimatedProgress({ value, duration = 0.8 }: { value: number; duration?: number }) {
  return (
    <div className="relative h-3 w-full bg-gray-100 rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-[#00CFC8] rounded-full"
        initial={{ width: '0%' }}
        animate={{ width: `${value}%` }}
        transition={{ duration, ease: 'easeOut' }}
      />
    </div>
  );
}

// Animated Confidence Radial Ring – proper coloured circular progress bar
function ConfidenceRing({ value }: { value: number }) {
  const springValue = useSpring(0, { stiffness: 50, damping: 15 });
  const displayValue = useTransform(springValue, (v) => Math.round(v));

  useEffect(() => {
    springValue.set(value);
  }, [springValue, value]);

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative w-32 h-32 mx-auto mb-4">
      <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
        <circle cx="18" cy="18" r={radius} stroke="#E5E5E5" strokeWidth="3" fill="none" />
        <motion.circle
          cx="18" cy="18" r={radius}
          stroke="#00CFC8" strokeWidth="3" strokeLinecap="round" fill="none"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center flex-col">
        <div className="text-2xl font-bold text-[#1A1F71]">
          <AnimatedNumber value={displayValue} />%
        </div>
        <div className="text-xs text-[#707070]">Facial</div>
      </div>
    </div>
  );
}

export default function InterviewResultsPage() {
  const router = useRouter();
  const params = useParams();
  const applicationId = params.applicationId as string;

  // Fetch application to get status AND session ID
  const { data: application, isLoading: appLoading } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: async () => {
      const res = await applicationsAPI.get(applicationId);
      return res.data;
    },
  });

  // Fetch analysis using the session ID from the application
  const { data: analysis, isLoading: analysisLoading, isError } = useQuery({
    queryKey: ['interview-analysis', applicationId],
    queryFn: async () => {
      if (!application?.interview_session_id) throw new Error('No interview session found');
      const res = await analysisAPI.get(application.interview_session_id);
      return res.data;
    },
    enabled: !!application?.interview_session_id,
  });

  const isLoading = appLoading || analysisLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (isError || !analysis) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-[#1A1F71]">Analysis Not Ready</h2>
        <p className="text-[#707070]">Your interview is still being processed. Check back later.</p>
        <Button onClick={() => router.push('/candidate/applications')} className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90">
          Back to Applications
        </Button>
      </div>
    );
  }

  const scores = analysis.scores || {};
  const insights = analysis.insights || {};

  const overall = (
    (scores.technical || 0) +
    (scores.communication || 0) +
    (scores.english || 0) +
    (scores.relevance || 0) +
    (scores.confidence || 0)
  ) / 5;

  // Use application status for the badge, not analysis status
  const appStatus = application?.status || 'pending';

  return (
    <div className="min-h-screen p-6 md:p-8 bg-gradient-to-b from-[#EFFFFF] to-white max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <Button variant="ghost" onClick={() => router.push('/candidate/applications')} className="text-[#707070] hover:text-[#00CFC8] mb-2">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Applications
          </Button>
          <h1 className="text-3xl md:text-4xl font-bold text-[#1A1F71]">Your Interview Results</h1>
          <p className="text-[#707070]">AI‑powered evaluation of your performance</p>
        </div>
      </div>

      {/* Overall Score Card */}
      <Card className="p-6 md:p-8 rounded-3xl border-2 border-[#00CFC8] bg-gradient-to-br from-[#00CFC8]/5 to-white mb-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <div className="text-sm text-[#00CFC8] font-semibold mb-1">Overall Score</div>
            <div className="text-6xl font-bold text-[#1A1F71] mb-2">{overall.toFixed(0)}%</div>
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <Badge className={`rounded-full ${overall >= 75 ? 'bg-green-100 text-green-700' : overall >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'} border-0`}>
                {overall >= 75 ? 'Excellent' : overall >= 50 ? 'Good' : 'Needs Improvement'}
              </Badge>
            </div>
          </div>
          <div className="flex-1 max-w-md">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[#707070]">Overall Score</span>
                <span className="font-semibold text-[#1A1F71]">{overall.toFixed(0)}%</span>
              </div>
              <AnimatedProgress value={overall} />
              <p className="text-sm text-[#707070] text-center md:text-left mt-2">
                Your score is based on technical, communication, English, relevance, and confidence.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Score Summary Cards (unchanged) */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Confidence (Facial) – uses ConfidenceRing */}
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-[#00CFC8]" />
              <h3 className="font-semibold text-[#1A1F71]">Confidence</h3>
            </div>
            <ConfidenceRing value={scores.confidence || 0} />
            <Badge className="bg-[#00CFC8]/10 text-[#00CFC8] border-0 rounded-full">Real‑time analysis</Badge>
          </div>
        </Card>

        {/* English Fluency */}
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-[#00CFC8]" />
              <h3 className="font-semibold text-[#1A1F71]">English Fluency</h3>
            </div>
            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#27AE60] to-[#00CFC8] flex items-center justify-center shadow-lg">
              <Award className="w-12 h-12 text-white" />
            </div>
            <div className="text-2xl font-bold text-[#1A1F71] mb-2">{scores.english?.toFixed(0) || '—'}%</div>
            <p className="text-sm text-[#707070]">English proficiency score</p>
          </div>
        </Card>

        {/* Technical Fit */}
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Award className="w-5 h-5 text-[#00CFC8]" />
              <h3 className="font-semibold text-[#1A1F71]">Technical Fit</h3>
            </div>
            <div className="text-4xl font-bold text-[#1A1F71] mb-2">{scores.technical?.toFixed(0) || '—'}%</div>
            <div className="space-y-2 mt-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-[#707070]">Communication</span>
                  <span className="font-semibold text-[#1A1F71]">{scores.communication?.toFixed(0) || '—'}%</span>
                </div>
                <AnimatedProgress value={scores.communication || 0} duration={0.6} />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-[#707070]">Relevance</span>
                  <span className="font-semibold text-[#1A1F71]">{scores.relevance?.toFixed(0) || '—'}%</span>
                </div>
                <AnimatedProgress value={scores.relevance || 0} duration={0.6} />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Strengths & Improvements (unchanged) */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card className="p-6 rounded-3xl border-2 border-[#27AE60]/30 bg-gradient-to-br from-[#27AE60]/5 to-white">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-full bg-[#27AE60] flex items-center justify-center shadow-md">
              <ThumbsUp className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-[#1A1F71]">Key Strengths</h3>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E5E5E5]">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-[#27AE60] flex-shrink-0 mt-0.5" />
              <p className="text-[#707070] leading-relaxed">{insights.strengths || '—'}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6 rounded-3xl border-2 border-[#F2C94C]/30 bg-gradient-to-br from-[#F2C94C]/5 to-white">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-full bg-[#F2C94C] flex items-center justify-center shadow-md">
              <Lightbulb className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-[#1A1F71]">Areas to Improve</h3>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E5E5E5]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#F2C94C] flex-shrink-0 mt-0.5" />
              <p className="text-[#707070] leading-relaxed">{insights.weaknesses || '—'}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Overall Summary & Feedback (unchanged) */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
          <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Overall Summary</h3>
          <p className="text-[#707070] leading-relaxed">{insights.summary || '—'}</p>
        </Card>
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
          <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Candidate Feedback</h3>
          <p className="text-[#707070] leading-relaxed">{insights.feedback || '—'}</p>
        </Card>
      </div>

      {/* Application Status – ✅ NOW USES application.status */}
      <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] mb-8">
        <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Application Status</h3>
        <div className="flex items-center gap-4">
          <span className="text-[#707070]">Current status:</span>
          <Badge className={`rounded-full ${
            appStatus === 'shortlisted' ? 'bg-green-100 text-green-700' :
            appStatus === 'rejected' ? 'bg-red-100 text-red-700' :
            appStatus === 'hired' ? 'bg-blue-100 text-blue-700' :
            'bg-gray-100 text-gray-700'
          } border-0`}>
            {appStatus}
          </Badge>
        </div>
      </Card>

      {/* Back to Applications */}
      <div className="flex justify-center">
        <Button onClick={() => router.push('/candidate/applications')} className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white px-8 py-6">
          Back to My Applications
        </Button>
      </div>
    </div>
  );
}