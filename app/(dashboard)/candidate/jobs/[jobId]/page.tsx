'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsAPI, applicationsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, ArrowLeft, MapPin, Briefcase, Calendar, CheckCircle, Clock, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function JobDetailPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.jobId as string;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [coverLetter, setCoverLetter] = useState('');

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const res = await jobsAPI.get(jobId);
      return res.data;
    },
  });

  const { data: applications } = useQuery({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await applicationsAPI.list();
      return res.data;
    },
  });

  const hasAlreadyApplied = applications?.some((app: any) => app.job === jobId);

  const applyMutation = useMutation({
    mutationFn: (data: { cover_letter: string }) => jobsAPI.apply(jobId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      toast({ title: 'Application submitted!', description: 'Check your applications for interview.' });
      router.push('/candidate/applications');
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.error || 'Failed to apply', variant: 'destructive' });
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-[#00CFC8]/10 flex items-center justify-center mx-auto mb-4">
          <FileText className="h-8 w-8 text-[#00CFC8]" />
        </div>
        <h2 className="text-xl font-semibold text-[#1A1F71]">Job Not Found</h2>
        <p className="text-[#707070] mt-2">This job posting may have been removed.</p>
        <Button variant="outline" className="mt-4 rounded-full" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Button variant="ghost" onClick={() => router.back()} className="text-[#707070] hover:text-[#00CFC8] font-medium">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Jobs
      </Button>

      {/* Job Details Card */}
      <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white overflow-hidden">
        <CardHeader className="border-b border-[#E5E5E5] bg-gradient-to-r from-[#EFFFFF] to-white">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-bold text-[#1A1F71]">{job.title}</CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-2 mt-2 text-[#707070]">
                <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> {job.company_name}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {job.location}</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {job.experience_required}+ years exp.</span>
              </CardDescription>
            </div>
            <Badge className={job.is_active ? 'bg-[#00CFC8]/10 text-[#00CFC8] rounded-full px-3 py-1 text-xs font-medium border-0' : 'bg-gray-100 text-gray-600 rounded-full px-3 py-1 text-xs font-medium'}>
              {job.is_active ? 'Active' : 'Closed'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-[#1A1F71] mb-2 flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#00CFC8]" /> Description
            </h3>
            <p className="text-[#707070] whitespace-pre-wrap leading-relaxed">{job.description}</p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-[#1A1F71] mb-2 flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#00CFC8]" /> Requirements
            </h3>
            <p className="text-[#707070] whitespace-pre-wrap leading-relaxed">{job.requirements || 'Not specified'}</p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-[#1A1F71] mb-2">Skills Required</h3>
            <div className="flex flex-wrap gap-2">
              {job.skills_required?.map((skill: string) => (
                <Badge key={skill} variant="outline" className="rounded-full border-[#00CFC8] text-[#00CFC8] hover:bg-[#00CFC8]/5">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>

          {job.department && (
            <div className="flex items-center gap-2 text-sm text-[#707070]">
              <span className="font-medium text-[#1A1F71]">Department:</span> {job.department}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Application Section */}
      {hasAlreadyApplied ? (
        <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
          <CardContent className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-[#1A1F71]">Application Submitted</h3>
            <p className="text-[#707070]">You have already applied for this position.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" className="rounded-full" onClick={() => router.push('/candidate/applications')}>
                View My Applications
              </Button>
              <Button className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white" onClick={() => router.push('/candidate/jobs')}>
                Browse More Jobs
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-[#1A1F71]">Apply for this Position</CardTitle>
            <CardDescription className="text-[#707070]">Include an optional cover letter to strengthen your application</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Write your cover letter (optional)..."
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
            />
          </CardContent>
          <CardFooter>
            <Button
              className="w-full rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white py-6 text-lg shadow-md hover:shadow-xl transition-all"
              onClick={() => applyMutation.mutate({ cover_letter: coverLetter })}
              disabled={applyMutation.isPending || !job.is_active}
            >
              {applyMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Submitting Application...
                </span>
              ) : (
                'Submit Application'
              )}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}