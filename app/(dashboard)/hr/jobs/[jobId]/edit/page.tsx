'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { X, Loader2 } from 'lucide-react';

const schema = z.object({
  title: z.string().min(1, 'Title required'),
  company_name: z.string().min(1, 'Company required'),
  location: z.string().min(1, 'Location required'),
  description: z.string().min(10, 'Description too short'),
  experience_required: z.number().min(0),
  requirements: z.string().optional(),
  department: z.string().optional(),
  is_active: z.boolean().default(true),
});

export default function EditJobPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const jobId = params.jobId as string;

  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Fetch existing job
  const { data: job, isLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const res = await jobsAPI.get(jobId);
      return res.data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      company_name: '',
      location: '',
      description: '',
      experience_required: 0,
      requirements: '',
      department: '',
      is_active: true,
    },
  });

  // Pre-fill form when job loads
  useEffect(() => {
    if (job) {
      reset({
        title: job.title,
        company_name: job.company_name,
        location: job.location,
        description: job.description,
        experience_required: job.experience_required,
        requirements: job.requirements || '',
        department: job.department || '',
        is_active: job.is_active,
      });
      setSkills(job.skills_required || []);
    }
  }, [job, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => jobsAPI.update(jobId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
      queryClient.invalidateQueries({ queryKey: ['hr-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      router.push('/hr/jobs');
    },
    onError: (err: any) => setError(err.response?.data?.detail || 'Failed to update job'),
  });

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput('');
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  const onSubmit = (data: any) => {
    if (skills.length === 0) {
      setError('Please add at least one required skill');
      return;
    }
    setError(null);
    updateMutation.mutate({
      ...data,
      skills_required: skills,
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Edit Job</h2>
        <p className="text-muted-foreground">Update job posting details</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Job Details</CardTitle>
          <CardDescription>All fields marked * are required</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Job Title *</label>
                <Input {...register('title')} />
                {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Company Name *</label>
                <Input {...register('company_name')} />
                {errors.company_name && <p className="text-sm text-red-500">{errors.company_name.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Location *</label>
                <Input {...register('location')} />
                {errors.location && <p className="text-sm text-red-500">{errors.location.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Experience Required (years) *</label>
                <Input type="number" min="0" step="1" {...register('experience_required', { valueAsNumber: true })} />
                {errors.experience_required && <p className="text-sm text-red-500">{errors.experience_required.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description *</label>
              <Textarea rows={5} {...register('description')} />
              {errors.description && <p className="text-sm text-red-500">{errors.description.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Requirements</label>
              <Textarea rows={4} {...register('requirements')} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Department (Optional)</label>
              <Input {...register('department')} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Required Skills *</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Python"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                />
                <Button type="button" onClick={addSkill}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="gap-1">
                    {skill}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => removeSkill(skill)} />
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input type="checkbox" id="is_active" {...register('is_active')} />
              <label htmlFor="is_active" className="text-sm font-medium">Active (visible to candidates)</label>
            </div>

            {error && <div className="text-sm text-red-500">{error}</div>}

            <div className="flex gap-4 justify-end">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting || updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}