import * as fs from 'fs';
import * as path from 'path';

export interface LearningRecord {
  id: string;
  date: string;
  mode: 'debate' | 'learning' | 'challenge';
  ruleCategory?: 'TIME_LIMIT' | 'MUTUAL_EXCLUSION' | 'COMPLETENESS';
  score: number;
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  avgTime: number;
  duration: number;
}

export interface ProgressData {
  records: LearningRecord[];
  totalScore: number;
  totalQuestions: number;
  totalCorrect: number;
  maxComboEver: number;
  rulesLearned: Set<string>;
  lastSession: string;
}

export interface RankingEntry {
  rank: number;
  score: number;
  correctRate: number;
  maxCombo: number;
  date: string;
  mode: string;
}

export class ProgressTracker {
  private dataPath: string;
  private progressData: ProgressData;

  constructor(dataPath: string = 'data/progress.json') {
    this.dataPath = dataPath;
    this.progressData = this.loadProgress();
  }

  private loadProgress(): ProgressData {
    try {
      if (fs.existsSync(this.dataPath)) {
        const data = JSON.parse(fs.readFileSync(this.dataPath, 'utf-8'));
        return {
          ...data,
          rulesLearned: new Set(data.rulesLearned || [])
        };
      }
    } catch (error) {
      console.warn('Failed to load progress data:', error);
    }
    return this.createEmptyProgress();
  }

  private createEmptyProgress(): ProgressData {
    return {
      records: [],
      totalScore: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      maxComboEver: 0,
      rulesLearned: new Set<string>(),
      lastSession: ''
    };
  }

  private saveProgress(): void {
    const dir = path.dirname(this.dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const dataToSave = {
      ...this.progressData,
      rulesLearned: Array.from(this.progressData.rulesLearned)
    };
    fs.writeFileSync(this.dataPath, JSON.stringify(dataToSave, null, 2), 'utf-8');
  }

  addRecord(record: Omit<LearningRecord, 'id' | 'date'>): void {
    const newRecord: LearningRecord = {
      ...record,
      id: `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      date: new Date().toISOString().split('T')[0]
    };
    this.progressData.records.push(newRecord);
    this.updateStats(newRecord);
    this.saveProgress();
  }

  private updateStats(record: LearningRecord): void {
    this.progressData.totalScore += record.score;
    this.progressData.totalQuestions += record.totalCount;
    this.progressData.totalCorrect += record.correctCount;
    if (record.maxCombo > this.progressData.maxComboEver) {
      this.progressData.maxComboEver = record.maxCombo;
    }
    if (record.ruleCategory) {
      this.progressData.rulesLearned.add(record.ruleCategory);
    }
    this.progressData.lastSession = record.date;
  }

  getProgress(): ProgressData {
    return this.progressData;
  }

  queryRecords(options: {
    mode?: 'debate' | 'learning' | 'challenge';
    ruleCategory?: 'TIME_LIMIT' | 'MUTUAL_EXCLUSION' | 'COMPLETENESS';
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): LearningRecord[] {
    let filtered = this.progressData.records;

    if (options.mode) {
      filtered = filtered.filter(r => r.mode === options.mode);
    }
    if (options.ruleCategory) {
      filtered = filtered.filter(r => r.ruleCategory === options.ruleCategory);
    }
    if (options.startDate) {
      filtered = filtered.filter(r => r.date >= options.startDate!);
    }
    if (options.endDate) {
      filtered = filtered.filter(r => r.date <= options.endDate!);
    }

    filtered.sort((a, b) => b.date.localeCompare(a.date));

    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return filtered;
  }

  getRanking(limit: number = 10): RankingEntry[] {
    const sortedByScore = [...this.progressData.records]
      .sort((a, b) => b.score - a.score);

    const ranking: RankingEntry[] = sortedByScore
      .slice(0, limit)
      .map((record, index) => ({
        rank: index + 1,
        score: record.score,
        correctRate: Math.round((record.correctCount / record.totalCount) * 100),
        maxCombo: record.maxCombo,
        date: record.date,
        mode: record.mode
      }));

    return ranking;
  }

  getTrend(): {
    period: string;
    avgScore: number;
    avgCorrectRate: number;
    totalQuestions: number;
  }[] {
    const records = [...this.progressData.records]
      .sort((a, b) => a.date.localeCompare(b.date));

    if (records.length === 0) {
      return [];
    }

    const periodMap = new Map<string, { scores: number[]; correct: number; total: number }>();

    records.forEach(record => {
      const month = record.date.substring(0, 7);
      if (!periodMap.has(month)) {
        periodMap.set(month, { scores: [], correct: 0, total: 0 });
      }
      const period = periodMap.get(month)!;
      period.scores.push(record.score);
      period.correct += record.correctCount;
      period.total += record.totalCount;
    });

    const trends: {
      period: string;
      avgScore: number;
      avgCorrectRate: number;
      totalQuestions: number;
    }[] = [];

    periodMap.forEach((data, period) => {
      const avgScore = Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length);
      const avgCorrectRate = Math.round((data.correct / data.total) * 100);
      trends.push({
        period,
        avgScore,
        avgCorrectRate,
        totalQuestions: data.total
      });
    });

    return trends;
  }

  resetProgress(): void {
    this.progressData = this.createEmptyProgress();
    this.saveProgress();
  }

  exportToCSV(): string {
    const headers = ['日期', '模式', '规则分类', '分数', '正确数', '总题数', '正确率', '最大连击', '平均用时', '时长'];
    const rows = this.progressData.records.map(r => [
      r.date,
      r.mode,
      r.ruleCategory || '',
      r.score,
      r.correctCount,
      r.totalCount,
      `${Math.round((r.correctCount / r.totalCount) * 100)}%`,
      r.maxCombo,
      `${r.avgTime.toFixed(1)}s`,
      `${r.duration}s`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  exportToJSON(): string {
    return JSON.stringify(this.progressData, null, 2);
  }
}

export default ProgressTracker;
