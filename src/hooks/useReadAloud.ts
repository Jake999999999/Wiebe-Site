import { useCallback, useEffect, useRef, useState } from 'react';

export interface ReadAloudSegment {
  id: string;
  label?: string;
  text: string;
}

export type ReadAloudRate = 0.85 | 1 | 1.25 | 1.5;

export const READ_ALOUD_RATES: ReadAloudRate[] = [0.85, 1, 1.25, 1.5];

interface InternalChunk {
  playableIndex: number;
  label?: string;
  text: string;
}

const MAX_CHUNK_CHARS = 220;

// Shared singleton controller so starting Read Aloud in one component (e.g. an Essay)
// cleanly resets any other active player (e.g. the GHT Chapter Reader) back to idle.
let activePlayerStop: (() => void) | null = null;

function splitIntoSpeechChunks(segments: ReadAloudSegment[]): {
  chunks: InternalChunk[];
  playableCount: number;
} {
  const chunks: InternalChunk[] = [];
  let playableIndex = 0;

  for (const seg of segments) {
    const cleaned = seg.text
      .replace(/https?:\/\/\S+/gi, 'link')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;

    const myPlayableIdx = playableIndex;
    playableIndex += 1;

    if (cleaned.length <= MAX_CHUNK_CHARS) {
      chunks.push({ playableIndex: myPlayableIdx, label: seg.label, text: cleaned });
      continue;
    }

    // Split along sentence boundaries first so speech cadence stays natural
    const sentences = cleaned.match(/[^.!?;\n]+[.!?;]?/g) ?? [cleaned];
    let buffer = '';

    const flushBuffer = () => {
      const trimmed = buffer.trim();
      if (trimmed) {
        chunks.push({ playableIndex: myPlayableIdx, label: seg.label, text: trimmed });
      }
      buffer = '';
    };

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if (sentence.length > MAX_CHUNK_CHARS) {
        flushBuffer();
        const words = sentence.split(/\s+/);
        let part = '';
        for (const w of words) {
          if (part && part.length + 1 + w.length > MAX_CHUNK_CHARS) {
            chunks.push({ playableIndex: myPlayableIdx, label: seg.label, text: part });
            part = w;
          } else {
            part = part ? `${part} ${w}` : w;
          }
        }
        if (part) {
          chunks.push({ playableIndex: myPlayableIdx, label: seg.label, text: part });
        }
        continue;
      }

      if (buffer && buffer.length + 1 + sentence.length > MAX_CHUNK_CHARS) {
        flushBuffer();
        buffer = sentence;
      } else {
        buffer = buffer ? `${buffer} ${sentence}` : sentence;
      }
    }

    flushBuffer();
  }

  return { chunks, playableCount: playableIndex };
}

export function useReadAloud() {
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [rate, setRateState] = useState<ReadAloudRate>(1);
  const [currentChunkIdx, setCurrentChunkIdx] = useState(0);
  const [currentSegmentIdx, setCurrentSegmentIdx] = useState(0);
  const [currentLabel, setCurrentLabel] = useState<string>('');
  const [totalChunks, setTotalChunks] = useState(0);
  const [totalSegments, setTotalSegments] = useState(0);

  const chunksRef = useRef<InternalChunk[]>([]);
  const chunkIdxRef = useRef(0);
  const playableCountRef = useRef(0);
  const rateRef = useRef<ReadAloudRate>(1);
  const statusRef = useRef<'idle' | 'playing' | 'paused'>('idle');
  const sessionIdRef = useRef(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const selfStopRef = useRef<() => void>(() => {});

  const cancelSpeech = useCallback(() => {
    sessionIdRef.current += 1;
    utteranceRef.current = null;
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser synthesis errors
      }
    }
  }, [supported]);

  const resetLocalStateToIdle = useCallback(() => {
    sessionIdRef.current += 1;
    utteranceRef.current = null;
    statusRef.current = 'idle';
    setStatus('idle');
    chunkIdxRef.current = 0;
    setCurrentChunkIdx(0);
    setCurrentSegmentIdx(0);
    setCurrentLabel('');
  }, []);

  const stop = useCallback(() => {
    if (activePlayerStop === selfStopRef.current) {
      activePlayerStop = null;
    }
    cancelSpeech();
    resetLocalStateToIdle();
  }, [cancelSpeech, resetLocalStateToIdle]);

  selfStopRef.current = () => {
    resetLocalStateToIdle();
  };

  const speakChunkAt = useCallback(
    (index: number, speechRate: ReadAloudRate) => {
      if (!supported) return;
      const chunks = chunksRef.current;
      if (index < 0 || index >= chunks.length) {
        stop();
        return;
      }

      // Cleanly take over global audio from any other Read Aloud player on the page
      if (activePlayerStop && activePlayerStop !== selfStopRef.current) {
        activePlayerStop();
      }
      activePlayerStop = selfStopRef.current;

      cancelSpeech();
      const mySession = sessionIdRef.current;
      const chunk = chunks[index];

      chunkIdxRef.current = index;
      setCurrentChunkIdx(index);
      setCurrentSegmentIdx(chunk.playableIndex);
      setCurrentLabel(chunk.label ?? '');
      statusRef.current = 'playing';
      setStatus('playing');

      const utterance = new window.SpeechSynthesisUtterance(chunk.text);
      utterance.lang = 'en-US';
      utterance.rate = speechRate;
      utterance.pitch = 1;

      utterance.onend = () => {
        if (sessionIdRef.current !== mySession) return;
        if (statusRef.current !== 'playing') return;
        const nextIdx = index + 1;
        if (nextIdx < chunksRef.current.length) {
          speakChunkAt(nextIdx, rateRef.current);
        } else {
          stop();
        }
      };

      utterance.onerror = (event) => {
        if (sessionIdRef.current !== mySession) return;
        if (event.error === 'canceled' || event.error === 'interrupted') return;
        stop();
      };

      utteranceRef.current = utterance;
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        stop();
      }
    },
    [supported, cancelSpeech, stop],
  );

  const start = useCallback(
    (segments: ReadAloudSegment[], startSegmentIndex = 0) => {
      if (!supported) return;
      const { chunks: builtChunks, playableCount } = splitIntoSpeechChunks(segments);
      if (builtChunks.length === 0) return;

      chunksRef.current = builtChunks;
      playableCountRef.current = playableCount;
      setTotalChunks(builtChunks.length);
      setTotalSegments(playableCount);

      const targetChunkIdx = Math.max(
        0,
        builtChunks.findIndex((c) => c.playableIndex >= startSegmentIndex),
      );
      speakChunkAt(targetChunkIdx, rateRef.current);
    },
    [supported, speakChunkAt],
  );

  const pause = useCallback(() => {
    if (!supported || statusRef.current !== 'playing') return;
    // Cancel active utterance cleanly and remember current chunk index so Resume works reliably
    // across Chrome/Safari/Firefox (where native speechSynthesis.pause/resume frequently hangs).
    cancelSpeech();
    statusRef.current = 'paused';
    setStatus('paused');
  }, [supported, cancelSpeech]);

  const resume = useCallback(() => {
    if (!supported || statusRef.current !== 'paused') return;
    if (chunksRef.current.length === 0) {
      stop();
      return;
    }
    speakChunkAt(chunkIdxRef.current, rateRef.current);
  }, [supported, speakChunkAt, stop]);

  const togglePlayPause = useCallback(
    (segments: ReadAloudSegment[]) => {
      if (!supported) return;
      if (statusRef.current === 'playing') {
        pause();
      } else if (statusRef.current === 'paused') {
        resume();
      } else {
        start(segments, 0);
      }
    },
    [supported, pause, resume, start],
  );

  const skipSegment = useCallback(
    (delta: -1 | 1) => {
      if (!supported || chunksRef.current.length === 0) return;
      const curSeg = chunksRef.current[chunkIdxRef.current]?.playableIndex ?? 0;
      const maxSeg = Math.max(0, playableCountRef.current - 1);
      const targetSeg = Math.max(0, Math.min(maxSeg, curSeg + delta));
      const targetChunk = chunksRef.current.findIndex((c) => c.playableIndex === targetSeg);
      if (targetChunk === -1) return;

      if (statusRef.current === 'playing') {
        speakChunkAt(targetChunk, rateRef.current);
      } else {
        chunkIdxRef.current = targetChunk;
        setCurrentChunkIdx(targetChunk);
        setCurrentSegmentIdx(targetSeg);
        setCurrentLabel(chunksRef.current[targetChunk]?.label ?? '');
      }
    },
    [supported, speakChunkAt],
  );

  const setRate = useCallback(
    (nextRate: ReadAloudRate) => {
      rateRef.current = nextRate;
      setRateState(nextRate);
      if (statusRef.current === 'playing') {
        speakChunkAt(chunkIdxRef.current, nextRate);
      }
    },
    [speakChunkAt],
  );

  // Stop speech cleanly on unmount and on browser refresh/tab close (prevents Chrome continuing speech after reload)
  useEffect(() => {
    if (!supported) return;
    const onPageHide = () => {
      if (statusRef.current !== 'idle') {
        cancelSpeech();
      }
    };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onPageHide);
      if (activePlayerStop === selfStopRef.current) {
        activePlayerStop = null;
        cancelSpeech();
      }
    };
  }, [supported, cancelSpeech]);

  const progressPercent =
    totalChunks > 0 ? Math.min(100, Math.round(((currentChunkIdx + 1) / totalChunks) * 100)) : 0;

  return {
    supported,
    status,
    rate,
    currentSegmentIdx,
    currentLabel,
    totalSegments,
    progressPercent,
    start,
    pause,
    resume,
    stop,
    togglePlayPause,
    skipSegment,
    setRate,
  };
}
