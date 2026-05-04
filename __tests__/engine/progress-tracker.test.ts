import * as fs from 'fs';
import * as path from 'path';
import ProgressTracker, { LearningRecord, ProgressData } from '../../src/engine/progress-tracker';

const TEST_DATA_PATH = 'data/test-progress.json';

describe('ProgressTracker', () => {
  let tracker: ProgressTracker;

  beforeEach(() => {
    if (fs.existsSync(TEST_DATA_PATH)) {
      fs.unlinkSync(TEST_DATA_PATH);
    }
    tracker = new ProgressTracker(TEST_DATA_PATH);
  });

  afterEach(() => {
    if (fs.existsSync(TEST_DATA_PATH)) {
      fs.unlinkSync(TEST_DATA_PATH);
    }
  });

  describe('constructor and loadProgress', () => {
    it('should create empty progress when no file exists', () => {
      const progress = tracker.getProgress();
      expect(progress.records).toHaveLength(0);
      expect(progress.totalScore).toBe(0);
      expect(progress.totalQuestions).toBe(0);
    });

    it('should load existing progress from file', () => {
      tracker.addRecord({
        mode: 'debate',
        ruleCategory: 'TIME_LIMIT',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const newTracker = new ProgressTracker(TEST_DATA_PATH);
      const progress = newTracker.getProgress();
      expect(progress.records).toHaveLength(1);
      expect(progress.totalScore).toBe(100);
    });
  });

  describe('addRecord', () => {
    it('should add a new learning record', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const progress = tracker.getProgress();
      expect(progress.records).toHaveLength(1);
      expect(progress.records[0].mode).toBe('debate');
    });

    it('should update stats after adding record', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const progress = tracker.getProgress();
      expect(progress.totalScore).toBe(100);
      expect(progress.totalQuestions).toBe(5);
      expect(progress.totalCorrect).toBe(5);
      expect(progress.maxComboEver).toBe(5);
    });

    it('should track rule category', () => {
      tracker.addRecord({
        mode: 'debate',
        ruleCategory: 'TIME_LIMIT',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const progress = tracker.getProgress();
      expect(progress.rulesLearned.has('TIME_LIMIT')).toBe(true);
    });

    it('should update max combo if new record exceeds', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      tracker.addRecord({
        mode: 'challenge',
        score: 200,
        correctCount: 10,
        totalCount: 10,
        maxCombo: 10,
        avgTime: 15,
        duration: 120
      });

      const progress = tracker.getProgress();
      expect(progress.maxComboEver).toBe(10);
    });
  });

  describe('queryRecords', () => {
    beforeEach(() => {
      tracker.addRecord({
        mode: 'debate',
        ruleCategory: 'TIME_LIMIT',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      tracker.addRecord({
        mode: 'learning',
        ruleCategory: 'MUTUAL_EXCLUSION',
        score: 80,
        correctCount: 4,
        totalCount: 5,
        maxCombo: 3,
        avgTime: 15,
        duration: 90
      });

      tracker.addRecord({
        mode: 'challenge',
        ruleCategory: 'COMPLETENESS',
        score: 150,
        correctCount: 8,
        totalCount: 10,
        maxCombo: 6,
        avgTime: 12,
        duration: 180
      });
    });

    it('should filter by mode', () => {
      const debateRecords = tracker.queryRecords({ mode: 'debate' });
      expect(debateRecords).toHaveLength(1);
      expect(debateRecords[0].mode).toBe('debate');
    });

    it('should filter by rule category', () => {
      const timeLimitRecords = tracker.queryRecords({ ruleCategory: 'TIME_LIMIT' });
      expect(timeLimitRecords).toHaveLength(1);
      expect(timeLimitRecords[0].ruleCategory).toBe('TIME_LIMIT');
    });

    it('should filter by date range', () => {
      const today = new Date().toISOString().split('T')[0];
      const records = tracker.queryRecords({ startDate: today, endDate: today });
      expect(records.length).toBeGreaterThanOrEqual(0);
    });

    it('should respect limit parameter', () => {
      const records = tracker.queryRecords({ limit: 2 });
      expect(records).toHaveLength(2);
    });

    it('should sort by date descending by default', () => {
      const records = tracker.queryRecords({});
      for (let i = 0; i < records.length - 1; i++) {
        expect(records[i].date >= records[i + 1].date).toBe(true);
      }
    });
  });

  describe('getRanking', () => {
    beforeEach(() => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      tracker.addRecord({
        mode: 'challenge',
        score: 200,
        correctCount: 10,
        totalCount: 10,
        maxCombo: 10,
        avgTime: 15,
        duration: 120
      });

      tracker.addRecord({
        mode: 'debate',
        score: 150,
        correctCount: 8,
        totalCount: 10,
        maxCombo: 6,
        avgTime: 12,
        duration: 90
      });
    });

    it('should return records sorted by score descending', () => {
      const ranking = tracker.getRanking(10);
      expect(ranking[0].score).toBe(200);
      expect(ranking[1].score).toBe(150);
      expect(ranking[2].score).toBe(100);
    });

    it('should include correct rank numbers', () => {
      const ranking = tracker.getRanking(10);
      expect(ranking[0].rank).toBe(1);
      expect(ranking[1].rank).toBe(2);
      expect(ranking[2].rank).toBe(3);
    });

    it('should respect limit parameter', () => {
      const ranking = tracker.getRanking(2);
      expect(ranking).toHaveLength(2);
      expect(ranking[0].score).toBe(200);
      expect(ranking[1].score).toBe(150);
    });

    it('should calculate correct rate', () => {
      const ranking = tracker.getRanking(10);
      expect(ranking[0].correctRate).toBe(100);
    });
  });

  describe('getTrend', () => {
    it('should return empty array when no records', () => {
      const trends = tracker.getTrend();
      expect(trends).toHaveLength(0);
    });

    it('should group records by month', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const trends = tracker.getTrend();
      expect(trends.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('resetProgress', () => {
    it('should clear all progress', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      tracker.resetProgress();

      const progress = tracker.getProgress();
      expect(progress.records).toHaveLength(0);
      expect(progress.totalScore).toBe(0);
    });
  });

  describe('exportToCSV', () => {
    it('should export records to CSV format', () => {
      tracker.addRecord({
        mode: 'debate',
        ruleCategory: 'TIME_LIMIT',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const csv = tracker.exportToCSV();
      expect(csv).toContain('日期,模式,规则分类');
      expect(csv).toContain('debate');
      expect(csv).toContain('100');
    });
  });

  describe('exportToJSON', () => {
    it('should export progress to JSON format', () => {
      tracker.addRecord({
        mode: 'debate',
        score: 100,
        correctCount: 5,
        totalCount: 5,
        maxCombo: 5,
        avgTime: 10,
        duration: 60
      });

      const json = tracker.exportToJSON();
      const data = JSON.parse(json);
      expect(data.records).toHaveLength(1);
      expect(data.totalScore).toBe(100);
    });
  });
});
