// app/(dashboard)/hr/jobs/new/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { jobsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { X, Plus, Loader2 } from 'lucide-react';

const schema = z.object({
  title: z.string().min(1, 'Job title is required'),
  company_name: z.string().min(1, 'Company name is required'),
  location: z.string().min(1, 'Location is required'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  experience_required: z.number().min(0, 'Experience must be 0 or greater'),
  requirements: z.string().min(10, 'Requirements are required'),
  department: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewJobPage() {
  const router = useRouter();
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      company_name: '',
      location: '',
      description: '',
      experience_required: undefined as any, // placeholder visible
      requirements: '',
      department: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) => jobsAPI.create(data),
    onSuccess: () => {
      router.push('/hr/jobs');
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Failed to create job');
    },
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

  const onSubmit = (data: FormData) => {
    if (skills.length === 0) {
      setError('Please add at least one required skill');
      return;
    }
    setError(null);
    mutation.mutate({
      ...data,
      experience_required: data.experience_required ? Number(data.experience_required) : 0,
      skills_required: skills,
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-[#1A1F71]">Post a New Job</h2>
        <p className="text-[#707070]">Fill in the details below to create a job posting</p>
      </div>

      <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
        <CardHeader className="border-b border-[#E5E5E5]">
          <CardTitle className="text-xl font-semibold text-[#1A1F71]">Job Details</CardTitle>
          <CardDescription className="text-[#707070]">All fields marked * are required</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1A1F71]">Job Title *</label>
                <Input
                  placeholder="e.g. Senior Backend Developer"
                  {...register('title')}
                  className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
                />
                {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1A1F71]">Company Name *</label>
                <Input
                  placeholder="Your company"
                  {...register('company_name')}
                  className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
                />
                {errors.company_name && <p className="text-red-500 text-sm">{errors.company_name.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1A1F71]">Location *</label>
                <Input
                  placeholder="e.g. Remote / New York"
                  {...register('location')}
                  className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
                />
                {errors.location && <p className="text-red-500 text-sm">{errors.location.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1A1F71]">Experience Required (years) *</label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 2"
                  {...register('experience_required', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
                  className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
                />
                {errors.experience_required && <p className="text-red-500 text-sm">{errors.experience_required.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1A1F71]">Description *</label>
              <Textarea
                placeholder="Describe the role, responsibilities, and perks..."
                rows={5}
                {...register('description')}
                className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
              />
              {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1A1F71]">Requirements *</label>
              <Textarea
                placeholder="List the key requirements and qualifications..."
                rows={4}
                {...register('requirements')}
                className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
              />
              {errors.requirements && <p className="text-red-500 text-sm">{errors.requirements.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1A1F71]">Department (Optional)</label>
              <Input
                placeholder="e.g. Engineering"
                {...register('department')}
                className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
              />
            </div>

            {/* Skills Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1A1F71]">Required Skills *</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Python"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                  className="rounded-xl border-[#E5E5E5] focus:border-[#00CFC8] focus:ring-[#00CFC8]"
                />
                <Button
                  type="button"
                  onClick={addSkill}
                  className="rounded-xl bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="rounded-full bg-[#00CFC8]/10 text-[#00CFC8] gap-1 pl-3 pr-2 py-1">
                    {skill}
                    <X className="h-3 w-3 cursor-pointer ml-1" onClick={() => removeSkill(skill)} />
                  </Badge>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">{error}</div>
            )}

            <div className="flex gap-4 justify-end pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                className="rounded-full border-[#E5E5E5] text-[#707070] hover:bg-[#00CFC8]/5"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || mutation.isPending}
                className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white shadow-md hover:shadow-lg transition-all"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Post Job'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}