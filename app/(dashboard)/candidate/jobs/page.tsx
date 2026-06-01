// app/(dashboard)/candidate/jobs/page.tsx
'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsAPI, applicationsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import Link from 'next/link';
import { Loader2, Briefcase, MapPin, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Job {
  id: string;
  title: string;
  company_name: string;
  location: string;
  description: string;
  experience_required: number;
  skills_required: string[];
  created_at: string;
  is_active: boolean;
}

interface Application {
  id: string;
  job: string;
}

export default function CandidateJobsPage() {
  const queryClient = useQueryClient();
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: jobs, isLoading: jobsLoading, isError: jobsError } = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => {
      const res = await jobsAPI.list();
      return res.data as Job[];
    },
  });

  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await applicationsAPI.list();
      return res.data as Application[];
    },
  });

  const appliedJobIds = new Set(applications?.map(app => app.job) || []);

  const applyMutation = useMutation({
    mutationFn: (jobId: string) => jobsAPI.apply(jobId),
    onMutate: (jobId) => setApplyingId(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast({ title: 'Application submitted!', description: 'Check your applications for interview.' });
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to apply');
    },
    onSettled: () => setApplyingId(null),
  });

  const isLoading = jobsLoading || appsLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (jobsError) {
    return <div className="text-center py-8 text-red-500">Failed to load jobs.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#1A1F71]">Available Jobs</h2>
        <p className="text-[#707070]">Find positions matching your profile and apply with one click</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm">{error}</div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {jobs?.map((job) => {
          const hasApplied = appliedJobIds.has(job.id);
          return (
            <Link
              href={`/candidate/jobs/${job.id}`}
              key={job.id}
              className="block focus:outline-none group"
            >
              <Card className="flex flex-col h-full rounded-2xl border-2 border-[#E5E5E5] hover:border-[#00CFC8] hover:shadow-lg transition-all duration-300 bg-white group-hover:-translate-y-1">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-semibold text-[#1A1F71] group-hover:text-[#00CFC8] transition-colors">
                      {job.title}
                    </CardTitle>
                    {job.is_active ? (
                      <Badge className="bg-[#00CFC8]/10 text-[#00CFC8] hover:bg-[#00CFC8]/20 rounded-full px-3 py-0.5 text-xs font-medium border-0">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="rounded-full px-3 py-0.5 text-xs font-medium">
                        Closed
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="flex items-center gap-2 text-[#707070]">
                    <Briefcase className="h-3 w-3" />
                    {job.company_name}
                    <MapPin className="h-3 w-3 ml-2" />
                    {job.location}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex-1">
                  <p className="text-sm text-[#707070] line-clamp-3 leading-relaxed">
                    {job.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {job.skills_required?.slice(0, 3).map((skill) => (
                      <Badge key={skill} variant="outline" className="rounded-full text-xs border-[#E5E5E5] text-[#707070]">
                        {skill}
                      </Badge>
                    ))}
                    {job.skills_required?.length > 3 && (
                      <Badge variant="outline" className="rounded-full text-xs border-[#E5E5E5] text-[#707070]">
                        +{job.skills_required.length - 3}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-[#707070]">
                    <Clock className="h-3 w-3" />
                    {job.experience_required}+ years exp.
                  </div>
                </CardContent>

                <CardFooter>
                  {hasApplied ? (
                    <Button className="w-full rounded-full bg-gray-100 text-gray-500 hover:bg-gray-100 cursor-not-allowed" disabled>
                      Already Applied
                    </Button>
                  ) : (
                    <Button
                      className="w-full rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white shadow-md hover:shadow-lg transition-all"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        applyMutation.mutate(job.id);
                      }}
                      disabled={!job.is_active || applyingId === job.id}
                    >
                      {applyingId === job.id ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Applying...
                        </span>
                      ) : (
                        'Apply Now'
                      )}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </Link>
          );
        })}
      </div>

      {jobs?.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-[#00CFC8]/10 flex items-center justify-center mx-auto mb-4">
            <Briefcase className="h-8 w-8 text-[#00CFC8]" />
          </div>
          <h3 className="text-xl font-semibold text-[#1A1F71] mb-2">No Jobs Available</h3>
          <p className="text-[#707070]">Check back later for new opportunities.</p>
        </div>
      )}
    </div>
  );
}