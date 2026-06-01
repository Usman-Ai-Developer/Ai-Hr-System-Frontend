// app/(dashboard)/hr/jobs/page.tsx
'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsAPI } from '@/lib/api';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Loader2, Briefcase, MapPin, Users } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function HRJobsPage() {
  const queryClient = useQueryClient();
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['hr-jobs'],
    queryFn: async () => {
      const res = await jobsAPI.list();
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setDeleteJobId(null);
    },
  });

  const handleDelete = () => {
    if (deleteJobId) {
      deleteMutation.mutate(deleteJobId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-[#1A1F71]">Manage Jobs</h2>
          <p className="text-[#707070]">View and manage your job postings</p>
        </div>
        <Link href="/hr/jobs/new">
          <Button className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white shadow-md hover:shadow-lg transition-all">
            <Plus className="h-4 w-4 mr-2" />
            Post New Job
          </Button>
        </Link>
      </div>

      {/* Jobs Grid */}
      <div className="grid gap-4">
        {jobs?.map((job: any) => (
          <Card key={job.id} className="rounded-2xl border-2 border-[#E5E5E5] hover:border-[#00CFC8] hover:shadow-lg transition-all duration-300">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-xl font-semibold text-[#1A1F71]">{job.title}</CardTitle>
                <CardDescription className="flex items-center gap-4 mt-1 text-[#707070]">
                  <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> {job.company_name}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {job.location}</span>
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {job.applicants?.length || 0} applicants</span>
                </CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={`rounded-full ${job.is_active ? 'bg-[#00CFC8]/10 text-[#00CFC8]' : 'bg-gray-100 text-gray-600'} border-0`}>
                  {job.is_active ? 'Active' : 'Closed'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent>
              <div className="flex gap-4">
                <Link href={`/hr/jobs/${job.id}/edit`}>
                  <Button variant="outline" size="sm" className="rounded-full border-[#E5E5E5] text-[#707070] hover:bg-[#00CFC8]/5 hover:text-[#1A1F71]">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                  onClick={() => setDeleteJobId(job.id)}
                  disabled={deleteMutation.isPending && deleteJobId === job.id}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {jobs?.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-[#00CFC8]/10 flex items-center justify-center mx-auto mb-4">
              <Briefcase className="h-8 w-8 text-[#00CFC8]" />
            </div>
            <h3 className="text-xl font-semibold text-[#1A1F71] mb-2">No Jobs Posted Yet</h3>
            <p className="text-[#707070] mb-6">Create your first job posting to start hiring.</p>
            <Link href="/hr/jobs/new">
              <Button className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Post New Job
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteJobId} onOpenChange={() => setDeleteJobId(null)}>
        <AlertDialogContent className="rounded-2xl border-2 border-[#E5E5E5]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#1A1F71]">Are you sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#707070]">
              This action cannot be undone. The job posting will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-full bg-red-600 hover:bg-red-700 text-white">
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}