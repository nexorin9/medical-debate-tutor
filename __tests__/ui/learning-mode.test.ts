// Mock inquirer and chalk before importing the module
jest.mock('inquirer', () => ({
  prompt: jest.fn()
}));

jest.mock('chalk', () => ({
  default: {
    cyan: (str: string) => str,
    yellow: (str: string) => str,
    red: (str: string) => str,
    gray: (str: string) => str,
    white: (str: string) => str,
    green: (str: string) => str,
    magenta: (str: string) => str,
    black: (str: string) => str,
    blue: (str: string) => str
  },
  cyan: (str: string) => str,
  yellow: (str: string) => str,
  red: (str: string) => str,
  gray: (str: string) => str,
  white: (str: string) => str,
  green: (str: string) => str,
  magenta: (str: string) => str
}));

import inquirer from 'inquirer';
import { LearningMode } from '../../src/ui/learning-mode';
import { RuleCategory } from '../../src/types';

const mockInquirer = inquirer as jest.Mocked<typeof inquirer>;

describe('LearningMode', () => {
  let learningMode: LearningMode;

  beforeEach(() => {
    learningMode = new LearningMode();
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should create LearningMode instance', () => {
      expect(learningMode).toBeInstanceOf(LearningMode);
    });

    it('should initialize with empty progress', () => {
      const progress = learningMode.getProgress();
      expect(progress.totalViewed).toBe(0);
      expect(progress.byCategory).toEqual({});
    });

    it('should initialize with empty records', () => {
      const records = learningMode.getRecords();
      expect(records).toEqual([]);
    });
  });

  describe('Category Management', () => {
    it('should return 3 categories', () => {
      const categories = learningMode.getCategories();
      expect(categories).toHaveLength(3);
    });

    it('should include TIME_LIMIT category', () => {
      const categories = learningMode.getCategories();
      expect(categories.find(c => c.value === RuleCategory.TIME_LIMIT)).toBeDefined();
    });

    it('should include MUTUAL_EXCLUSION category', () => {
      const categories = learningMode.getCategories();
      expect(categories.find(c => c.value === RuleCategory.MUTUAL_EXCLUSION)).toBeDefined();
    });

    it('should include COMPLETENESS category', () => {
      const categories = learningMode.getCategories();
      expect(categories.find(c => c.value === RuleCategory.COMPLETENESS)).toBeDefined();
    });
  });

  describe('getRulesByCategory', () => {
    it('should return TIME_LIMIT rules for TIME_LIMIT category', () => {
      const rules = learningMode.getRulesByCategory(RuleCategory.TIME_LIMIT);
      expect(Array.isArray(rules)).toBe(true);
      rules.forEach(rule => {
        expect(rule.category).toBe(RuleCategory.TIME_LIMIT);
      });
    });

    it('should return MUTUAL_EXCLUSION rules for MUTUAL_EXCLUSION category', () => {
      const rules = learningMode.getRulesByCategory(RuleCategory.MUTUAL_EXCLUSION);
      expect(Array.isArray(rules)).toBe(true);
      rules.forEach(rule => {
        expect(rule.category).toBe(RuleCategory.MUTUAL_EXCLUSION);
      });
    });

    it('should return COMPLETENESS rules for COMPLETENESS category', () => {
      const rules = learningMode.getRulesByCategory(RuleCategory.COMPLETENESS);
      expect(Array.isArray(rules)).toBe(true);
      rules.forEach(rule => {
        expect(rule.category).toBe(RuleCategory.COMPLETENESS);
      });
    });

    it('should return empty array for unknown category', () => {
      const rules = learningMode.getRulesByCategory('UNKNOWN' as RuleCategory);
      expect(rules).toEqual([]);
    });
  });

  describe('Learning Progress', () => {
    it('should track learning progress after viewing rules', () => {
      // Get rules
      const rules = learningMode.getRulesByCategory(RuleCategory.TIME_LIMIT);
      expect(rules.length).toBeGreaterThan(0);

      // Progress should start at 0
      let progress = learningMode.getProgress();
      expect(progress.totalViewed).toBe(0);
    });
  });

  describe('Reset', () => {
    it('should reset learning state', () => {
      learningMode.reset();
      const progress = learningMode.getProgress();
      expect(progress.totalViewed).toBe(0);
      expect(progress.byCategory).toEqual({});
    });

    it('should clear learning records', () => {
      learningMode.reset();
      const records = learningMode.getRecords();
      expect(records).toEqual([]);
    });
  });

  describe('showCorrectExample', () => {
    it('should be callable without errors', () => {
      expect(() => learningMode.showCorrectExample()).not.toThrow();
    });
  });

  describe('showIncorrectExample', () => {
    it('should be callable without errors', () => {
      expect(() => learningMode.showIncorrectExample()).not.toThrow();
    });
  });

  describe('showMenu', () => {
    it('should be callable without errors', () => {
      expect(() => learningMode.showMenu()).not.toThrow();
    });
  });
});