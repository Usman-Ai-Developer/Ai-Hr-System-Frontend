'use client';
import { useQuery } from '@tanstack/react-query';
import { applicationsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Loader2, Calendar, Briefcase, MapPin, PlayCircle, BarChart3, FileText } from 'lucide-react';

interface Application {
  id: string;
  job: string;
  job_title: string;
  job_company: string;
  job_location: string;
  status: 'applied' | 'shortlisted' | 'rejected' | 'interview' | 'hired';
  created_at: string;
  interview_session_id: string | null;
  ai_score: number | null;
  interview_started_at: string | null;
  interview_completed: boolean;
}

export default function MyApplicationsPage() {
  const { data: applications, isLoading, isError } = useQuery({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await applicationsAPI.list();
      return res.data as Application[];
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12 text-red-500">
        Failed to load applications. Please try again.
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'applied':
        return <Badge variant="outline" className="rounded-full border-[#00CFC8] text-[#00CFC8]">Applied</Badge>;
      case 'shortlisted':
        return <Badge className="rounded-full bg-[#00CFC8]/10 text-[#00CFC8] border-0">Shortlisted</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="rounded-full">Rejected</Badge>;
      case 'interview':
        return <Badge className="rounded-full bg-purple-100 text-purple-700 border-0">Interview Completed</Badge>;
      case 'hired':
        return <Badge className="rounded-full bg-green-100 text-green-700 border-0">Hired</Badge>;
      default:
        return <Badge variant="outline" className="rounded-full">{status}</Badge>;
    }
  };

  const getInterviewButton = (app: Application) => {
    const sessionId = app.interview_session_id;
    const isCompleted = app.interview_completed;
    const hasStarted = !!app.interview_started_at;

    if (!sessionId) return null;

    if (isCompleted) {
      return (
        <div className="flex gap-2">
          <Button disabled className="rounded-full bg-gray-100 text-gray-500 cursor-not-allowed">
            Interview Completed
          </Button>
          <Link href={`/candidate/interviews/${app.id}/results`}>
            <Button variant="outline" className="rounded-full border-[#00CFC8] text-[#00CFC8] hover:bg-[#00CFC8]/5">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Results
            </Button>
          </Link>
        </div>
      );
    }

    if (hasStarted && !isCompleted) {
      return (
        <Button disabled className="rounded-full bg-yellow-100 text-yellow-700 cursor-not-allowed">
          Interview Lost
        </Button>
      );
    }

    return (
      <Link href={`/candidate/interviews/${app.id}`}>
        <Button className="rounded-full bg-[#00CFC8] hover:bg-green-700 text-white shadow-md hover:shadow-lg transition-all">
          <PlayCircle className="h-4 w-4 mr-2" />
          Start Interview
        </Button>
      </Link>
    );
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600';
    if (score >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#1A1F71]">My Applications</h2>
        <p className="text-[#707070]">Track the status of your job applications</p>
      </div>

      {applications?.length === 0 ? (
        <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-[#00CFC8]/10 flex items-center justify-center mx-auto mb-4">
              <FileText className="h-8 w-8 text-[#00CFC8]" />
            </div>
            <h3 className="text-xl font-semibold text-[#1A1F71] mb-2">No Applications Yet</h3>
            <p className="text-[#707070] mb-6">You haven't applied to any jobs yet.</p>
            <Link href="/candidate/jobs">
              <Button className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white shadow-md hover:shadow-lg transition-all">
                Browse Jobs
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {applications?.map((app) => (
            <Card key={app.id} className="rounded-2xl border-2 border-[#E5E5E5] hover:border-[#00CFC8] hover:shadow-lg transition-all duration-300 bg-white">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl font-semibold text-[#1A1F71]">{app.job_title}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1 text-[#707070]">
                      <Briefcase className="h-3 w-3" />
                      {app.job_company}
                      <MapPin className="h-3 w-3 ml-2" />
                      {app.job_location}
                    </CardDescription>
                  </div>
                  {getStatusBadge(app.status)}
                </div>
              </CardHeader>

              <CardContent>
                <div className="flex items-center gap-4 text-sm text-[#707070]">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Applied on {new Date(app.created_at).toLocaleDateString()}
                  </span>
                  {app.ai_score !== null && (
                    <span className="font-medium">
                      AI Score:{' '}
                      <span className={getScoreColor(app.ai_score)}>
                        {app.ai_score}
                      </span>
                    </span>
                  )}
                </div>
              </CardContent>

              <CardFooter>
                {getInterviewButton(app)}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}