// app/(dashboard)/hr/applicants/[applicationId]/page.tsx
'use client';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationsAPI, analysisAPI, interviewsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, ArrowLeft, CheckCircle2, XCircle, TrendingUp, Brain, Award, ThumbsUp, Lightbulb, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, useSpring, useTransform, MotionValue } from 'framer-motion';
import { useEffect, useState } from 'react';


// ---------- Animated Number Helper ----------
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

// ---------- Animated Progress Bar (linear) ----------
function AnimatedProgress({ value, duration = 0.8 }: { value: number; duration?: number }) {
  const clamped = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="relative h-3 w-full bg-gray-100 rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-[#00CFC8] rounded-full"
        initial={{ width: '0%' }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration, ease: 'easeOut' }}
      />
    </div>
  );
}

// ---------- Animated Confidence Ring (circular) ----------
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
        {/* Background track */}
        <circle
          cx="18"
          cy="18"
          r={radius}
          stroke="#E5E5E5"
          strokeWidth="3"
          fill="none"
        />
        {/* Coloured progress arc – animates from 0 to target */}
        <motion.circle
          cx="18"
          cy="18"
          r={radius}
          stroke="#00CFC8"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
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

export default function ApplicantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const applicationId = params.applicationId as string;

  const { data: application, isLoading: appLoading } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: async () => {
      const res = await applicationsAPI.get(applicationId);
      return res.data;
    },
  });

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['interview-session', applicationId],
    queryFn: async () => {
      const res = await interviewsAPI.getSession(applicationId);
      return res.data;
    },
    enabled: !!application?.interview_session_id,
  });

  const { data: analysis, isLoading: analysisLoading } = useQuery({
    queryKey: ['analysis', application?.interview_session_id],
    queryFn: async () => {
      if (!application?.interview_session_id) return null;
      const res = await analysisAPI.get(application.interview_session_id);
      return res.data;
    },
    enabled: !!application?.interview_session_id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => applicationsAPI.updateStatus(applicationId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      queryClient.invalidateQueries({ queryKey: ['hr-dashboard'] });
    },
  });

  const isLoading = appLoading || sessionLoading || analysisLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (!application) {
    return <div className="p-8 text-center text-red-500">Applicant not found</div>;
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'applied': return <Badge className="rounded-full bg-blue-100 text-blue-700 border-0">Applied</Badge>;
      case 'shortlisted': return <Badge className="rounded-full bg-[#00CFC8]/10 text-[#00CFC8] border-0">Shortlisted</Badge>;
      case 'rejected': return <Badge variant="destructive" className="rounded-full">Rejected</Badge>;
      case 'interview': return <Badge className="rounded-full bg-purple-100 text-purple-700 border-0">Interview Completed</Badge>;
      case 'hired': return <Badge className="rounded-full bg-green-100 text-green-700 border-0">Hired</Badge>;
      default: return <Badge className="rounded-full bg-gray-100 text-gray-700 border-0">{status}</Badge>;
    }
  };

  // Extract analysis data
  const scores = analysis?.scores || {};
  const insights = analysis?.insights || {};

  // Build transcripts map
  const transcripts: Record<number, string> = {};
  if (analysis?.detailed_breakdown?.per_question) {
    analysis.detailed_breakdown.per_question.forEach((item: any, idx: number) => {
      transcripts[idx + 1] = item.transcript || 'No transcript available.';
    });
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Back button */}
      <Button variant="ghost" onClick={() => router.back()} className="text-[#707070] hover:text-[#00CFC8]">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      {/* Applicant Header Card */}
      <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl font-bold text-[#1A1F71]">{application.candidate_name}</CardTitle>
              <CardDescription className="text-[#707070]">{application.candidate_email}</CardDescription>
            </div>
            {getStatusBadge(application.status)}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[#707070]">
            Applied for: <span className="font-medium text-[#1A1F71]">{application.job_title}</span> at {application.job_company}
          </p>
          <p className="text-sm text-[#707070] mt-1">
            Applied on: {new Date(application.created_at).toLocaleDateString()}
          </p>
        </CardContent>
      </Card>

      {/* Tabs for Answers and Analysis */}
      <Tabs defaultValue="analysis" className="space-y-4">
  <TabsList className="grid w-full grid-cols-2 bg-white border-2 border-[#E5E5E5] rounded-2xl overflow-hidden p-0 h-12">
          <TabsTrigger
            value="analysis"
            className="rounded-xl data-[state=active]:bg-[#00CFC8] data-[state=active]:text-white transition-all"
          >
            AI Analysis
          </TabsTrigger>
          <TabsTrigger
            value="answers"
            className="rounded-xl data-[state=active]:bg-[#00CFC8] data-[state=active]:text-white transition-all"
          >
            Answers & Transcripts
          </TabsTrigger>
        </TabsList>

        {/* AI Analysis Tab – modernized */}
        <TabsContent value="analysis" className="space-y-6">
          {analysis ? (
            <>
              {/* Score Summary Cards (same layout as candidate results) */}
              <div className="grid md:grid-cols-3 gap-6">
                {/* Confidence (Facial) – uses ConfidenceRing */}
                <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <TrendingUp className="w-5 h-5 text-[#00CFC8]" />
                      <h3 className="font-semibold text-[#1A1F71]">Confidence</h3>
                    </div>
                    <ConfidenceRing value={scores.confidence || 0} />
                    <Badge className="bg-[#00CFC8]/10 text-[#00CFC8] border-0 rounded-full">
                      Real‑time analysis
                    </Badge>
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

              {/* Strengths & Weaknesses Cards */}
              <div className="grid md:grid-cols-2 gap-6">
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

              {/* Overall Summary & Feedback */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
                  <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Overall Summary</h3>
                  <p className="text-[#707070] leading-relaxed">{insights.summary || '—'}</p>
                </Card>
                <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
                  <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Candidate Feedback</h3>
                  <p className="text-[#707070] leading-relaxed">{insights.feedback || '—'}</p>
                </Card>
              </div>
            </>
          ) : (
            <Card className="rounded-2xl border-2 border-[#E5E5E5]">
              <CardContent className="py-8 text-center text-[#707070]">
                Analysis not yet available.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Answers Tab – transcripts */}
        <TabsContent value="answers" className="space-y-4">
          {session?.generated_questions?.map((question: string, index: number) => (
            <Card key={index} className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-md transition-all">
              <CardHeader>
                <CardTitle className="text-base font-semibold text-[#1A1F71]">Question {index + 1}</CardTitle>
                <CardDescription className="text-[#707070]">{question}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-muted rounded-xl p-4">
                  <p className="text-sm font-medium mb-1">Candidate's Answer:</p>
                  <p className="text-sm text-[#707070] whitespace-pre-wrap">
                    {transcripts[index + 1] || 'No transcript available.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Status Actions */}
      <Card className="rounded-2xl border-2 border-[#E5E5E5]">
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-[#1A1F71]">Update Application Status</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Button
            variant="default"
            disabled={application.status === 'shortlisted' || updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate('shortlisted')}
            className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Shortlist
          </Button>
          <Button
            variant="destructive"
            disabled={application.status === 'rejected' || updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate('rejected')}
            className="rounded-full"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Reject
          </Button>
          <Button
            variant="outline"
            disabled={application.status === 'hired' || updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate('hired')}
            className="rounded-full border-[#00CFC8] text-[#00CFC8] hover:bg-[#00CFC8]/5"
          >
            Mark as Hired
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}