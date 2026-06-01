'use client';
import { useQuery } from '@tanstack/react-query';
import { hrAPI } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Link from 'next/link';
import { Loader2, Briefcase, Users, Mic, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

// ---------- Reusable Animated Progress Bar (framer‑motion) ----------
function AnimatedProgress({ value, duration = 0.8 }: { value: number; duration?: number }) {
  const clamped = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="relative h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-[#00CFC8] rounded-full"
        initial={{ width: '0%' }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration, ease: 'easeOut' }}
      />
    </div>
  );
}

export default function HRDashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['hr-dashboard'],
    queryFn: async () => {
      const res = await hrAPI.dashboard();
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="text-center py-12 text-red-500">
        Failed to load dashboard. Please try again.
      </div>
    );
  }

  // ---------- Aggregate stats ----------
  const totalJobs = data.length;
  const totalApplicants = data.reduce((sum: number, job: any) => sum + job.total_applicants, 0);
  const totalInterviews = data.reduce((sum: number, job: any) => sum + job.interview_done_count, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-[#1A1F71]">HR Dashboard</h2>
        <p className="text-[#707070]">Overview of your job postings and applicants</p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6 rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00CFC8]/10 flex items-center justify-center text-[#00CFC8]">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{totalJobs}</div>
              <div className="text-sm text-[#707070]">Active Jobs</div>
            </div>
          </div>
        </Card>
        <Card className="p-6 rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#27AE60]/10 flex items-center justify-center text-[#27AE60]">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{totalApplicants}</div>
              <div className="text-sm text-[#707070]">Total Applicants</div>
            </div>
          </div>
        </Card>
        <Card className="p-6 rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F2C94C]/10 flex items-center justify-center text-[#F2C94C]">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{totalInterviews}</div>
              <div className="text-sm text-[#707070]">Interviews Completed</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Job Cards */}
      {data.map((job: any) => (
        <Card key={job.job_id} className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-xl font-semibold text-[#1A1F71]">{job.title}</CardTitle>
              <CardDescription className="text-[#707070]">
                {job.company_name} • {job.location} • {job.total_applicants} applicant(s)
              </CardDescription>
            </div>
            <Badge
              variant={job.is_active ? 'default' : 'secondary'}
              className={`rounded-full ${job.is_active ? 'bg-[#00CFC8]/10 text-[#00CFC8]' : 'bg-gray-100 text-gray-600'} border-0`}
            >
              {job.is_active ? 'Active' : 'Closed'}
            </Badge>
          </CardHeader>
          <CardContent>
            {job.applicants && job.applicants.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-40">AI Score</TableHead>
                    <TableHead>Performance</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {job.applicants.map((app: any) => (
                    <TableRow key={app.application_id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-[#1A1F71]">{app.candidate_name}</p>
                          <p className="text-xs text-[#707070]">{app.candidate_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`rounded-full text-xs ${
                            app.status === 'hired' ? 'border-green-600 text-green-600' :
                            app.status === 'rejected' ? 'border-red-600 text-red-600' :
                            app.status === 'interview' ? 'border-purple-600 text-purple-600' :
                            'border-gray-400 text-gray-600'
                          }`}
                        >
                          {app.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {app.score !== null && app.score !== undefined ? (
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#707070]">Score</span>
                              <span className="font-semibold text-[#1A1F71]">{app.score}</span>
                            </div>
                            <AnimatedProgress value={app.score} duration={0.6} />
                          </div>
                        ) : (
                          <span className="text-xs text-[#707070]">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`text-xs font-medium ${
                            app.performance_label === 'Excellent' ? 'text-green-600' :
                            app.performance_label === 'Good' ? 'text-yellow-600' :
                            app.performance_label === 'Weak' ? 'text-red-600' :
                            'text-[#707070]'
                          }`}
                        >
                          {app.performance_label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/hr/applicants/${app.application_id}`}>
                          <Button variant="outline" size="sm" className="rounded-full text-[#00CFC8] border-[#00CFC8] hover:bg-[#00CFC8]/5">
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-[#707070] text-center py-4">No applicants yet.</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}