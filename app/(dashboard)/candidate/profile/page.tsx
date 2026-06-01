// app/(dashboard)/candidate/profile/page.tsx
'use client';
import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { profileAPI, resumesAPI, applicationsAPI } from '@/lib/api'; // ✅ added applicationsAPI
import { useDropzone } from 'react-dropzone';
import ReactCrop, { centerCrop, makeAspectCrop, type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Edit, Save, Award, TrendingUp, Calendar,
  Mail, Phone, MapPin, Briefcase, Loader2, Upload, Camera,
  Clock, Eye
} from 'lucide-react';
import Link from 'next/link';

const schema = z.object({
  full_name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  total_experience: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

function getCroppedImg(image: HTMLImageElement, crop: Crop) {
  const canvas = document.createElement('canvas');
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  canvas.width = crop.width * scaleX;
  canvas.height = crop.height * scaleY;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    canvas.width,
    canvas.height
  );
  return new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.9);
  });
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api').replace('/api', '');

export default function CandidateProfilePage() {
  const { user, status: authStatus } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '',
      phone: '',
      location: '',
      summary: '',
      total_experience: '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        full_name: user.full_name || '',
        phone: user.phone || '',
        location: user.location || '',
        summary: user.summary || '',
        total_experience: user.total_experience?.toString() || '',
      });
    }
  }, [user, reset]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload: any = { ...data };
      payload.total_experience = data.total_experience ? parseFloat(data.total_experience) : undefined;
      return profileAPI.update(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast({ title: 'Profile updated successfully' });
      setIsEditing(false);
    },
    onError: () => {
      toast({ title: 'Failed to update profile', variant: 'destructive' });
    },
  });

  const onSubmit = (data: FormData) => updateProfileMutation.mutate(data);

  // ---------- resume upload ----------
  const { getRootProps: getResumeRootProps, getInputProps: getResumeInputProps, isDragActive: isResumeDrag } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: (files) => setResumeFile(files[0]),
  });

  const uploadResumeMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await resumesAPI.upload(formData);
      return res.data;
    },
    onSuccess: () => {
      toast({ title: 'Resume uploaded! Parsing in background...' });
      setResumeFile(null);
      // Poll every 4s until resume is parsed (up to ~60s)
      let attempts = 0;
      const poll = setInterval(() => {
        attempts++;
        queryClient.invalidateQueries({ queryKey: ['my-resumes'] });
        queryClient.invalidateQueries({ queryKey: ['user'] });
        if (attempts >= 15) clearInterval(poll);
      }, 4000);
    },
    onError: (err: any) => {
      toast({ title: 'Upload failed', description: err.response?.data?.detail || 'Error uploading resume', variant: 'destructive' });
    },
  });

  const handleResumeUpload = () => {
    if (resumeFile) uploadResumeMutation.mutate(resumeFile);
  };

  // ---------- avatar crop & upload ----------
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setAvatarFile(file);
      const url = URL.createObjectURL(file);
      setCropSrc(url);
      setCrop(undefined);
      setCropDialogOpen(true);
    }
  };

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    const cropObj = centerCrop(
      makeAspectCrop({ unit: '%', width: 80 }, 1, width, height),
      width,
      height
    );
    setCrop(cropObj);
  };

  const handleCropSave = async () => {
    if (!imgRef.current || !crop || !avatarFile) return;
    try {
      const croppedBlob = await getCroppedImg(imgRef.current, crop);
      const formData = new FormData();
      formData.append('avatar', croppedBlob, avatarFile.name);
      await profileAPI.uploadAvatar(formData);
      toast({ title: 'Profile photo updated!' });
      setAvatarFile(null);
      setCropSrc(null);
      setCropDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['user'] });
    } catch (err: any) {
      toast({ title: 'Upload failed', variant: 'destructive' });
    }
  };

  // ---------- fetch parsed resume ----------
  const { data: resumes } = useQuery({
    queryKey: ['my-resumes'],
    queryFn: async () => {
      const res = await resumesAPI.list();
      return res.data;
    },
    enabled: !!user,
  });

  const latestParsedResume = resumes?.find((r: any) => r.parse_status?.toLowerCase() === 'parsed') || null;
  const skills = latestParsedResume?.skills || [];
  const education = latestParsedResume?.education || [];
  const experience = latestParsedResume?.experience || [];

  // ---------- fetch applications (new) ----------
  const { data: applications } = useQuery({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await applicationsAPI.list();
      return res.data;
    },
    enabled: !!user,
  });

  const appliedJobsCount = applications?.length || 0;

  if (authStatus === 'pending') {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8 ">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-[#1A1F71] mb-2">My Profile</h1>
          <p className="text-[#707070]">Manage your personal information and track your progress</p>
        </div>
      </div>

      {/* Resume Upload Card */}
      <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all mb-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00CFC8]/10 flex items-center justify-center text-[#00CFC8]">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-[#1A1F71]">Update Your Resume</h3>
              <p className="text-sm text-[#707070]">Upload a new PDF to refresh your parsed skills, education, and experience.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div
              {...getResumeRootProps()}
              className={`flex-1 md:flex-none border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition ${
                isResumeDrag ? 'border-[#00CFC8] bg-[#00CFC8]/5' : 'border-[#E5E5E5] hover:border-[#00CFC8]'
              }`}
            >
              <input {...getResumeInputProps()} />
              {resumeFile ? (
                <p className="text-sm text-[#00CFC8]">📄 {resumeFile.name}</p>
              ) : (
                <p className="text-sm text-[#707070]">Drag PDF here or click</p>
              )}
            </div>
            <Button
              onClick={handleResumeUpload}
              disabled={!resumeFile || uploadResumeMutation.isPending}
              className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white"
            >
              {uploadResumeMutation.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                'Upload'
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] flex items-center justify-center text-white">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{latestParsedResume ? 'Parsed' : 'No Resume'}</div>
              <div className="text-sm text-[#707070]">Resume Status</div>
              <div className="text-xs text-[#00CFC8] mt-1">Skills: {skills.length}</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#27AE60] to-[#00CFC8] flex items-center justify-center text-white">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{experience.length || '0'}</div>
              <div className="text-sm text-[#707070]">Roles Parsed</div>
              <div className="text-xs text-[#00CFC8] mt-1">{user?.total_experience || '0'} yrs experience</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F2C94C] to-[#27AE60] flex items-center justify-center text-white">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{appliedJobsCount}</div>
              <div className="text-sm text-[#707070]">Applications</div>
              <div className="text-xs text-[#00CFC8] mt-1">Track your job applications</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Profile Card */}
      <Card className="p-6 md:p-8 rounded-3xl border-2 border-[#E5E5E5] mb-8 shadow-sm hover:shadow-md transition-all">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
            <div className="relative group">
              <Avatar className="w-28 h-28 border-4 border-[#00CFC8] shadow-lg">
                <AvatarImage src={user?.avatar ? `${API_BASE}${user.avatar}` : undefined} />
                <AvatarFallback className="bg-gradient-to-br from-[#00CFC8] to-[#1A1F71] text-white text-3xl">
                  {user?.full_name?.split(' ').map((n: string) => n[0]).join('')?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => avatarInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-[#00CFC8] p-2 rounded-full border-2 border-white shadow-md hover:scale-110 transition-transform"
                title="Change photo"
              >
                <Camera className="w-4 h-4 text-white" />
              </button>
              <input
                type="file"
                ref={avatarInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
              />
            </div>

            <div>
              <div className="flex items-center gap-3 flex-wrap justify-center md:justify-start">
                <h2 className="text-2xl md:text-3xl font-bold text-[#1A1F71]">{user?.full_name || 'Your Name'}</h2>
                <Badge className="bg-[#00CFC8]/10 text-[#00CFC8] border-0 text-sm">Verified</Badge>
              </div>
              <div className="space-y-2 mt-3">
                <div className="flex items-center gap-2 text-[#707070] justify-center md:justify-start">
                  <Mail className="w-4 h-4" />
                  <span>{user?.email || 'Not provided'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#707070] justify-center md:justify-start">
                  <Phone className="w-4 h-4" />
                  <span>{user?.phone || 'Not provided'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#707070] justify-center md:justify-start">
                  <MapPin className="w-4 h-4" />
                  <span>{user?.location || 'Not specified'}</span>
                </div>
                <div className="flex items-center gap-2 text-[#707070] justify-center md:justify-start">
                  <TrendingUp className="w-4 h-4" />
                  <span>{user?.total_experience ? `${user.total_experience} years` : 'Not specified'}</span>
                </div>
                {user?.summary && (
                  <div className="flex items-start gap-2 text-[#707070] justify-center md:justify-start mt-2">
                    <Calendar className="w-4 h-4 mt-0.5" />
                    <span>{user.summary}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <Button
            onClick={() => setIsEditing(!isEditing)}
            className="bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full px-6"
          >
            <Edit className="w-4 h-4 mr-2" />
            {isEditing ? "Cancel" : "Edit Profile"}
          </Button>
        </div>

        {/* Edit Form */}
        {isEditing && (
          <div className="mt-6 p-6 bg-gradient-to-br from-[#F5F5F5] to-white rounded-2xl border border-[#E5E5E5]">
            <form onSubmit={handleSubmit(onSubmit)} className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Full Name</label>
                <Input {...register('full_name')} className="rounded-xl border-[#E5E5E5] bg-white" />
                {errors.full_name && <p className="text-red-500 text-sm">{errors.full_name.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email (read-only)</label>
                <Input value={user?.email || ''} disabled className="rounded-xl bg-gray-50" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone</label>
                <Input {...register('phone')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Location</label>
                <Input {...register('location')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Total Experience (years)</label>
                <Input type="number" step="0.1" {...register('total_experience')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-medium">Professional Summary</label>
                <Textarea rows={4} {...register('summary')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="md:col-span-2 flex gap-3">
                <Button type="submit" disabled={isSubmitting || updateProfileMutation.isPending} className="bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white rounded-full">
                  <Save className="w-4 h-4 mr-2" />
                  {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)} className="rounded-full">
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}
      </Card>

      {/* Tabs Section */}
<Tabs defaultValue="skills" className="w-full">
  <TabsList className="grid w-full grid-cols-2 bg-white border-2 border-[#E5E5E5] rounded-2xl overflow-hidden p-0 h-12">
  <TabsTrigger
    value="skills"
    className="h-full w-full !flex !items-center !justify-center !text-center m-0 p-0 text-sm font-medium transition-all
      data-[state=active]:bg-[#00CFC8] data-[state=active]:text-white data-[state=active]:rounded-2xl
      data-[state=inactive]:text-[#707070] hover:text-[#1A1F71]
      rounded-none shadow-none border-none"
  >
    <span className="w-full">Skills & Education</span>
  </TabsTrigger>
  <TabsTrigger
    value="experience"
    className="h-full w-full !flex !items-center !justify-center !text-center m-0 p-0 text-sm font-medium transition-all
      data-[state=active]:bg-[#00CFC8] data-[state=active]:text-white data-[state=active]:rounded-2xl
      data-[state=inactive]:text-[#707070] hover:text-[#1A1F71]
      rounded-none shadow-none border-none"
  >
    <span className="w-full">Experience</span>
  </TabsTrigger>
</TabsList>
  {/* Skills & Education Tab */}
  <TabsContent value="skills">
    <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
      <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Extracted Skills</h3>
      <div className="flex flex-wrap gap-2 mb-6">
        {skills.length > 0 ? skills.map((skill: string) => (
          <Badge key={skill} className="bg-[#00CFC8]/10 text-[#00CFC8] border-0 rounded-full px-3 py-1">
            {skill}
          </Badge>
        )) : (
          <p className="text-[#707070]">No skills parsed yet. Upload your resume to extract skills.</p>
        )}
      </div>

      <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Education</h3>
      {education.length > 0 ? (
        <ul className="space-y-2">
          {education.map((edu: any, idx: number) => (
            <li key={idx} className="flex items-center gap-2 text-[#707070]">
              <Calendar className="h-4 w-4 text-[#00CFC8]" />
              {typeof edu === 'string' ? edu : `${edu.degree} - ${edu.institution} (${edu.year})`}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[#707070]">No education data parsed yet.</p>
      )}
    </Card>
  </TabsContent>

  {/* Experience Tab */}
  <TabsContent value="experience">
    <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5]">
      <h3 className="text-xl font-bold text-[#1A1F71] mb-4">Work Experience</h3>
      {experience.length > 0 ? (
        <ul className="space-y-3">
          {experience.map((exp: any, idx: number) => (
            <li key={idx} className="border-l-2 border-[#00CFC8] pl-4">
              <div className="font-medium text-[#1A1F71]">
                {typeof exp === 'string' ? exp : exp.title}
              </div>
              {typeof exp === 'object' && exp.company && (
                <div className="text-sm text-[#707070]">{exp.company} • {exp.duration}</div>
              )}
              {typeof exp === 'object' && exp.description && (
                <p className="text-sm text-[#707070] mt-1">{exp.description}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[#707070]">No experience data parsed yet.</p>
      )}
    </Card>
  </TabsContent>
</Tabs>
      {/* Crop Dialog */}
      <Dialog open={cropDialogOpen} onOpenChange={setCropDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Crop Profile Photo</DialogTitle>
          </DialogHeader>
          {cropSrc && (
            <ReactCrop crop={crop} onChange={(c) => setCrop(c)} aspect={1} circularCrop>
              <img
                ref={imgRef}
                src={cropSrc}
                onLoad={onImageLoad}
                alt="Crop"
                className="max-h-80 w-full object-contain"
              />
            </ReactCrop>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCropDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCropSave}>Save Photo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}