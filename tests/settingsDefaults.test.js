import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_PLAYER_SETTINGS,
  DEFAULT_VISUALIZER_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  validateAppearance,
  validatePlayerSettings,
  validateVisualizerSettings,
  validateAudioSettings,
  applyAppearanceToDOM,
} from '../src/utils/settingsDefaults';

describe('Settings Defaults and Validation Audit', () => {
  describe('Appearance Validation', () => {
    it('returns factory defaults when given empty input', () => {
      const res = validateAppearance({});
      expect(res.glassOpacity).toBe(DEFAULT_APPEARANCE.glassOpacity);
      expect(res.glassBlur).toBe(DEFAULT_APPEARANCE.glassBlur);
      expect(res.cornerRadius).toBe(DEFAULT_APPEARANCE.cornerRadius);
      expect(res.animationSpeed).toBe('normal');
    });

    it('clamps values within safe bounds', () => {
      const clampedLow = validateAppearance({
        glassOpacity: 0.1,
        glassBlur: 2,
        compactWidth: 200,
        expandedHeight: 200,
      });
      expect(clampedLow.glassOpacity).toBe(0.35);
      expect(clampedLow.glassBlur).toBe(8);
      expect(clampedLow.compactWidth).toBe(280);
      expect(clampedLow.expandedHeight).toBe(400);

      const clampedHigh = validateAppearance({
        glassOpacity: 1.5,
        glassBlur: 100,
        expandedWidth: 1500,
        cornerRadius: 60,
      });
      expect(clampedHigh.glassOpacity).toBe(0.98);
      expect(clampedHigh.glassBlur).toBe(50);
      expect(clampedHigh.expandedWidth).toBe(1200);
      expect(clampedHigh.cornerRadius).toBe(36);
    });

    it('sanitizes animation speed to valid enum', () => {
      expect(validateAppearance({ animationSpeed: 'fast' }).animationSpeed).toBe('fast');
      expect(validateAppearance({ animationSpeed: 'relaxed' }).animationSpeed).toBe('relaxed');
      expect(validateAppearance({ animationSpeed: 'invalid_speed' }).animationSpeed).toBe('normal');
    });
  });

  describe('Player Settings Validation', () => {
    it('validates player settings and clamps delay', () => {
      const res = validatePlayerSettings({
        hoverDelay: 50,
        defaultMode: 'expanded',
      });
      expect(res.hoverDelay).toBe(150);
      expect(res.defaultMode).toBe('expanded');

      const resTooHigh = validatePlayerSettings({ hoverDelay: 2000 });
      expect(resTooHigh.hoverDelay).toBe(1000);
    });
  });

  describe('Visualizer Settings Validation', () => {
    it('validates sensitivity and bar count', () => {
      const vs = validateVisualizerSettings({
        visualizerSensitivity: 3.5,
        visualizerBarCount: 120,
        visualizerMode: 'wave',
      });
      expect(vs.visualizerSensitivity).toBe(2.5);
      expect(vs.visualizerBarCount).toBe(64);
      expect(vs.visualizerMode).toBe('wave');
    });
  });

  describe('Audio Settings Validation', () => {
    it('validates volume and repeat mode', () => {
      const as = validateAudioSettings({
        defaultVolume: 1.4,
        defaultRepeat: 'one',
      });
      expect(as.defaultVolume).toBe(1.0);
      expect(as.defaultRepeat).toBe('one');

      const asInvalid = validateAudioSettings({ defaultRepeat: 'unknown' });
      expect(asInvalid.defaultRepeat).toBe('none');
    });
  });

  describe('Live DOM Applicator', () => {
    it('injects CSS variables onto document root', () => {
      applyAppearanceToDOM({
        glassOpacity: 0.85,
        glassBlur: 32,
        cornerRadius: 20,
      });

      const root = document.documentElement;
      expect(root.style.getPropertyValue('--glass-opacity')).toBe('0.85');
      expect(root.style.getPropertyValue('--glass-blur')).toBe('32px');
      expect(root.style.getPropertyValue('--glass-radius')).toBe('20px');
    });
  });
});
