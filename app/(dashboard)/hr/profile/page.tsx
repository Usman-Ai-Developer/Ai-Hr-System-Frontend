// app/(dashboard)/hr/profile/page.tsx
'use client';
import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { profileAPI, hrAPI } from '@/lib/api';
import ReactCrop, { centerCrop, makeAspectCrop, type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Edit, Save, Mail, Phone, Building2, Briefcase, FileText, Loader2, Camera,
  Award, TrendingUp, Users
} from 'lucide-react';

const schema = z.object({
  full_name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional(),
  location: z.string().optional(),
  company_name: z.string().optional(),
  institute_name: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  summary: z.string().optional(),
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

export default function HRProfilePage() {
  const { user, status: authStatus } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  // ---- avatar states ----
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
      company_name: '',
      institute_name: '',
      department: '',
      designation: '',
      summary: '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        full_name: user.full_name || '',
        phone: user.phone || '',
        location: user.location || '',
        company_name: user.company_name || '',
        institute_name: user.institute_name || '',
        department: user.department || '',
        designation: user.designation || '',
        summary: user.summary || '',
      });
    }
  }, [user, reset]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: FormData) => profileAPI.update(data),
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

  // ---------- fetch HR dashboard stats ----------
  const { data: dashboardData } = useQuery({
    queryKey: ['hr-dashboard'],
    queryFn: async () => {
      const res = await hrAPI.dashboard();
      return res.data;
    },
    enabled: !!user,
  });

  const totalJobs = dashboardData?.length || 0;
  const totalApplicants = dashboardData
    ? dashboardData.reduce((acc: number, job: any) => acc + job.total_applicants, 0)
    : 0;
  const activeJobs = dashboardData
    ? dashboardData.filter((job: any) => job.is_active).length
    : 0;

  if (authStatus === 'pending') {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#1A1F71]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8 bg-gradient-to-b from-[#EFFFFF] to-white max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-[#1A1F71] mb-2">HR Profile</h1>
          <p className="text-[#707070]">Manage your recruiter information</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1A1F71] to-[#1A1F71]/80 flex items-center justify-center text-white">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{totalJobs}</div>
              <div className="text-sm text-[#707070]">Jobs Posted</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#27AE60] to-[#00CFC8] flex items-center justify-center text-white">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{totalApplicants}</div>
              <div className="text-sm text-[#707070]">Total Applicants</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-3xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F2C94C] to-[#27AE60] flex items-center justify-center text-white">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1A1F71]">{activeJobs}</div>
              <div className="text-sm text-[#707070]">Active Jobs</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Profile Card */}
      <Card className="p-6 md:p-8 rounded-3xl border-2 border-[#E5E5E5] mb-8 shadow-sm hover:shadow-md transition-all">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
            <div className="relative group">
              <Avatar className="w-28 h-28 border-4 border-[#1A1F71] shadow-lg">
                <AvatarImage src={user?.avatar ? `${API_BASE}${user.avatar}` : undefined} />
                <AvatarFallback className="bg-gradient-to-br from-[#1A1F71] to-[#00CFC8] text-white text-3xl">
                  {user?.full_name?.split(' ').map((n: string) => n[0]).join('')?.toUpperCase() || 'HR'}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => avatarInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-[#1A1F71] p-2 rounded-full border-2 border-white shadow-md hover:scale-110 transition-transform"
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
                <Badge className="bg-[#1A1F71]/10 text-[#1A1F71] border-0 text-sm">HR Recruiter</Badge>
              </div>
              <p className="text-[#707070] mt-1">{user?.email || 'No email'}</p>
            </div>
          </div>
          <Button
            onClick={() => setIsEditing(!isEditing)}
            className="bg-[#1A1F71] hover:bg-[#1A1F71]/90 text-white rounded-full px-6"
          >
            <Edit className="w-4 h-4 mr-2" />
            {isEditing ? "Cancel" : "Edit Profile"}
          </Button>
        </div>

        {/* View Mode – all fields */}
        {!isEditing && (
          <div className="grid gap-4 md:grid-cols-2 mt-6">
            <ProfileItem icon={Phone} label="Phone" value={user?.phone || 'Not provided'} />
            <ProfileItem icon={Building2} label="Company Name" value={user?.company_name || 'Not provided'} />
            <ProfileItem icon={Building2} label="Institute Name" value={user?.institute_name || 'Not provided'} />
            <ProfileItem icon={Briefcase} label="Department" value={user?.department || 'Not provided'} />
            <ProfileItem icon={Briefcase} label="Designation" value={user?.designation || 'Not provided'} />
            <ProfileItem icon={Mail} label="Location" value={user?.location || 'Not specified'} />
            <div className="md:col-span-2">
              <ProfileItem icon={FileText} label="Professional Summary" value={user?.summary || 'No summary provided'} />
            </div>
          </div>
        )}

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
                <label className="text-sm font-medium">Company Name</label>
                <Input {...register('company_name')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Institute Name</label>
                <Input {...register('institute_name')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Department</label>
                <Input {...register('department')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Designation</label>
                <Input {...register('designation')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-medium">Professional Summary</label>
                <Textarea rows={4} {...register('summary')} className="rounded-xl border-[#E5E5E5] bg-white" />
              </div>
              <div className="md:col-span-2 flex gap-3">
                <Button type="submit" disabled={isSubmitting || updateProfileMutation.isPending} className="bg-[#1A1F71] hover:bg-[#1A1F71]/90 text-white rounded-full">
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

function ProfileItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-[#1A1F71]/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-[#1A1F71]" />
      </div>
      <div>
        <p className="text-xs text-[#707070]">{label}</p>
        <p className="text-sm font-medium text-[#1A1F71] whitespace-pre-wrap">{value}</p>
      </div>
    </div>
  );
}