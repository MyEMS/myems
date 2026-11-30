import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

const AIAssistantContext = createContext(null);

const REPORT_API_MARK = '/reports/';

export const AIAssistantProvider = ({ children }) => {
  const [reportContextGetter, setReportContextGetter] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [reportQueried, setReportQueried] = useState(false);
  const [reportQueryToken, setReportQueryToken] = useState(0);
  const [reportResponse, setReportResponse] = useState(null);
  const reportQueriedRef = useRef(false);

  const registerReportContext = useCallback(getter => {
    setReportContextGetter(() => (typeof getter === 'function' ? getter : null));
  }, []);

  const markReportQueried = useCallback(() => {
    if (!reportQueriedRef.current) {
      reportQueriedRef.current = true;
      setReportQueried(true);
    }
  }, []);

  const resetReportQueried = useCallback(() => {
    if (reportQueriedRef.current) {
      reportQueriedRef.current = false;
      setReportQueried(false);
    }
  }, []);

  const clearReportContext = useCallback(() => {
    setReportResponse(null);
    resetReportQueried();
  }, [resetReportQueried]);

  const getReportContext = useCallback(() => {
    if (typeof reportContextGetter === 'function') {
      try {
        return reportContextGetter();
      } catch (e) {
        console.error('Failed to build AI assistant report context', e);
        return null;
      }
    }
    return reportResponse;
  }, [reportContextGetter, reportResponse]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
      return undefined;
    }
    const originalFetch = window.fetch;
    window.fetch = function patchedFetch(...args) {
      const input = args[0];
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const result = originalFetch.apply(window, args);
      if (typeof url === 'string' && url.indexOf(REPORT_API_MARK) !== -1) {
        return result.then(response => {
          if (response && response.ok) {
            if (typeof response.clone === 'function') {
              response
                .clone()
                .json()
                .then(data => {
                  if (data != null) {
                    setReportResponse(data);
                  }
                })
                .catch(() => {});
            }
            markReportQueried();
            setReportQueryToken(token => token + 1);
          }
          return response;
        });
      }
      return result;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, [markReportQueried]);

  const value = useMemo(
    () => ({
      isOpen,
      setIsOpen,
      hasReportContext:
        typeof reportContextGetter === 'function' || reportResponse != null,
      reportQueried,
      reportQueryToken,
      registerReportContext,
      getReportContext,
      resetReportQueried,
      clearReportContext
    }),
    [
      isOpen,
      reportQueried,
      reportQueryToken,
      reportResponse,
      registerReportContext,
      getReportContext,
      reportContextGetter,
      resetReportQueried,
      clearReportContext
    ]
  );

  return <AIAssistantContext.Provider value={value}>{children}</AIAssistantContext.Provider>;
};

AIAssistantProvider.propTypes = { children: PropTypes.node };

export const useAIAssistant = () => useContext(AIAssistantContext);

export const useAIAssistantReportContext = getter => {
  const assistant = useContext(AIAssistantContext);
  const register = assistant ? assistant.registerReportContext : null;
  const resetReportQueried = assistant ? assistant.resetReportQueried : null;

  useEffect(() => {
    if (resetReportQueried) {
      resetReportQueried();
    }
  }, []);

  useEffect(() => {
    if (!register) {
      return undefined;
    }
    register(getter);
    return () => register(null);
  }, [register, getter]);
};

export default AIAssistantContext;
