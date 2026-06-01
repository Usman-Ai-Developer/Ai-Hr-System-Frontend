// app/(dashboard)/hr/applicants/page.tsx
'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { applicationsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Search, Eye } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

function AnimatedProgress({ value, duration = 0.6 }: { value: number; duration?: number }) {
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

interface Application {
  id: string;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  job_company: string;
  status: string;
  created_at: string;
  ai_score: number | null;
  interview_session_id: string | null;
}

export default function HRApplicantsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: applications, isLoading, isError } = useQuery({
    queryKey: ['all-applications'],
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
        Failed to load applicants. Please try again.
      </div>
    );
  }

  // Exclude rejected candidates
  const activeApplications = applications?.filter((app) => app.status !== 'rejected') || [];

  // Apply search and status filter
  const filteredApplications = activeApplications.filter((app) => {
    const matchesSearch =
      app.candidate_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.candidate_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.job_title.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'applied':
        return <Badge className="rounded-full bg-blue-100 text-blue-700 border-0">Applied</Badge>;
      case 'shortlisted':
        return <Badge className="rounded-full bg-[#00CFC8]/10 text-[#00CFC8] border-0">Shortlisted</Badge>;
      case 'interview':
        return <Badge className="rounded-full bg-purple-100 text-purple-700 border-0">Interview Done</Badge>;
      case 'hired':
        return <Badge className="rounded-full bg-green-100 text-green-700 border-0">Hired</Badge>;
      default:
        return <Badge className="rounded-full bg-gray-100 text-gray-700 border-0">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-[#1A1F71]">All Applicants</h2>
        <p className="text-[#707070]">View and manage active job applications</p>
      </div>

      {/* Filters Card */}
      <Card className="rounded-2xl border-2 border-[#E5E5E5] bg-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]" />
              <Input
                placeholder="Search by name, email, or job title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[180px] rounded-xl border-[#E5E5E5] focus:ring-[#00CFC8]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="applied">Applied</SelectItem>
                <SelectItem value="shortlisted">Shortlisted</SelectItem>
                <SelectItem value="interview">Interview Done</SelectItem>
                <SelectItem value="hired">Hired</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Applicants Table */}
      <Card className="rounded-2xl border-2 border-[#E5E5E5] bg-white">
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-[#1A1F71]">
            Active Applicants ({filteredApplications?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredApplications?.length === 0 ? (
            <div className="text-center py-12 text-[#707070]">
              <Search className="h-12 w-12 mx-auto mb-4 text-[#E5E5E5]" />
              <p className="text-lg">No applicants match the filters.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-40">AI Score</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications?.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-[#1A1F71]">{app.candidate_name}</p>
                        <p className="text-xs text-[#707070]">{app.candidate_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm text-[#1A1F71]">{app.job_title}</p>
                        <p className="text-xs text-[#707070]">{app.job_company}</p>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(app.status)}</TableCell>
                    <TableCell>
                      {app.ai_score !== null && app.ai_score !== undefined ? (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#707070]">Score</span>
                            <span className="font-semibold text-[#1A1F71]">{app.ai_score}</span>
                          </div>
                          <AnimatedProgress value={app.ai_score} />
                        </div>
                      ) : (
                        <span className="text-xs text-[#707070]">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-[#707070]">
                      {new Date(app.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/hr/applicants/${app.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full text-[#00CFC8] border-[#00CFC8] hover:bg-[#00CFC8]/5"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}