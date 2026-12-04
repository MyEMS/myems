import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

const AIAssistantContext = createContext(null);

const CONTEXT_META_KEYS = new Set([
  'id',
  'name',
  'start',
  'end',
  'language',
  'reportType',
  'reportTitle',
  'periodType',
  'comparisonType'
]);

const isNonZeroNumber = value => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value !== 0;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') {
      return false;
    }
    const num = Number(trimmed);
    return Number.isFinite(num) && num !== 0;
  }
  return false;
};

const contextHasData = value => {
  if (value == null) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === 'object') {
    return Object.keys(value).some(key =>
      CONTEXT_META_KEYS.has(key) ? false : contextHasData(value[key])
    );
  }
  return isNonZeroNumber(value);
};

export const AIAssistantProvider = ({ children }) => {
  const [reportContextGetter, setReportContextGetter] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [reportDataVersion, setReportDataVersion] = useState(0);

  const registerReportContext = useCallback(getter => {
    setReportContextGetter(() => (typeof getter === 'function' ? getter : null));
  }, []);

  const getReportContext = useCallback(() => {
    if (typeof reportContextGetter === 'function') {
      try {
        return reportContextGetter();
      } catch (e) {
        console.error('Failed to build AI assistant report context', e);
        return null;
      }
    }
    return null;
  }, [reportContextGetter]);

  const notifyReportData = useCallback(() => {
    setReportDataVersion(version => version + 1);
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      setIsOpen,
      hasReportContext: typeof reportContextGetter === 'function',
      hasReportData:
        typeof reportContextGetter === 'function' && contextHasData(getReportContext()),
      reportDataVersion,
      registerReportContext,
      getReportContext,
      notifyReportData
    }),
    [isOpen, reportContextGetter, reportDataVersion, registerReportContext, getReportContext, notifyReportData]
  );

  return <AIAssistantContext.Provider value={value}>{children}</AIAssistantContext.Provider>;
};

AIAssistantProvider.propTypes = { children: PropTypes.node };

export const useAIAssistant = () => useContext(AIAssistantContext);

export const useAIAssistantReportContext = getter => {
  const assistant = useContext(AIAssistantContext);
  const register = assistant ? assistant.registerReportContext : null;
  const notifyReportData = assistant ? assistant.notifyReportData : null;
  const hasDataRef = useRef(null);

  useEffect(() => {
    if (!register) {
      return undefined;
    }
    register(getter);
    return () => register(null);
  }, [register, getter]);

  // Report pages without a dedicated data ref re-register a fresh getter on every
  // render, so watch for the moment their report data goes from empty to non-empty
  // and treat that as "a new report was queried" (-> fresh AI conversation). The
  // first evaluation only seeds the baseline, so simply mounting a page never resets
  // a conversation that was just restored.
  useEffect(() => {
    if (!notifyReportData) {
      return;
    }
    let hasData = false;
    if (typeof getter === 'function') {
      try {
        hasData = contextHasData(getter());
      } catch (e) {
        hasData = false;
      }
    }
    if (hasDataRef.current === false && hasData === true) {
      notifyReportData();
    }
    hasDataRef.current = hasData;
  }, [notifyReportData, getter]);

  return notifyReportData;
};

export default AIAssistantContext;
