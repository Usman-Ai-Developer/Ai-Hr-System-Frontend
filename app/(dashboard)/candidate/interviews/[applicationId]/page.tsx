'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { interviewsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { Loader2, CheckCircle, AlertCircle, ArrowRight, ArrowLeft, Video } from 'lucide-react';

interface InterviewSession {
  id: string;
  application: string;
  generated_questions: string[];
  is_completed: boolean;
  started_at: string | null;
}

export default function InterviewSessionPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.applicationId as string;

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showStartConfirm, setShowStartConfirm] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [hasRecordedData, setHasRecordedData] = useState(false);

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const currentQuestionRef = useRef(currentQuestionIndex);

  useEffect(() => {
    currentQuestionRef.current = currentQuestionIndex;
  }, [currentQuestionIndex]);

  useEffect(() => {
    chunksRef.current = recordedChunks;
  }, [recordedChunks]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
      return () => {
        synthRef.current?.cancel();
      };
    }
  }, []);

  const { data: session, isLoading, isError } = useQuery({
    queryKey: ['interview-session', applicationId],
    queryFn: async () => {
      const res = await interviewsAPI.getSession(applicationId);
      return res.data as InterviewSession;
    },
    enabled: !!applicationId,
  });

  const startMutation = useMutation({
    mutationFn: () => interviewsAPI.start(applicationId),
    onSuccess: () => {
      setInterviewStarted(true);
      setShowStartConfirm(false);
      startCameraAndCountdown();
    },
  });

  const submitAnswerMutation = useMutation({
    mutationFn: async (formData: FormData) => interviewsAPI.submitAnswer(formData),
    onSuccess: () => {
      if (session && currentQuestionIndex < session.generated_questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
        setRecordedChunks([]);
        setHasRecordedData(false);
        setTimeout(() => {
          startContinuousRecording();
          speakCurrentQuestion();
        }, 200);
      } else {
        stopMediaTracks();
        interviewsAPI.complete(applicationId).then(() => {
          router.push(`/candidate/interviews/${applicationId}/results`);
        });
      }
    },
    onError: (err: any) => {
      setError('Failed to submit answer. Please try again.');
    },
    onSettled: () => setIsSubmitting(false),
  });

  const startCameraAndCountdown = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 },
      });
      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCountdown(3);
    } catch (err) {
      console.error('Camera/mic error:', err);
      setError('Camera/microphone access denied.');
    }
  };

  const stopMediaTracks = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      setMediaStream(null);
    }
  };

  const speakCurrentQuestion = () => {
    if (!session || !synthRef.current) return;
    const idx = currentQuestionRef.current;
    const questionText = session.generated_questions[idx];
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(questionText);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    const voices = synthRef.current.getVoices();
    const preferredVoice = voices.find(v => v.name.includes('Google UK') || v.name.includes('Samantha') || v.name.includes('Female'));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthRef.current.speak(utterance);
  };

  useEffect(() => {
    if (countdown === 0) {
      startContinuousRecording();
      setCountdown(null);
      speakCurrentQuestion();
    }
    if (countdown !== null && countdown > 0) {
      const timer = setTimeout(() => setCountdown(prev => (prev !== null ? prev - 1 : null)), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const startContinuousRecording = () => {
    if (!mediaStream) return;
    try {
      const options = { mimeType: 'video/webm' };
      const recorder = new MediaRecorder(mediaStream, options);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setRecordedChunks(prev => [...prev, event.data]);
          setHasRecordedData(true);
        }
      };
      recorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        setError('Recording error. Please refresh.');
      };
      recorder.start(1000);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start MediaRecorder:', err);
      setError('Could not start recording.');
    }
  };

  const handleNext = async () => {
    if (!mediaRecorderRef.current || chunksRef.current.length === 0 || !session) {
      setError('No recording data available.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    if (mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    await new Promise(resolve => setTimeout(resolve, 500));
    const blob = new Blob(chunksRef.current, { type: 'video/webm' });
    const formData = new FormData();
    formData.append('session', session.id);
    formData.append('question_order', String(currentQuestionIndex + 1));
    formData.append('question_text', session.generated_questions[currentQuestionIndex]);
    formData.append('video_file', blob, `answer_${currentQuestionIndex}_${Date.now()}.webm`);
    submitAnswerMutation.mutate(formData);
  };

  const handleFinish = async () => {
    if (!mediaRecorderRef.current || chunksRef.current.length === 0 || !session) {
      setError('No recording data available.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    if (mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    await new Promise(resolve => setTimeout(resolve, 500));
    const blob = new Blob(chunksRef.current, { type: 'video/webm' });
    const formData = new FormData();
    formData.append('session', session.id);
    formData.append('question_order', String(currentQuestionIndex + 1));
    formData.append('question_text', session.generated_questions[currentQuestionIndex]);
    formData.append('video_file', blob, `answer_${currentQuestionIndex}_${Date.now()}.webm`);
    submitAnswerMutation.mutate(formData);
  };

  const handleStartInterview = () => setShowStartConfirm(true);
  const confirmStartInterview = () => startMutation.mutate();

  const handleSkip = () => {
    if (currentQuestionIndex < (session?.generated_questions.length || 0) - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setRecordedChunks([]);
      setHasRecordedData(false);
      setError(null);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setTimeout(() => {
        startContinuousRecording();
        speakCurrentQuestion();
      }, 200);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setRecordedChunks([]);
      setHasRecordedData(false);
      setError(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#00CFC8]" />
      </div>
    );
  }

  if (isError || !session) {
    return (
      <div className="text-center py-12 text-red-500">
        Failed to load interview session. Please try again later.
      </div>
    );
  }

  if (session.is_completed) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-[#1A1F71]">Interview Completed</h2>
        <p className="text-[#707070]">Your answers have been submitted and are being analyzed.</p>
        <Button onClick={() => router.push(`/candidate/interviews/${applicationId}/results`)} className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90">
          View Results
        </Button>
      </div>
    );
  }

  const questions = session.generated_questions;
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  return (
    <>
      <AlertDialog open={showStartConfirm} onOpenChange={setShowStartConfirm}>
        <AlertDialogContent className="rounded-2xl border-2 border-[#E5E5E5] p-6 max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold text-[#1A1F71]">
              Start Interview?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#707070]">
              Once you start, your camera will remain on throughout the interview.
              Recording will happen continuously, and each answer will be saved when
              you click "Next". Are you ready to begin?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-3">
            <AlertDialogCancel className="rounded-full border-[#E5E5E5] text-[#707070] hover:bg-gray-50">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
  onClick={confirmStartInterview}
  className="!bg-[#00CFC8] hover:!bg-[#00CFC8]/90 !text-white rounded-full shadow-md"
>
  Start Interview
</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#1A1F71]">AI Interview</h2>
          <Badge className="rounded-full bg-[#00CFC8]/10 text-[#00CFC8] border-0">
            Question {currentQuestionIndex + 1} of {questions.length}
          </Badge>
        </div>

        <Card className="rounded-2xl border-2 border-[#E5E5E5] hover:shadow-lg transition-all bg-white">
          <CardHeader>
            <CardTitle className="text-xl leading-relaxed text-[#1A1F71]">{currentQuestion}</CardTitle>
            <CardDescription className="text-[#707070]">
              {isSpeaking ? (
                <span className="text-[#00CFC8]">🔊 AI is speaking...</span>
              ) : !interviewStarted ? (
                'Click "Start Interview" to begin.'
              ) : (
                'Camera is on. Answer the question, then click "Next".'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!interviewStarted ? (
              <Button onClick={handleStartInterview} className="w-full rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white py-6 text-lg shadow-md hover:shadow-xl transition-all">
                <Video className="w-5 h-5 mr-2" /> Start Interview
              </Button>
            ) : (
              <div className="space-y-4 relative">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full rounded-2xl border border-[#E5E5E5] bg-black"
                  style={{ transform: 'scaleX(-1)' }}
                />
                {countdown !== null && countdown > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-2xl">
                    <span className="text-6xl font-bold text-white">{countdown}</span>
                  </div>
                )}
                {isRecording && (
                  <div className="flex justify-end">
                    <Badge className="bg-red-500 text-white animate-pulse rounded-full px-3 py-1">🔴 Recording</Badge>
                  </div>
                )}
                {!isRecording && interviewStarted && !hasRecordedData && countdown === null && (
                  <p className="text-yellow-600 text-sm">Recording not active. Please wait or refresh.</p>
                )}
              </div>
            )}
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}
          </CardContent>
          {interviewStarted && (
            <CardFooter className="flex justify-between">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0 || isSubmitting}
                className="rounded-full border-[#E5E5E5] text-[#707070] hover:bg-[#00CFC8]/5 hover:text-[#1A1F71]"
              >
                <ArrowLeft className="h-4 w-4 mr-2" /> Previous
              </Button>
              <div className="flex gap-2">
                {!isLastQuestion && (
                  <Button
                    variant="outline"
                    onClick={handleSkip}
                    disabled={isSubmitting}
                    className="rounded-full border-[#E5E5E5] text-[#707070] hover:bg-[#00CFC8]/5 hover:text-[#1A1F71]"
                  >
                    Skip <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
                <Button
                  onClick={isLastQuestion ? handleFinish : handleNext}
                  disabled={isSubmitting || !hasRecordedData}
                  className="rounded-full bg-[#00CFC8] hover:bg-[#00CFC8]/90 text-white shadow-md hover:shadow-lg transition-all"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </span>
                  ) : isLastQuestion ? (
                    'Submit & Finish'
                  ) : (
                    'Next'
                  )}
                </Button>
              </div>
            </CardFooter>
          )}
        </Card>
      </div>
    </>
  );
}