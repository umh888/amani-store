'use client';

import { useEffect } from 'react';
import { useStore } from '../lib/store';

// يطبّق اللون الرئيسي المختار من لوحة الإدارة ← الإعدادات على كل المتجر
// عبر متغيرات CSS تُستخدم في globals.css.
const ACCENTS = {
  sky: { main: '#0ea5e9', dark: '#0284c7' },
  rose: { main: '#f43f5e', dark: '#e11d48' },
  violet: { main: '#8b5cf6', dark: '#7c3aed' },
  emerald: { main: '#10b981', dark: '#059669' }
};

export default function AccentApplier() {
  const { settings } = useStore();
  useEffect(() => {
    const a = ACCENTS[settings.accent] || ACCENTS.sky;
    document.documentElement.style.setProperty('--accent', a.main);
    document.documentElement.style.setProperty('--accent-dark', a.dark);
  }, [settings.accent]);
  return null;
}
