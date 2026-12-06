import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { withTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getCookieValue, handleAPIError } from '../../../helpers/utils';
import { APIBaseURL, settings } from '../../../config';
import { useAIAssistant } from '../../../context/AIAssistantContext';
import AppContext from '../../../context/Context';
import withRedirect from '../../../hoc/withRedirect';
import aiRobot from '../../../assets/img/ai-assistant/myems-ai-robot.svg';
import routes from '../../../routes';

const MAX_CLIENT_ROUNDS = 5;
const FAB_SIZE = 112;
const FAB_MARGIN = 24;
const VIEWPORT_MARGIN = 8;
const DRAG_THRESHOLD = 4;
const DIALOG_DEFAULT_WIDTH = 380;
const DIALOG_DEFAULT_HEIGHT = 560;
const DIALOG_MIN_WIDTH = 300;
const DIALOG_MIN_HEIGHT = 320;
const FAB_POS_KEY = 'myems_ai_assistant_fab_pos';
const DIALOG_SIZE_KEY = 'myems_ai_assistant_dialog_size';
const SESSION_KEY_PREFIX = 'myems_ai_session_';
const HISTORY_DEFAULT_WIDTH = 180;
const HISTORY_MIN_WIDTH = 180;
const HISTORY_MAX_WIDTH = 260;
const HISTORY_WIDTH_KEY = 'myems_ai_history_width';

const countUserMessages = apiMessages =>
  apiMessages.reduce((count, message) => (message.role === 'user' ? count + 1 : count), 0);

const QUICK_ACTIONS = [
  {
    labelKey: 'AI assistant analyze report',
    promptKey: 'AI analysis initial prompt',
    icon: 'chart-pie',
    analysis: true
  },
  {
    labelKey: 'AI assistant find anomalies',
    promptKey: 'AI analysis anomaly prompt',
    icon: 'exclamation-triangle',
    analysis: true
  },
  {
    labelKey: 'AI assistant energy saving',
    promptKey: 'AI analysis saving prompt',
    icon: 'thumbs-up',
    analysis: true
  },
  {
    labelKey: 'AI assistant report howto',
    promptKey: 'AI assistant report howto prompt',
    icon: 'file-alt',
    analysis: false
  },
  {
    labelKey: 'AI assistant ask usage',
    promptKey: 'AI assistant usage prompt',
    icon: 'question-circle',
    analysis: false
  }
];

const readStoredJSON = key => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const writeStoredJSON = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    return;
  }
};

const genSessionId = () => {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const bytes = window.crypto.getRandomValues(new Uint8Array(16));
      return Array.from(bytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (e) {
    // fall through to the timestamp based id
  }
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

const getPageDisplayName = (pathname, t) => {
  if (!pathname) {
    return '';
  }
  const clean = pathname.replace(/\/+$/, '') || '/';
  const target = clean === '/' ? '/dashboard' : clean;
  for (const route of routes) {
    if (route && route.children) {
      for (const child of route.children) {
        if (child && child.to === target) {
          return `${t(route.name)}-${t(child.name)}`;
        }
      }
    }
    if (route && route.to === target) {
      return t(route.name);
    }
  }
  return clean;
};

const aiRequestHeaders = () => ({
  'Content-Type': 'application/json',
  'User-UUID': getCookieValue('user_uuid'),
  Token: getCookieValue('token')
});

const fetchHistoryList = async () => {
  try {
    const response = await fetch(`${APIBaseURL}/ai/chat/sessions`, {
      headers: aiRequestHeaders()
    });
    if (!response.ok) {
      return [];
    }
    const json = await response.json();
    return json && Array.isArray(json.sessions) ? json.sessions : [];
  } catch (e) {
    return [];
  }
};

const fetchHistorySession = async sessionId => {
  try {
    const response = await fetch(
      `${APIBaseURL}/ai/chat/sessions/${encodeURIComponent(sessionId)}`,
      { headers: aiRequestHeaders() }
    );
    if (!response.ok) {
      return null;
    }
    return await response.json();
  } catch (e) {
    return null;
  }
};

const saveHistorySession = async (sessionId, payload) => {
  try {
    const response = await fetch(
      `${APIBaseURL}/ai/chat/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'PUT',
        headers: aiRequestHeaders(),
        body: JSON.stringify(payload)
      }
    );
    return response.ok;
  } catch (e) {
    return false;
  }
};

const readSessionPointer = pathname => {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY_PREFIX + pathname);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed.sessionId === 'string' ? parsed.sessionId : '';
  } catch (e) {
    return '';
  }
};

const writeSessionPointer = (pathname, sessionId) => {
  try {
    window.sessionStorage.setItem(SESSION_KEY_PREFIX + pathname, JSON.stringify({ sessionId }));
  } catch (e) {
    // ignore storage errors
  }
};

const clearSessionPointer = pathname => {
  try {
    window.sessionStorage.removeItem(SESSION_KEY_PREFIX + pathname);
  } catch (e) {
    // ignore storage errors
  }
};

const readErrorJson = async response => {
  try {
    return await response.json();
  } catch (e) {
    return null;
  }
};

const DeepSeekAnalysisModal = ({ setRedirect, setRedirectUrl, t, i18n }) => {
  const assistant = useAIAssistant();
  const isOpen = assistant ? assistant.isOpen : false;
  const setIsOpen = assistant ? assistant.setIsOpen : null;
  const getReportContext = assistant ? assistant.getReportContext : null;
  const hasReportContext = assistant ? assistant.hasReportContext : false;
  const hasReportData = assistant ? assistant.hasReportData : false;
  const reportDataVersion = assistant ? assistant.reportDataVersion : 0;

  const location = useLocation();
  const { isDark } = useContext(AppContext);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copyShowsCheck, setCopyShowsCheck] = useState(false);
  const [sessionTick, setSessionTick] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyWidth, setHistoryWidth] = useState(() => {
    const stored = readStoredJSON(HISTORY_WIDTH_KEY);
    if (
      typeof stored === 'number' &&
      stored >= HISTORY_MIN_WIDTH &&
      stored <= HISTORY_MAX_WIDTH
    ) {
      return stored;
    }
    return HISTORY_DEFAULT_WIDTH;
  });
  const [fabPos, setFabPos] = useState(() => readStoredJSON(FAB_POS_KEY));
  const [dialogPos, setDialogPos] = useState(null);
  const [dialogSize, setDialogSize] = useState(() => {
    const stored = readStoredJSON(DIALOG_SIZE_KEY);
    if (stored && typeof stored.width === 'number' && typeof stored.height === 'number') {
      return stored;
    }
    return { width: DIALOG_DEFAULT_WIDTH, height: DIALOG_DEFAULT_HEIGHT };
  });

  const [userMarkers, setUserMarkers] = useState([]);
  const [activeMarker, setActiveMarker] = useState(-1);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);

  const messagesRef = useRef([]);
  const apiMessagesRef = useRef([]);
  const copyTimerRef = useRef(null);
  const bodyRef = useRef(null);
  const contentRef = useRef(null);
  const sessionRef = useRef(0);
  const dialogSizeRef = useRef(dialogSize);
  const dialogPosRef = useRef(null);
  const sessionIdRef = useRef('');
  const contextSentRef = useRef(false);
  const abortRef = useRef(null);
  const pathnameRef = useRef(location.pathname);
  const reportDataVersionRef = useRef(reportDataVersion);
  const pageEntryVersionRef = useRef(reportDataVersion);

  useEffect(() => {
    dialogSizeRef.current = dialogSize;
  }, [dialogSize]);

  useEffect(() => {
    dialogPosRef.current = dialogPos;
  }, [dialogPos]);

  const language = (i18n && i18n.language) || 'zh_CN';

  const updateMessages = useCallback(updater => {
    const next = typeof updater === 'function' ? updater(messagesRef.current) : updater;
    messagesRef.current = next;
    setMessages(next);
    return next;
  }, []);

  const syncMinimap = useCallback(() => {
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!body || !content || body.scrollHeight <= body.clientHeight + 1) {
      setUserMarkers([]);
      setActiveMarker(-1);
      return;
    }
    const nodes = content.querySelectorAll('[data-user-msg]');
    const bodyTop = body.getBoundingClientRect().top;
    setScrollbarWidth(body.offsetWidth - body.clientWidth);
    const markers = [];
    let activeIdx = -1;
    let bestDist = Infinity;
    nodes.forEach(node => {
      const offsetTop = node.getBoundingClientRect().top - bodyTop + body.scrollTop;
      const idx = Number(node.getAttribute('data-msg-index'));
      markers.push({ idx });
      const dist = Math.abs(offsetTop - body.scrollTop);
      if (dist < bestDist) {
        bestDist = dist;
        activeIdx = idx;
      }
    });
    setUserMarkers(markers);
    setActiveMarker(activeIdx);
  }, []);

  const handleBodyScroll = useCallback(() => {
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!body || !content) {
      return;
    }
    const nodes = content.querySelectorAll('[data-user-msg]');
    if (nodes.length === 0) {
      setActiveMarker(prev => (prev === -1 ? prev : -1));
      return;
    }
    const bodyTop = body.getBoundingClientRect().top;
    let activeIdx = -1;
    let bestDist = Infinity;
    nodes.forEach(node => {
      const offsetTop = node.getBoundingClientRect().top - bodyTop + body.scrollTop;
      const dist = Math.abs(offsetTop - body.scrollTop);
      if (dist < bestDist) {
        bestDist = dist;
        activeIdx = Number(node.getAttribute('data-msg-index'));
      }
    });
    setActiveMarker(prev => (prev === activeIdx ? prev : activeIdx));
  }, []);

  const jumpToUserMessage = useCallback(idx => {
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!body || !content) {
      return;
    }
    const node = content.querySelector(`[data-msg-index="${idx}"]`);
    if (!node) {
      return;
    }
    const delta = node.getBoundingClientRect().top - body.getBoundingClientRect().top;
    const target = Math.max(0, body.scrollTop + delta - 8);
    if (typeof body.scrollTo === 'function') {
      body.scrollTo({ top: target, behavior: 'smooth' });
    } else {
      body.scrollTop = target;
    }
  }, []);

  const refreshHistory = useCallback(() => {
    return fetchHistoryList().then(list => {
      setHistory(list);
      return list;
    });
  }, []);

  const persistSession = useCallback(() => {
    const sessionId = sessionIdRef.current;
    if (!sessionId) {
      return;
    }
    const messages = messagesRef.current.filter(m => !m.streaming);
    const hasUserMessage = messages.some(m => m.role === 'user');
    const hasAssistantReply = messages.some(
      m => m.role === 'assistant' && !m.local && !m.streaming
    );
    if (!hasUserMessage || !hasAssistantReply) {
      return;
    }
    writeSessionPointer(pathnameRef.current, sessionId);
    saveHistorySession(sessionId, {
      messages,
      apiMessages: apiMessagesRef.current,
      pathname: pathnameRef.current,
      pageTitle: getPageDisplayName(pathnameRef.current, t)
    }).then(() => refreshHistory());
  }, [t, refreshHistory]);

  const restoreSession = useCallback(pathname => {
    const sessionId = readSessionPointer(pathname);
    if (!sessionId) {
      return Promise.resolve(false);
    }
    const sessionAtStart = sessionRef.current;
    return fetchHistorySession(sessionId)
      .then(session => {
        if (sessionRef.current !== sessionAtStart) {
          return null;
        }
        if (!session) {
          return false;
        }
        const messages = (session.messages || []).filter(m => m && !m.streaming);
        if (messages.length === 0) {
          return false;
        }
        messagesRef.current = messages;
        apiMessagesRef.current = Array.isArray(session.apiMessages) ? session.apiMessages : [];
        sessionIdRef.current = session.sessionId || sessionId;
        contextSentRef.current = !!session.hasReportContext;
        setMessages(messages);
        setSessionTick(tick => tick + 1);
        return true;
      })
      .catch(() => false);
  }, []);

  const computeDialogPos = useCallback(
    (width, height) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fabLeft = fabPos ? fabPos.left : vw - FAB_MARGIN - FAB_SIZE;
      const fabTop = fabPos ? fabPos.top : vh - FAB_MARGIN - FAB_SIZE;
      const anchorRight = fabLeft + FAB_SIZE / 2 >= vw / 2;
      const anchorBottom = fabTop + FAB_SIZE / 2 >= vh / 2;
      let left = anchorRight ? fabLeft + FAB_SIZE - width : fabLeft;
      let top = anchorBottom ? fabTop + FAB_SIZE - height : fabTop;
      const maxLeft = Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN);
      const maxTop = Math.max(VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN);
      left = Math.min(Math.max(VIEWPORT_MARGIN, left), maxLeft);
      top = Math.min(Math.max(VIEWPORT_MARGIN, top), maxTop);
      return { left, top };
    },
    [fabPos]
  );

  const streamChat = useCallback(
    async (nextMessages, onDelta) => {
      const buildBody = () => {
        const body = {
          language,
          messages: nextMessages,
          stream: !!settings.enableAIStream,
          session_id: sessionIdRef.current
        };
        let sendContext = false;
        const hasReportResponse =
          hasReportData || reportDataVersionRef.current !== pageEntryVersionRef.current;
        if (!contextSentRef.current && hasReportResponse && typeof getReportContext === 'function') {
          const reportContext = getReportContext();
          if (reportContext != null) {
            body.report_context = reportContext;
            sendContext = true;
          }
        }
        return { body, sendContext };
      };

      const readStream = async response => {
        let content = '';
        const handleLine = line => {
          const trimmed = (line || '').trim();
          if (!trimmed) {
            return null;
          }
          let parsed;
          try {
            parsed = JSON.parse(trimmed);
          } catch (e) {
            return null;
          }
          if (parsed.delta) {
            content += parsed.delta;
            if (onDelta) {
              onDelta(content);
            }
            return null;
          }
          if (parsed.error) {
            return { error: parsed.error };
          }
          if (parsed.done) {
            return { done: true };
          }
          return null;
        };

        if (response.body && typeof response.body.getReader === 'function') {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          for (;;) {
            let chunk;
            try {
              chunk = await reader.read();
            } catch (e) {
              if (e && e.name === 'AbortError') {
                return { aborted: true, content };
              }
              throw e;
            }
            if (chunk.done) {
              break;
            }
            buffer += decoder.decode(chunk.value, { stream: true });
            let index = buffer.indexOf('\n');
            while (index >= 0) {
              const res = handleLine(buffer.slice(0, index));
              buffer = buffer.slice(index + 1);
              if (res && res.error) {
                return { failed: true, error: res.error, content };
              }
              if (res && res.done) {
                return { content };
              }
              index = buffer.indexOf('\n');
            }
          }
          const tail = handleLine(buffer);
          if (tail && tail.error) {
            return { failed: true, error: tail.error, content };
          }
          return { content };
        }

        const text = await response.text();
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i += 1) {
          const res = handleLine(lines[i]);
          if (res && res.error) {
            return { failed: true, error: res.error, content };
          }
          if (res && res.done) {
            break;
          }
        }
        return { content };
      };

      const attempt = async () => {
        const { body, sendContext } = buildBody();
        const controller = new AbortController();
        abortRef.current = controller;
        let response;
        try {
          response = await fetch(APIBaseURL + '/ai/deepseek/chat', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-UUID': getCookieValue('user_uuid'),
              Token: getCookieValue('token')
            },
            signal: controller.signal,
            body: JSON.stringify(body)
          });
        } catch (e) {
          if (e && e.name === 'AbortError') {
            return { aborted: true, content: '' };
          }
          console.error(e);
          toast.error(t('API.DEEPSEEK_REQUEST_FAILED'));
          return { failed: true, content: '' };
        }
        if (!response.ok) {
          const json = await readErrorJson(response);
          handleAPIError(json, setRedirect, setRedirectUrl, t, toast);
          return { failed: true, content: '' };
        }
        if (sendContext) {
          contextSentRef.current = true;
        }
        if (!settings.enableAIStream) {
          try {
            const json = await response.json();
            const content =
              json && json.message && typeof json.message.content === 'string'
                ? json.message.content
                : '';
            return { content };
          } catch (e) {
            console.error(e);
            toast.error(t('API.DEEPSEEK_REQUEST_FAILED'));
            return { failed: true, content: '' };
          }
        }
        try {
          return await readStream(response);
        } catch (e) {
          if (e && e.name === 'AbortError') {
            return { aborted: true, content: '' };
          }
          console.error(e);
          toast.error(t('API.DEEPSEEK_REQUEST_FAILED'));
          return { failed: true, content: '' };
        }
      };

      const result = await attempt();
      if (result.failed && result.error) {
        toast.error(t(result.error));
      }
      return result;
    },
    [getReportContext, hasReportData, language, setRedirect, setRedirectUrl, t]
  );

  const hasSessionReportContext = useCallback(
    () => hasReportData || reportDataVersionRef.current !== pageEntryVersionRef.current,
    [hasReportData]
  );

  const send = useCallback(
    async (text, options) => {
      const opts = options || {};
      const trimmed = (text || '').trim();
      if (!trimmed || loading) {
        return;
      }
      if (countUserMessages(apiMessagesRef.current) >= MAX_CLIENT_ROUNDS) {
        return;
      }
      const prior = messagesRef.current;
      if (opts.requireReportData && !hasSessionReportContext()) {
        updateMessages([
          ...prior,
          { role: 'assistant', content: t('AI assistant need data'), local: true }
        ]);
        return;
      }
      const nextApi = [...apiMessagesRef.current, { role: 'user', content: trimmed }];
      const sessionAtStart = sessionRef.current;
      const baseMessages = [...prior, { role: 'user', content: trimmed }];
      setInput('');
      setLoading(true);
      updateMessages([...baseMessages, { role: 'assistant', content: '', streaming: true }]);

      const applyDelta = content => {
        if (sessionRef.current !== sessionAtStart) {
          return;
        }
        const current = messagesRef.current;
        if (!current.length) {
          return;
        }
        const next = current.slice();
        const lastIndex = next.length - 1;
        if (next[lastIndex].role === 'user') {
          next.push({ role: 'assistant', content, streaming: true });
        } else {
          next[lastIndex] = { ...next[lastIndex], content, streaming: true };
        }
        updateMessages(next);
      };

      const result = await streamChat(nextApi, applyDelta);
      setLoading(false);
      abortRef.current = null;
      if (sessionRef.current !== sessionAtStart) {
        return;
      }
      const content = result && typeof result.content === 'string' ? result.content : '';
      if (content) {
        apiMessagesRef.current = [...nextApi, { role: 'assistant', content }];
        const current = messagesRef.current;
        const next = current.length ? current.slice() : baseMessages.slice();
        if (next.length && next[next.length - 1].role !== 'user') {
          next[next.length - 1] = { role: 'assistant', content };
        } else {
          next.push({ role: 'assistant', content });
        }
        updateMessages(next);
        persistSession();
        return;
      }
      updateMessages(prior);
    },
    [hasSessionReportContext, loading, persistSession, streamChat, t, updateMessages]
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (messagesRef.current.length > 0) {
      return;
    }
    let cancelled = false;
    restoreSession(pathnameRef.current).then(restored => {
      if (cancelled || restored !== false) {
        return;
      }
      updateMessages([{ role: 'assistant', content: t('AI assistant welcome'), local: true }]);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, restoreSession, t, updateMessages]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const raf = window.requestAnimationFrame(syncMinimap);
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, messages, dialogSize, historyOpen, syncMinimap]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onResize = () => syncMinimap();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isOpen, syncMinimap]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const startNewSession = useCallback(() => {
    sessionRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    sessionIdRef.current = genSessionId();
    contextSentRef.current = false;
    apiMessagesRef.current = [];
    setLoading(false);
    setInput('');
    setCopyShowsCheck(false);
    setSessionTick(tick => tick + 1);
    clearSessionPointer(pathnameRef.current);
    updateMessages([{ role: 'assistant', content: t('AI assistant welcome'), local: true }]);
  }, [t, updateMessages]);

  const handleStop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  const handleHistoryResizePointerDown = useCallback(
    e => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startWidth = historyWidth;
      let lastWidth = startWidth;
      const onMove = ev => {
        let width = startWidth + (ev.clientX - startX);
        if (width < HISTORY_MIN_WIDTH) {
          setHistoryOpen(false);
          return;
        }
        if (width > HISTORY_MAX_WIDTH) {
          width = HISTORY_MAX_WIDTH;
        }
        lastWidth = width;
        setHistoryWidth(width);
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        writeStoredJSON(HISTORY_WIDTH_KEY, lastWidth);
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    },
    [historyWidth]
  );

  const handleHistorySelect = useCallback(entry => {
    if (!entry || !entry.sessionId) {
      return;
    }
    sessionRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setLoading(false);
    setInput('');
    setCopyShowsCheck(false);
    fetchHistorySession(entry.sessionId).then(session => {
      if (!session) {
        return;
      }
      const messages = (session.messages || []).filter(m => m && !m.streaming);
      messagesRef.current = messages;
      apiMessagesRef.current = Array.isArray(session.apiMessages) ? session.apiMessages : [];
      sessionIdRef.current = session.sessionId || entry.sessionId;
      contextSentRef.current = !!session.hasReportContext;
      if (session.pathname) {
        pathnameRef.current = session.pathname;
      }
      writeSessionPointer(pathnameRef.current, sessionIdRef.current);
      setMessages(messages);
      setSessionTick(tick => tick + 1);
    });
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  useEffect(() => {
    sessionRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setLoading(false);
    const path = location.pathname;
    pathnameRef.current = path;
    pageEntryVersionRef.current = reportDataVersionRef.current;
    let cancelled = false;
    restoreSession(path).then(restored => {
      if (!cancelled && restored === false) {
        startNewSession();
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line
  }, [location.pathname]);

  useEffect(() => {
    if (reportDataVersion !== reportDataVersionRef.current) {
      reportDataVersionRef.current = reportDataVersion;
      startNewSession();
    }
  }, [reportDataVersion, startNewSession]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const pos = computeDialogPos(dialogSizeRef.current.width, dialogSizeRef.current.height);
    dialogPosRef.current = pos;
    setDialogPos(pos);
  }, [isOpen, computeDialogPos]);

  const handleRefresh = useCallback(() => {
    setRefreshCount(count => count + 1);
    startNewSession();
  }, [startNewSession]);

  const handleCopyConversation = useCallback(async () => {
    const text = messagesRef.current.map(m => m.content).join('\n\n');
    if (!text.trim()) {
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      setCopyShowsCheck(true);
      copyTimerRef.current = setTimeout(() => {
        setCopyShowsCheck(false);
        copyTimerRef.current = null;
      }, 1500);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleFabPointerDown = useCallback(
    e => {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }
      const startX = e.clientX;
      const startY = e.clientY;
      const rect = e.currentTarget.getBoundingClientRect();
      const originLeft = rect.left;
      const originTop = rect.top;
      let moved = false;
      let last = { left: originLeft, top: originTop };

      const onMove = ev => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) {
          return;
        }
        moved = true;
        const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - FAB_SIZE - VIEWPORT_MARGIN);
        const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - FAB_SIZE - VIEWPORT_MARGIN);
        const left = Math.min(Math.max(VIEWPORT_MARGIN, originLeft + dx), maxLeft);
        const top = Math.min(Math.max(VIEWPORT_MARGIN, originTop + dy), maxTop);
        last = { left, top };
        setFabPos(last);
      };

      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        if (moved) {
          writeStoredJSON(FAB_POS_KEY, last);
        } else {
          setIsOpen(true);
        }
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    },
    [setIsOpen]
  );

  const handleResizePointerDown = useCallback(
    direction => e => {
      e.preventDefault();
      e.stopPropagation();
      const startWidth = dialogSizeRef.current.width;
      const startHeight = dialogSizeRef.current.height;
      const startPos = dialogPosRef.current || { left: 0, top: 0 };
      const rightEdge = startPos.left + startWidth;
      const bottomEdge = startPos.top + startHeight;
      let lastSize = { width: startWidth, height: startHeight };
      let lastPos = { left: startPos.left, top: startPos.top };

      const onMove = ev => {
        let width = startWidth;
        let height = startHeight;
        let left = startPos.left;
        let top = startPos.top;
        const maxRight = window.innerWidth - VIEWPORT_MARGIN;
        const maxBottom = window.innerHeight - VIEWPORT_MARGIN;
        if (direction.indexOf('left') !== -1) {
          left = Math.min(Math.max(VIEWPORT_MARGIN, ev.clientX), rightEdge - DIALOG_MIN_WIDTH);
          width = rightEdge - left;
        } else if (direction.indexOf('right') !== -1) {
          width = Math.min(Math.max(left + DIALOG_MIN_WIDTH, ev.clientX), maxRight) - left;
        }
        if (direction.indexOf('top') !== -1) {
          top = Math.min(Math.max(VIEWPORT_MARGIN, ev.clientY), bottomEdge - DIALOG_MIN_HEIGHT);
          height = bottomEdge - top;
        } else if (direction.indexOf('bottom') !== -1) {
          height = Math.min(Math.max(top + DIALOG_MIN_HEIGHT, ev.clientY), maxBottom) - top;
        }
        lastSize = { width, height };
        lastPos = { left, top };
        setDialogSize(lastSize);
        setDialogPos(lastPos);
        dialogPosRef.current = lastPos;
      };

      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        writeStoredJSON(DIALOG_SIZE_KEY, lastSize);
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    },
    []
  );

  const handleHeaderPointerDown = useCallback(
    e => {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }
      const target = e.target;
      if (target && typeof target.closest === 'function' && target.closest('button')) {
        return;
      }
      const startX = e.clientX;
      const startY = e.clientY;
      const startPos =
        dialogPosRef.current ||
        computeDialogPos(dialogSizeRef.current.width, dialogSizeRef.current.height);

      const onMove = ev => {
        const maxLeft = Math.max(
          VIEWPORT_MARGIN,
          window.innerWidth - dialogSizeRef.current.width - VIEWPORT_MARGIN
        );
        const maxTop = Math.max(
          VIEWPORT_MARGIN,
          window.innerHeight - dialogSizeRef.current.height - VIEWPORT_MARGIN
        );
        const left = Math.min(
          Math.max(VIEWPORT_MARGIN, startPos.left + ev.clientX - startX),
          maxLeft
        );
        const top = Math.min(Math.max(VIEWPORT_MARGIN, startPos.top + ev.clientY - startY), maxTop);
        const pos = { left, top };
        dialogPosRef.current = pos;
        setDialogPos(pos);
      };

      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    },
    [computeDialogPos]
  );

  if (!assistant) {
    return null;
  }

  const atLimit = countUserMessages(apiMessagesRef.current) >= MAX_CLIENT_ROUNDS;
  const lastMessage = messages.length ? messages[messages.length - 1] : null;
  const showTyping =
    loading && (!lastMessage || lastMessage.role === 'user' || (lastMessage.streaming && !lastMessage.content));

  const historyNameCounts = {};
  history.forEach(item => {
    const key = item.pageTitle || item.pathname || '';
    historyNameCounts[key] = (historyNameCounts[key] || 0) + 1;
  });
  const historyNameSeen = {};
  const historyItems = history.map(item => {
    const base = item.pageTitle || item.pathname || '';
    const total = historyNameCounts[base];
    if (total > 1) {
      const seen = historyNameSeen[base] || 0;
      historyNameSeen[base] = seen + 1;
      return { ...item, displayTitle: `${base}-${total - seen}` };
    }
    return { ...item, displayTitle: base };
  });

  const darkOverrides = isDark
    ? `
    .ai-msg-assistant {
      background-color: #22314a;
      border-color: #31465f;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    }
    .ai-msg-flash::after { background-color: #4cc6f0; }
    .ai-send-btn:disabled { background-color: #3b4759; }
    .ai-history-panel { background-color: #1a2738; border-right-color: #31465f; }
    .ai-history-header { color: #7cc5ee; border-bottom-color: #31465f; background-color: #22314a; }
    .ai-history-empty { color: #7a8da0; }
    .ai-history-item:hover { background-color: #2a3a52; }
    .ai-history-item.active { background-color: #31465f; }
    .ai-history-icon { color: #4cc6f0; background-color: #2a3a52; }
    .ai-history-title { color: #d8e4ef; }
    .ai-minimap-bar { background-color: rgba(150, 160, 175, 0.55); }
    .ai-minimap-bar:hover { background-color: #4cc6f0; }
    .ai-minimap-bar.active { background-color: #4cc6f0; }
  `
    : '';

  const aiStyles = `
    @keyframes ai-fab-in {
      0% { transform: scale(0.4); opacity: 0; }
      60% { transform: scale(1.12); opacity: 1; }
      100% { transform: scale(1); }
    }
    @keyframes ai-dialog-in {
      from { transform: translateY(14px) scale(0.96); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }
    @keyframes ai-dot {
      0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
      40% { transform: translateY(-4px); opacity: 1; }
    }
    @keyframes ai-refresh-spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes ai-msg-in-right {
      0% { transform: translate(18px, 6px) scale(0.94); opacity: 0; }
      70% { transform: translate(-2px, 0) scale(1.015); opacity: 1; }
      100% { transform: translate(0, 0) scale(1); }
    }
    @keyframes ai-msg-in-left {
      0% { transform: translate(-18px, 6px) scale(0.94); opacity: 0; }
      70% { transform: translate(2px, 0) scale(1.015); opacity: 1; }
      100% { transform: translate(0, 0) scale(1); }
    }
    @keyframes ai-flash-fade {
      from { opacity: 0.28; }
      to { opacity: 0; }
    }
    .ai-fab {
      background: none;
      animation: ai-fab-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      transition: transform 0.18s ease, filter 0.18s ease;
    }
    .ai-fab-img {
      width: 76px;
      height: 76px;
      object-fit: contain;
      pointer-events: none;
    }
    .ai-fab:hover { transform: scale(1.06) rotate(-4deg); filter: brightness(1.07); }
    .ai-fab:active { transform: scale(0.95) rotate(0deg); }
    .ai-fab:focus { outline: none; }
    .ai-fab:focus-visible { outline: 3px solid rgba(0, 154, 227, 0.75); outline-offset: 3px; }
    .ai-dialog { animation: ai-dialog-in 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .ai-dialog-header {
      background-image: linear-gradient(135deg, #35b4ee 0%, #009ae3 55%, #0078ca 100%);
      color: #fff;
      border-bottom: none;
      cursor: move;
      touch-action: none;
      user-select: none;
    }
    .ai-dialog-header .btn {
      border: none;
      border-radius: 10px;
      color: #fff;
      background-color: rgba(255, 255, 255, 0.18);
      transition: background-color 0.15s ease, transform 0.15s ease;
    }
    .ai-dialog-header .btn:hover:not(:disabled) {
      color: #fff;
      background-color: rgba(255, 255, 255, 0.32);
      transform: translateY(-1px);
    }
    .ai-dialog-header .btn:disabled { color: rgba(255, 255, 255, 0.6); }
    .ai-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: #ffffff;
      overflow: hidden;
      box-shadow: 0 2px 6px rgba(15, 42, 66, 0.2);
    }
    .ai-avatar-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .ai-msg-user {
      position: relative;
      align-self: flex-end;
      color: #fff;
      background-image: linear-gradient(135deg, #35b4ee 0%, #009ae3 55%, #0078ca 100%);
      border-radius: 14px 14px 2px 14px;
      box-shadow: 0 3px 10px rgba(0, 154, 227, 0.24);
      animation: ai-msg-in-right 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ai-msg-user::after {
      content: '';
      position: absolute;
      right: -5px;
      bottom: 5px;
      width: 0;
      height: 0;
      border-top: 5px solid transparent;
      border-bottom: 5px solid transparent;
      border-left: 6px solid #0089cc;
    }
    .ai-msg-assistant {
      position: relative;
      z-index: 0;
      align-self: flex-start;
      background-color: #f2f9fd;
      border: 1px solid #dceef8;
      border-radius: 14px 14px 14px 2px;
      box-shadow: 0 2px 8px rgba(15, 42, 66, 0.05);
      animation: ai-msg-in-left 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ai-msg-flash::after {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: -1;
      border-radius: inherit;
      background-color: #009ae3;
      pointer-events: none;
      animation: ai-flash-fade 0.9s ease-out forwards;
    }
    .ai-chip { border-radius: 999px; transition: transform 0.15s ease, box-shadow 0.15s ease; }
    .ai-chip:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 154, 227, 0.2); }
    .ai-chip:active:not(:disabled) { transform: translateY(0) scale(0.95); }
    .ai-input:focus { border-color: #009ae3; box-shadow: 0 0 0 3px rgba(0, 154, 227, 0.16); }
    .ai-typing { display: inline-flex; align-items: center; }
    @keyframes ai-cursor-blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .ai-cursor {
      display: inline-block;
      width: 7px;
      height: 1em;
      margin-left: 2px;
      vertical-align: text-bottom;
      background-color: #009ae3;
      animation: ai-cursor-blink 1s steps(1, end) infinite;
    }
    .ai-dot {
      width: 6px;
      height: 6px;
      margin: 0 2px;
      border-radius: 50%;
      background-color: #009ae3;
      display: inline-block;
      animation: ai-dot 1.2s infinite ease-in-out;
    }
    .ai-dot:nth-child(2) { animation-delay: 0.15s; }
    .ai-dot:nth-child(3) { animation-delay: 0.3s; }
    .ai-refresh-spin { display: inline-block; animation: ai-refresh-spin 0.5s ease; }
    .ai-resize-handle { position: absolute; z-index: 3; touch-action: none; user-select: none; }
    .ai-resize-handle-top { top: 0; left: 14px; right: 14px; height: 6px; cursor: ns-resize; }
    .ai-resize-handle-bottom { bottom: 0; left: 14px; right: 14px; height: 6px; cursor: ns-resize; }
    .ai-resize-handle-left { left: 0; top: 14px; bottom: 14px; width: 6px; cursor: ew-resize; }
    .ai-resize-handle-right { right: 0; top: 14px; bottom: 14px; width: 6px; cursor: ew-resize; }
    .ai-resize-handle-corner-tl { top: 0; left: 0; width: 14px; height: 14px; cursor: nwse-resize; }
    .ai-resize-handle-corner-tr { top: 0; right: 0; width: 14px; height: 14px; cursor: nesw-resize; }
    .ai-resize-handle-corner-bl { bottom: 0; left: 0; width: 14px; height: 14px; cursor: nesw-resize; }
    .ai-resize-handle-corner-br { bottom: 0; right: 0; width: 14px; height: 14px; cursor: nwse-resize; }
    .ai-send-btn {
      flex: 0 0 42px;
      width: 42px;
      height: 42px;
      border: none;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 0.95rem;
      background-image: linear-gradient(135deg, #35b4ee 0%, #009ae3 55%, #0078ca 100%);
      box-shadow: 0 4px 12px rgba(0, 154, 227, 0.35);
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }
    .ai-send-btn svg { transition: transform 0.18s ease; }
    .ai-send-btn:hover:not(:disabled) {
      transform: translateY(-1px) scale(1.05);
      filter: brightness(1.07);
      box-shadow: 0 6px 16px rgba(0, 154, 227, 0.45);
    }
    .ai-send-btn:hover:not(:disabled) svg { transform: rotate(-14deg) scale(1.08); }
    .ai-send-btn:active:not(:disabled) {
      transform: translateY(0) scale(0.96);
      box-shadow: 0 2px 8px rgba(0, 154, 227, 0.4);
    }
    .ai-send-btn:focus { outline: none; box-shadow: 0 0 0 3px rgba(0, 154, 227, 0.28); }
    .ai-send-btn:disabled {
      background-image: none;
      background-color: #c8d0db;
      box-shadow: none;
      cursor: not-allowed;
      opacity: 0.85;
    }
    .ai-stop-btn {
      background-image: linear-gradient(135deg, #ff9b90 0%, #f2554b 55%, #d63a30 100%);
      box-shadow: 0 4px 12px rgba(214, 58, 48, 0.35);
    }
    .ai-stop-btn:hover:not(:disabled) { box-shadow: 0 6px 16px rgba(214, 58, 48, 0.45); }
    .ai-stop-btn:hover:not(:disabled) svg { transform: none; }
    @media (prefers-reduced-motion: reduce) {
      .ai-fab, .ai-dialog, .ai-dot, .ai-send-btn, .ai-chip, .ai-msg-user, .ai-msg-assistant {
        animation: none !important;
        transition: none !important;
      }
    }
    .ai-history-btn-active {
      background-color: rgba(255, 255, 255, 0.42) !important;
    }
    .ai-history-panel {
      position: relative;
      display: flex;
      flex-direction: column;
      background-color: #f5f9fc;
      border-right: 1px solid #dceef8;
      overflow: hidden;
    }
    .ai-history-header {
      padding: 8px 10px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #0078ca;
      border-bottom: 1px solid #dceef8;
      background-color: #eaf4fb;
      white-space: nowrap;
    }
    .ai-history-list {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 4px;
    }
    .ai-history-empty {
      padding: 12px 8px;
      font-size: 0.78rem;
      color: #8a99a8;
      text-align: center;
    }
    .ai-history-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 8px;
      margin-bottom: 2px;
      border: none;
      border-radius: 8px;
      background: transparent;
      cursor: pointer;
      text-align: left;
      transition: background-color 0.15s ease;
    }
    .ai-history-item:hover {
      background-color: #e3f0f9;
    }
    .ai-history-item.active {
      background-color: #d6ebf8;
    }
    .ai-history-icon {
      flex: 0 0 26px;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #009ae3;
      background-color: #e0f1fb;
      font-size: 0.72rem;
    }
    .ai-history-title {
      flex: 1 1 auto;
      font-size: 0.8rem;
      color: #1f3a52;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ai-history-resize-handle {
      position: absolute;
      top: 0;
      right: 0;
      width: 6px;
      height: 100%;
      cursor: ew-resize;
      z-index: 2;
      user-select: none;
      touch-action: none;
      transition: background-color 0.15s ease;
    }
    .ai-history-resize-handle:hover,
    .ai-history-resize-handle:active {
      background-color: rgba(0, 154, 227, 0.35);
    }
    .ai-minimap {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      width: 16px;
      z-index: 3;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-end;
      gap: 4px;
      padding: 8px 0;
      pointer-events: none;
    }
    .ai-minimap-bar {
      flex: 0 0 auto;
      width: 8px;
      height: 3px;
      padding: 0;
      border: none;
      border-radius: 999px;
      background-color: rgba(128, 138, 150, 0.55);
      cursor: pointer;
      pointer-events: auto;
      transition: width 0.15s ease, background-color 0.15s ease;
    }
    .ai-minimap-bar:hover {
      width: 16px;
      background-color: #009ae3;
    }
    .ai-minimap-bar.active {
      background-color: #009ae3;
    }
    ${darkOverrides}
  `;

  if (!isOpen) {
    const fabStyle = {
      position: 'fixed',
      width: `${FAB_SIZE}px`,
      height: `${FAB_SIZE}px`,
      borderRadius: '28px',
      border: 'none',
      padding: 0,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'grab',
      touchAction: 'none',
      userSelect: 'none',
      zIndex: 1050
    };
    if (fabPos) {
      fabStyle.left = `${fabPos.left}px`;
      fabStyle.top = `${fabPos.top}px`;
    } else {
      fabStyle.right = `${FAB_MARGIN}px`;
      fabStyle.bottom = `${FAB_MARGIN}px`;
    }
    return (
      <>
        <style>{aiStyles}</style>
        <button
          type="button"
          className="ai-fab"
          title={t('AI Assistant')}
          aria-label={t('AI Assistant')}
          style={fabStyle}
          onPointerDown={handleFabPointerDown}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen(true);
            }
          }}
        >
          <img className="ai-fab-img" src={aiRobot} alt="" aria-hidden="true" />
        </button>
      </>
    );
  }

  const dialogStyle = {
    position: 'fixed',
    width: `${dialogSize.width}px`,
    height: `${dialogSize.height}px`,
    maxWidth: 'calc(100vw - 32px)',
    maxHeight: 'calc(100vh - 32px)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    borderRadius: '18px',
    zIndex: 1050
  };
  if (dialogPos) {
    dialogStyle.left = `${dialogPos.left}px`;
    dialogStyle.top = `${dialogPos.top}px`;
  } else {
    dialogStyle.right = `${FAB_MARGIN}px`;
    dialogStyle.bottom = `${FAB_MARGIN}px`;
  }

  return (
    <div className="card shadow-lg ai-dialog" style={dialogStyle}>
      <style>{aiStyles}</style>
      <div
        className="ai-resize-handle ai-resize-handle-top"
        onPointerDown={handleResizePointerDown('top')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-bottom"
        onPointerDown={handleResizePointerDown('bottom')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-left"
        onPointerDown={handleResizePointerDown('left')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-right"
        onPointerDown={handleResizePointerDown('right')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-corner-tl"
        onPointerDown={handleResizePointerDown('top-left')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-corner-tr"
        onPointerDown={handleResizePointerDown('top-right')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-corner-bl"
        onPointerDown={handleResizePointerDown('bottom-left')}
      />
      <div
        className="ai-resize-handle ai-resize-handle-corner-br"
        onPointerDown={handleResizePointerDown('bottom-right')}
      />
      <div
        className="card-header ai-dialog-header d-flex align-items-center justify-content-between py-2"
        onPointerDown={handleHeaderPointerDown}
      >
        <span className="d-flex align-items-center font-weight-bold">
          <span className="ai-avatar mr-2">
            <img className="ai-avatar-img" src={aiRobot} alt="" aria-hidden="true" />
          </span>
          {t('AI Assistant')}
        </span>
        <span className="d-flex align-items-center">
          <button
            type="button"
            className={`btn btn-sm btn-falcon-default mr-1${historyOpen ? ' ai-history-btn-active' : ''}`}
            title={t('AI assistant history')}
            onClick={() => {
              if (!historyOpen) {
                refreshHistory();
              }
              setHistoryOpen(open => !open);
            }}
          >
            <FontAwesomeIcon icon="columns" />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-falcon-default mr-1"
            title={t('AI assistant copy')}
            onClick={handleCopyConversation}
            disabled={loading || messages.length === 0}
          >
            <FontAwesomeIcon icon={copyShowsCheck ? 'check' : 'copy'} />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-falcon-default mr-1"
            title={t('AI assistant new chat')}
            onClick={handleRefresh}
            disabled={loading}
          >
            <span key={refreshCount} className={refreshCount > 0 ? 'ai-refresh-spin' : ''}>
              <FontAwesomeIcon icon="redo" />
            </span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-falcon-default"
            title={t('AI assistant close')}
            onClick={() => setIsOpen(false)}
          >
            <FontAwesomeIcon icon="minus" />
          </button>
        </span>
      </div>

      <div className="d-flex" style={{ flex: '1 1 auto', overflow: 'hidden', position: 'relative' }}>
        {historyOpen ? (
          <div
            className="ai-history-panel"
            style={{ flex: `0 0 ${historyWidth}px`, width: `${historyWidth}px` }}
          >
            <div className="ai-history-header">{t('AI assistant history')}</div>
            <div className="ai-history-list">
              {historyItems.length === 0 ? (
                <div className="ai-history-empty">{t('AI assistant no history')}</div>
              ) : (
                historyItems.map(item => (
                  <button
                    key={item.sessionId}
                    type="button"
                    className={`ai-history-item${
                      item.sessionId === sessionIdRef.current ? ' active' : ''
                    }`}
                    onClick={() => handleHistorySelect(item)}
                    title={item.displayTitle}
                  >
                    <span className="ai-history-icon">
                      <FontAwesomeIcon icon={['far', 'comment']} />
                    </span>
                    <span className="ai-history-title">{item.displayTitle}</span>
                  </button>
                ))
              )}
            </div>
            <div
              className="ai-history-resize-handle"
              onPointerDown={handleHistoryResizePointerDown}
            />
          </div>
        ) : null}
        <div
          ref={bodyRef}
          className="card-body p-3"
          style={{ flex: '1 1 auto', overflowY: 'auto', minWidth: 0 }}
          onScroll={handleBodyScroll}
        >
          <div ref={contentRef} className="d-flex flex-column" style={{ gap: '0.75rem' }}>
            {messages.map((m, idx) => (
              <div
                key={`${sessionTick}-${idx}`}
                data-msg-index={m.role === 'user' ? idx : undefined}
                data-user-msg={m.role === 'user' ? '' : undefined}
                className={`${m.role === 'user' ? 'ai-msg-user' : 'ai-msg-assistant'}${
                  m.role !== 'user' && !m.local && !m.streaming && idx === messages.length - 1
                    ? ' ai-msg-flash'
                    : ''
                } p-2 px-3`}
                style={{ maxWidth: '92%', whiteSpace: 'pre-wrap' }}
              >
                {m.content}
                {m.streaming ? <span className="ai-cursor" /> : null}
              </div>
            ))}
          </div>
          {showTyping ? (
            <div className="ai-msg-assistant ai-typing p-2 px-3 mt-2" style={{ width: 'fit-content' }}>
              <span className="ai-dot" />
              <span className="ai-dot" />
              <span className="ai-dot" />
            </div>
          ) : null}
        </div>
        {userMarkers.length > 0 ? (
          <div className="ai-minimap" style={{ right: `${scrollbarWidth + 4}px` }}>
            {userMarkers.map(marker => (
              <button
                key={marker.idx}
                type="button"
                className={`ai-minimap-bar${marker.idx === activeMarker ? ' active' : ''}`}
                title={(messages[marker.idx] && messages[marker.idx].content) || ''}
                aria-label={(messages[marker.idx] && messages[marker.idx].content) || ''}
                onClick={() => jumpToUserMessage(marker.idx)}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="card-footer p-2">
        {atLimit && messages.length > 0 ? (
          <small className="text-muted d-block mb-1">{t('AI analysis max messages hint')}</small>
        ) : null}
        <div className="d-flex flex-wrap mb-2" style={{ gap: '0.5rem' }}>
          {QUICK_ACTIONS.map(action => {
            if (action.analysis && !hasReportContext) {
              return null;
            }
            const options = action.analysis ? { requireReportData: true } : undefined;
            return (
              <button
                key={action.labelKey}
                type="button"
                className="btn btn-sm btn-outline-primary ai-chip"
                disabled={loading || atLimit}
                onClick={() => send(t(action.promptKey), options)}
              >
                <FontAwesomeIcon icon={action.icon} className="mr-1" />
                {t(action.labelKey)}
              </button>
            );
          })}
        </div>
        <form
          className="d-flex align-items-end"
          onSubmit={e => {
            e.preventDefault();
            send(input);
          }}
        >
          <textarea
            className="form-control form-control-sm mr-2 ai-input"
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={t('AI assistant placeholder')}
            disabled={loading || atLimit}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          {loading ? (
            <button
              type="button"
              className="ai-send-btn ai-stop-btn"
              title={t('AI assistant stop')}
              aria-label={t('AI assistant stop')}
              onClick={handleStop}
            >
              <FontAwesomeIcon icon="stop" />
            </button>
          ) : (
            <button
              type="submit"
              className="ai-send-btn"
              title={t('AI Assistant')}
              aria-label={t('AI Assistant')}
              disabled={atLimit}
            >
              <FontAwesomeIcon icon="paper-plane" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

DeepSeekAnalysisModal.propTypes = {
  setRedirect: PropTypes.func.isRequired,
  setRedirectUrl: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
  i18n: PropTypes.object.isRequired
};

export default withTranslation()(withRedirect(DeepSeekAnalysisModal));
