import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext.tsx';
import { BLUEPRINT_LIMITS, OperationType, db, handleFirestoreError } from '../firebase.ts';
import type { ChatMessage } from '../types.ts';

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    '안녕하세요. 배움터 학습 상담 챗봇입니다. 학습과 관련해 나누고 싶은 이야기나 질문을 입력해 주세요.',
  createdAt: '',
};

function createSafeMessageId(suffix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `msg_${Date.now()}_${suffix}_${random}`;
}

export function ChatbotPage() {
  const { user, authReady } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const uid = user?.id ?? null;
  const canUseFirestore = Boolean(authReady && uid && BLUEPRINT_LIMITS.ID_PATTERN.test(uid));

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      if (!canUseFirestore || !uid) {
        if (!uid) {
          setMessages([]);
        }
        return;
      }

      setLoadingHistory(true);
      const collectionPath = `users/${uid}/messages`;
      try {
        const q = query(
          collection(db, 'users', uid, 'messages'),
          where('userId', '==', uid),
          limit(100),
        );
        const snap = await getDocs(q);
        const loaded: Array<ChatMessage & { sortMs: number }> = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as Timestamp | undefined;
          const sortMs = ts?.toMillis ? ts.toMillis() : 0;
          return {
            id: d.id,
            role: data.role === 'user' ? 'user' : 'assistant',
            content: typeof data.content === 'string' ? data.content : '',
            createdAt: ts?.toDate ? ts.toDate().toISOString() : '',
            sortMs,
          };
        });
        loaded.sort((a, b) => a.sortMs - b.sortMs);
        if (!cancelled) {
          setMessages(loaded.map(({ sortMs: _ignored, ...rest }) => rest));
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.LIST, collectionPath);
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    }

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [canUseFirestore, uid]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const persistMessagePair = async (
    targetUid: string,
    userMsg: ChatMessage,
    assistantMsg: ChatMessage,
  ) => {
    const userMsgPath = `users/${targetUid}/messages/${userMsg.id}`;
    try {
      await setDoc(doc(db, 'users', targetUid, 'messages', userMsg.id), {
        userId: targetUid,
        role: 'user',
        content: userMsg.content.slice(0, BLUEPRINT_LIMITS.MESSAGE_MAX_LENGTH),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userMsgPath);
    }

    const assistantMsgPath = `users/${targetUid}/messages/${assistantMsg.id}`;
    try {
      await setDoc(doc(db, 'users', targetUid, 'messages', assistantMsg.id), {
        userId: targetUid,
        role: 'assistant',
        content: assistantMsg.content.slice(0, BLUEPRINT_LIMITS.MESSAGE_MAX_LENGTH),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, assistantMsgPath);
    }
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) {
      return;
    }

    setError(null);
    const safeUserMsgId = createSafeMessageId('u');
    const optimisticUserMsg: ChatMessage = {
      id: safeUserMsgId,
      role: 'user',
      content: trimmed.slice(0, BLUEPRINT_LIMITS.MESSAGE_MAX_LENGTH),
      createdAt: new Date().toISOString(),
    };

    const previousHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: previousHistory,
          userName: user?.name ?? '',
        }),
      });

      const data = (await response.json()) as {
        userMessage?: ChatMessage;
        assistantMessage?: ChatMessage;
        error?: string;
      };

      if (!response.ok || !data.assistantMessage) {
        throw new Error(data.error || '메시지 전송 중 오류가 발생했습니다.');
      }

      const finalUserMsg: ChatMessage = {
        ...optimisticUserMsg,
        id: safeUserMsgId,
      };
      const finalAssistantMsg: ChatMessage = {
        id: createSafeMessageId('a'),
        role: 'assistant',
        content: data.assistantMessage.content.slice(0, BLUEPRINT_LIMITS.MESSAGE_MAX_LENGTH),
        createdAt: data.assistantMessage.createdAt,
      };

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUserMsg.id),
        finalUserMsg,
        finalAssistantMsg,
      ]);

      if (canUseFirestore && uid) {
        await persistMessagePair(uid, finalUserMsg, finalAssistantMsg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '메시지 전송에 실패했습니다.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const handleClearChat = async () => {
    setError(null);
    if (canUseFirestore && uid) {
      const collectionPath = `users/${uid}/messages`;
      try {
        const q = query(
          collection(db, 'users', uid, 'messages'),
          where('userId', '==', uid),
          limit(100),
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, collectionPath);
      }
    }
    setMessages([]);
  };

  const displayedMessages = [INITIAL_GREETING, ...messages];

  return (
    <div className="max-w-[820px] w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg h-full">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface text-balance">
            학습 상담 챗봇
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            학습과 관련된 질문이나 상담하고 싶은 내용을 아래 입력창에 작성해 보내세요.
            {user ? ` (${user.name}님의 상담 기록이 Firestore에 저장됩니다)` : ''}
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClearChat}
            disabled={sending}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              refresh
            </span>
            <span>새 대화</span>
          </button>
        )}
      </div>

      {/* Chatbot Conversation Container */}
      <section
        aria-label="챗봇 대화 영역"
        className="flex-1 flex flex-col justify-between gap-gutter-lg p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant min-h-[540px]"
      >
        {/* Messages List */}
        <div
          ref={scrollContainerRef}
          className="flex flex-col gap-gutter-md overflow-y-auto pr-gutter-xs max-h-[540px]"
        >
          {loadingHistory && (
            <p className="font-body text-body-md text-light-on-surface-variant py-gutter-sm">
              이전 상담 내역을 불러오는 중입니다...
            </p>
          )}

          {displayedMessages.map((msg) =>
            msg.role === 'assistant' ? (
              <div key={msg.id} className="flex items-start gap-gutter-md max-w-[640px]">
                <div className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    smart_toy
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
                  <span className="font-label text-label-sm text-light-secondary">
                    학습 상담 챗봇
                  </span>
                  <p className="font-body text-body-md text-light-on-surface text-pretty whitespace-pre-wrap">
                    {msg.content}
                  </p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start justify-end gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded-md bg-light-primary text-light-on-primary max-w-[540px]">
                  <p className="font-body text-body-md text-light-on-primary text-pretty whitespace-pre-wrap">
                    {msg.content}
                  </p>
                </div>
              </div>
            ),
          )}

          {sending && (
            <div className="flex items-start gap-gutter-md max-w-[640px]">
              <div className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  smart_toy
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-secondary">
                  학습 상담 챗봇
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  질문을 살펴보며 답변을 정리하고 있습니다...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Message Input Area & Submission Control */}
        <form
          onSubmit={handleSubmit}
          className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm"
        >
          {error && (
            <div
              role="alert"
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-sm bg-light-error-container text-light-on-error-container font-body text-body-md"
            >
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          <label htmlFor="chat-input" className="font-label text-label-lg text-light-on-surface">
            상담 메시지 입력
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-gutter-sm">
            <textarea
              id="chat-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              maxLength={2000}
              placeholder="학습 상담 메시지를 입력해 주세요"
              className="flex-1 px-gutter-md py-gutter-sm rounded-input bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary resize-none transition-colors duration-state-change disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length === 0}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                send
              </span>
              <span>{sending ? '전송 중' : '메시지 보내기'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
