import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  Loader2,
  Lock,
  MessageSquareHeart,
  PhoneCall,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SUPPORT_RESOURCES } from '../data/demoData';
import {
  generateFallbackSupportReply,
  sendSupportAssistantMessage,
} from '../services/supportAssistantService';
import { ContactChannelOption, StudentProfile, SupportChatMessage } from '../types/wellbeing';
import { extractSafeErrorMessage, toSafeString, toSafeStringArray } from '../utils/safeText';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';

interface AISupportPageProps {
  activeStudent: StudentProfile;
  messages: SupportChatMessage[];
  onAppendMessages: (newMessages: SupportChatMessage[]) => void;
  onClearConversation: () => void;
  onCreateSupportRequest: (
    topic: string,
    channel: ContactChannelOption,
    note: string,
    sharePriorHistory: boolean
  ) => void;
  onGoToCheckIn: () => void;
  onGoToDashboard: () => void;
  onGoToEarlyWarning: () => void;
}

const CONVERSATION_STARTERS = [
  {
    topic: 'Exam pressure',
    prompt: 'I have multiple final exams coming up and I am feeling really pressured and overwhelmed.',
  },
  {
    topic: 'Sleep difficulties',
    prompt: 'I have been staying up late studying and struggling to get restful sleep this week.',
  },
  {
    topic: 'Time management',
    prompt: 'My assignments are piling up and I do not know how to organize my schedule without burning out.',
  },
  {
    topic: 'Feeling lonely',
    prompt: 'I have been feeling disconnected and lonely on campus lately.',
  },
  {
    topic: 'Low motivation',
    prompt: 'I feel drained and have lost motivation to keep up with my classes.',
  },
  {
    topic: 'University support',
    prompt: 'How can I talk confidentially with a university counselor or campus support service?',
  },
];

function getSourceLabel(msg: SupportChatMessage): string | null {
  if (msg.sender !== 'assistant') return null;
  if (msg.source === 'gemini') {
    const modelLabel = toSafeString(msg.model, 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite';
    return `Gemini AI (${modelLabel})`;
  }
  if (msg.source === 'fallback') {
    return 'Predefined Guided Support (AI Offline Fallback)';
  }
  if (msg.urgentSafetyFlag) {
    return 'Immediate Safety Guidance';
  }
  return 'CampusWell Support Guide';
}

export const AISupportPage: React.FC<AISupportPageProps> = ({
  activeStudent,
  messages,
  onAppendMessages,
  onClearConversation,
  onCreateSupportRequest,
  onGoToCheckIn,
  onGoToDashboard,
  onGoToEarlyWarning,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // Explicit Consent-Based Counselor Handoff Modal
  const [counselorModalOpen, setCounselorModalOpen] = useState(false);
  const [handoffTopic, setHandoffTopic] = useState('Wellbeing Support Conversation');
  const [handoffChannel, setHandoffChannel] = useState<ContactChannelOption>('Video Call');
  const [handoffNote, setHandoffNote] = useState('');
  const [shareChatSummaryConsent, setShareChatSummaryConsent] = useState(false);
  const [shareCheckInHistoryConsent, setShareCheckInHistoryConsent] = useState(true);
  const [handoffSubmitted, setHandoffSubmitted] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const sendMessageText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const studentMsg: SupportChatMessage = {
      id: `stu-${Date.now()}`,
      sender: 'student',
      text: trimmed,
      timestamp: nowTime,
    };

    const nextHistory = [...messages, studentMsg];
    onAppendMessages([studentMsg]);
    setInputValue('');
    setIsSending(true);
    setFallbackNotice(null);

    try {
      const result = await sendSupportAssistantMessage({
        message: trimmed,
        history: nextHistory,
        studentFirstName: activeStudent.firstName,
      });

      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const safeReplyText =
        toSafeString(result?.reply, '').trim() ||
        'Thank you for sharing. I am here to support you—please try rephrasing or explore the campus support options on this page.';
      const safeModel = toSafeString(result?.model, '').trim() || undefined;
      const assistantMsg: SupportChatMessage = {
        id: `ast-${Date.now() + 1}`,
        sender: 'assistant',
        text: safeReplyText,
        timestamp: replyTime,
        source: result?.source ?? 'fallback',
        model: safeModel,
        suggestedActivities: toSafeStringArray(result?.suggestedActivities),
        recommendedResources: toSafeStringArray(result?.recommendedResources),
        encourageCounselor: Boolean(result?.encourageCounselor),
        urgentSafetyFlag: Boolean(result?.urgentSafetyFlag),
      };

      onAppendMessages([assistantMsg]);
      if (result?.fallbackNotice) {
        setFallbackNotice(
          extractSafeErrorMessage(
            result.fallbackNotice,
            'Gemini AI is temporarily unavailable. Showing predefined guided wellbeing support.'
          )
        );
      }
    } catch (err: unknown) {
      const safeErrorNotice = extractSafeErrorMessage(
        err,
        'Could not complete the AI request right now. Showing predefined guided wellbeing support.'
      );
      const fallbackResult = generateFallbackSupportReply(trimmed, safeErrorNotice);
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      onAppendMessages([
        {
          id: `ast-${Date.now() + 1}`,
          sender: 'assistant',
          text: toSafeString(fallbackResult.reply, ''),
          timestamp: replyTime,
          source: fallbackResult.source,
          suggestedActivities: toSafeStringArray(fallbackResult.suggestedActivities),
          recommendedResources: toSafeStringArray(fallbackResult.recommendedResources),
          encourageCounselor: Boolean(fallbackResult.encourageCounselor),
          urgentSafetyFlag: Boolean(fallbackResult.urgentSafetyFlag),
        },
      ]);
      setFallbackNotice(safeErrorNotice);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageText(inputValue);
  };

  const handleOpenCounselorModal = () => {
    setHandoffTopic('Wellbeing Support Conversation');
    setHandoffChannel('Video Call');
    setHandoffNote('');
    setShareChatSummaryConsent(false);
    setShareCheckInHistoryConsent(true);
    setHandoffSubmitted(false);
    setCounselorModalOpen(true);
  };

  const handleSubmitCounselorHandoff = (e: React.FormEvent) => {
    e.preventDefault();
    const lastStudentMessages = messages
      .filter((m) => m.sender === 'student')
      .slice(-2)
      .map((m) => m.text)
      .join(' / ');

    let composedNote = handoffNote.trim();
    if (shareChatSummaryConsent && lastStudentMessages) {
      const snippet = lastStudentMessages.slice(0, 220);
      composedNote = composedNote
        ? `${composedNote} (Consented chat context: "${snippet}")`
        : `Student consented to share recent chat context: "${snippet}"`;
    }
    if (!composedNote) {
      composedNote =
        'Student voluntarily requested counselor support from the AI Support Assistant (chat transcript kept private).';
    }

    onCreateSupportRequest(
      handoffTopic,
      handoffChannel,
      composedNote,
      shareCheckInHistoryConsent
    );
    setHandoffSubmitted(true);
  };

  const hasUrgentMessage = messages.some((m) => m.urgentSafetyFlag);

  return (
    <div className="space-y-6">
      {/* Header & Student Portal Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Private Student Wellbeing Companion · Non-Clinical Support
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            AI Support Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Talk through academic stress, exam pressure, sleep, time management, or loneliness in a
            calm, private space with practical next steps and campus resources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="secondary" size="sm" onClick={onGoToDashboard}>
            Student Dashboard
          </Button>
          <Button variant="secondary" size="sm" onClick={onGoToEarlyWarning}>
            <ShieldAlert className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
            <span>Early Warning</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onGoToCheckIn}>
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Wellbeing Check-in</span>
          </Button>
        </div>
      </div>

      {/* Persistent Immediate Safety Banner if crisis signal occurred */}
      {hasUrgentMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 space-y-2">
          <p className="text-sm font-semibold text-red-900 flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
            <span>Immediate Human & Emergency Support Is Available Right Now</span>
          </p>
          <p className="text-xs text-red-800 leading-relaxed">
            Do not rely on automated chat in an emergency. Please connect directly with a person:
            call <strong className="font-mono">911</strong> if in immediate danger, call or text{' '}
            <strong className="font-mono">988</strong> (Suicide & Crisis Lifeline), contact the
            24/7 Campus Student Care Line at{' '}
            <strong className="font-mono">(555) 234-9900</strong>, or reach out to a trusted
            friend, family member, or residence advisor.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Conversation Workspace */}
        <Card padding="none" className="lg:col-span-8 flex flex-col">
          {/* Chat Toolbar */}
          <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MessageSquareHeart className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-950">
                  Private Wellbeing Conversation
                </h2>
                <p className="text-xs text-slate-500">
                  Private by default · Never automatically sent to counselors
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="teal" size="sm" onClick={handleOpenCounselorModal}>
                <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Contact a Counselor</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setClearConfirmOpen(true)}
                disabled={messages.length <= 1 || isSending}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Clear Chat</span>
              </Button>
            </div>
          </div>

          {/* Transparent Fallback Notice (when API is unavailable) */}
          {fallbackNotice && (
            <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200/80 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
              <span>{extractSafeErrorMessage(fallbackNotice, 'Showing predefined guided wellbeing support.')}</span>
            </div>
          )}

          {/* Chat Message Stream */}
          <div
            ref={chatScrollRef}
            className="p-6 space-y-5 min-h-[380px] max-h-[540px] overflow-y-auto bg-[#F8FAFC]/70"
            aria-live="polite"
          >
            {messages.map((msg, msgIndex) => {
              const sourceLabel = getSourceLabel(msg);
              const isStudent = msg.sender === 'student';
              const safeMsgId = toSafeString(msg.id, `chat-msg-${msgIndex}`);
              const safeText = toSafeString(
                msg.text,
                'Support message could not be displayed.'
              );
              const safeTimestamp = toSafeString(msg.timestamp, '');
              const safeActivities = toSafeStringArray(msg.suggestedActivities);
              const safeResources = toSafeStringArray(msg.recommendedResources);

              return (
                <div
                  key={safeMsgId}
                  className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[84%] rounded-xl px-4 py-3.5 text-sm leading-relaxed space-y-3 ${
                      isStudent
                        ? 'bg-[#0369A1] text-white'
                        : msg.urgentSafetyFlag
                        ? 'bg-red-50 border border-red-200 text-red-950'
                        : 'bg-white border border-slate-200/90 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{safeText}</p>

                    {!isStudent && safeActivities.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200/70 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-900">
                          Practical Steps You Can Try
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {safeActivities.map((activity, idx) => (
                            <li key={`${safeMsgId}-act-${idx}`}>{activity}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {!isStudent && safeResources.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200/70 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-900">
                          Relevant Campus Support
                        </p>
                        <ul className="space-y-1 text-xs text-[#0369A1]">
                          {safeResources.map((res, idx) => (
                            <li key={`${safeMsgId}-res-${idx}`}>{res}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {!isStudent && msg.encourageCounselor && (
                      <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          Want human support? You control what is shared.
                        </span>
                        <button
                          type="button"
                          onClick={handleOpenCounselorModal}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
                        >
                          <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Request Counselor Support</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1 px-1">
                    <span className="font-mono tabular-nums">{safeTimestamp}</span>
                    {sourceLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            msg.source === 'gemini'
                              ? 'text-[#0369A1] font-medium'
                              : msg.source === 'fallback'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                          }
                        >
                          {sourceLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex flex-col items-start">
                <div className="rounded-xl px-4 py-3 bg-white border border-slate-200/90 text-xs text-slate-600 flex items-center gap-2.5">
                  <Loader2 className="h-4 w-4 text-[#0369A1] animate-spin shrink-0" aria-hidden="true" />
                  <span>Preparing supportive guidance...</span>
                </div>
              </div>
            )}
          </div>

          {/* Message Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="p-4 border-t border-slate-200/80 bg-white space-y-2"
          >
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isSending}
                placeholder="Share how you are feeling or what is on your mind today..."
                aria-label="Message the AI Support Assistant"
                className="flex-1 h-11 px-4 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-50"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={isSending || !inputValue.trim()}
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
              <Lock className="h-3 w-3 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                Your chat stays private in your browser and is never shared with counselors unless
                you explicitly consent.
              </span>
            </p>
          </form>
        </Card>

        {/* Right Column: Conversation Starters, Privacy & Safety Guardrails, Campus Support */}
        <div className="lg:col-span-4 space-y-6">
          {/* Suggested Conversation Starters */}
          <Card>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-[#0369A1] shrink-0" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-950">
                Suggested Conversation Starters
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Select a topic to start a supportive conversation right away
            </p>
            <div className="space-y-2">
              {CONVERSATION_STARTERS.map((starter) => (
                <button
                  key={starter.topic}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessageText(starter.prompt)}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200/90 hover:border-[#0284C7] hover:bg-sky-50/40 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="block text-xs font-semibold text-slate-900">
                    {starter.topic}
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {starter.prompt}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {/* Safety & Non-Clinical Boundaries */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-teal-700">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-slate-950">
                Safety & Privacy Boundaries
              </h3>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
              <li>
                Wellbeing support companion—not a licensed therapist, medical provider, or
                diagnostic tool.
              </li>
              <li>Never diagnoses mental health conditions or recommends medication.</li>
              <li>
                Conversations remain private by default and are never auto-sent to counselors.
              </li>
            </ul>
            <div className="pt-2 border-t border-slate-200/80 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">Need Immediate Human Support?</p>
              <p>
                24/7 Campus Student Care Line:{' '}
                <strong className="font-mono text-slate-900">(555) 234-9900</strong>
              </p>
              <p>
                Crisis Lifeline: <strong className="font-mono text-slate-900">988</strong> ·
                Emergency: <strong className="font-mono text-slate-900">911</strong>
              </p>
            </div>
          </Card>

          {/* Quick Campus Support Directory */}
          <Card className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-950">
              University Support Services
            </h3>
            <div className="divide-y divide-slate-200/80 text-xs">
              {SUPPORT_RESOURCES.map((res) => (
                <div key={res.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="font-semibold text-slate-900">{res.title}</p>
                  <p className="text-slate-500 mt-0.5">{res.locationOrContact}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleOpenCounselorModal}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:text-[#075985] cursor-pointer pt-1"
            >
              <span>Request confidential counselor outreach</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Card>
        </div>
      </div>

      {/* Clear Conversation Confirmation Modal */}
      <Modal
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear Conversation History"
        subtitle="Remove previous messages from your local browser session"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Clearing this chat removes all messages from your AI Support Assistant view and starts
            a fresh greeting. Your saved Wellbeing Check-ins are not affected.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => setClearConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClearConversation();
                setFallbackNotice(null);
                setClearConfirmOpen(false);
              }}
            >
              Clear Conversation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Explicit Consent-Based Counselor Handoff Modal */}
      <Modal
        open={counselorModalOpen}
        onClose={() => setCounselorModalOpen(false)}
        title="Connect with a University Counselor"
        subtitle="Voluntary, consent-based handoff — your chat remains private unless you opt in below"
      >
        {handoffSubmitted ? (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200/80 space-y-2.5">
            <p className="text-sm font-semibold text-teal-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Your counselor support request has been sent</span>
            </p>
            <p className="text-xs text-teal-800 leading-relaxed">
              The Office of Student Care has received your request via your chosen consent settings
              and will follow up through your preferred contact channel.
            </p>
            <div className="pt-2">
              <Button variant="teal" size="sm" onClick={() => setCounselorModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitCounselorHandoff} className="space-y-4">
            <div>
              <label
                htmlFor="handoff-topic"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Support Topic
              </label>
              <select
                id="handoff-topic"
                value={handoffTopic}
                onChange={(e) => setHandoffTopic(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Wellbeing Support Conversation">Wellbeing Support Conversation</option>
                <option value="Academic & Exam Stress Support">Academic & Exam Stress Support</option>
                <option value="Sleep & Fatigue Support">Sleep & Fatigue Support</option>
                <option value="Campus Connection & Loneliness">Campus Connection & Loneliness</option>
                <option value="Motivation & Time Management">Motivation & Time Management</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Preferred Contact Channel
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Video Call', 'In-Person', 'Secure Message'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setHandoffChannel(channel)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      handoffChannel === channel
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="handoff-note"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Message for your counselor (optional)
              </label>
              <textarea
                id="handoff-note"
                rows={3}
                value={handoffNote}
                onChange={(e) => setHandoffNote(e.target.value)}
                placeholder="Share anything you want your counselor to know beforehand..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2.5">
              <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareChatSummaryConsent}
                  onChange={(e) => setShareChatSummaryConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-semibold text-slate-900 block">
                    Include a brief snippet from my recent assistant messages (optional)
                  </strong>
                  Unchecked by default—leave unchecked to keep your AI chat completely private.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareCheckInHistoryConsent}
                  onChange={(e) => setShareCheckInHistoryConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0369A1] cursor-pointer shrink-0"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-semibold text-slate-900 block">
                    Share my relevant wellbeing check-in history for context
                  </strong>
                  Allows your counselor to view your wellbeing trend and warning indicator.
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setCounselorModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Submit Support Request
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
