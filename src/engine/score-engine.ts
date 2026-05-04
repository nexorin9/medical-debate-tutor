/**
 * 评分引擎
 * 计算基础得分、时间奖励、连击奖励和总分
 */

/**
 * 评分配置
 */
export interface ScoreConfig {
  perCorrect: number;        // 答对基础分
  timeBonusEnabled: boolean; // 时间奖励开关
  comboEnabled: boolean;    // 连击奖励开关
}

/**
 * 单次答题结果
 */
export interface AnswerResult {
  roundId: number;
  isCorrect: boolean;
  timeSpent: number;    // 耗时（秒）
  pointsEarned: number; // 本题得分
  timeBonus: number;    // 时间奖励分
  comboBonus: number;   // 连击奖励分
}

/**
 * 连击配置
 */
export interface ComboConfig {
  threshold: number;  // 连击阈值
  multiplier: number;  // 奖励系数
}

/**
 * 历史成绩记录
 */
export interface ScoreRecord {
  date: string;
  mode: string;
  totalScore: number;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  maxCombo: number;
  averageTime: number;
}

/**
 * 默认连击配置
 */
const DEFAULT_COMBO_CONFIGS: ComboConfig[] = [
  { threshold: 2, multiplier: 1.2 },   // 2连=1.2x
  { threshold: 3, multiplier: 1.5 },   // 3连=1.5x
  { threshold: 5, multiplier: 2.0 },   // 5连=2x
  { threshold: 10, multiplier: 3.0 }  // 10连=3x
];

/**
 * 时间奖励配置
 */
const TIME_BONUS_CONFIG = {
  maxTime: 30,        // 30秒内可获得时间奖励
  bonusPerSecond: 2    // 每快一秒奖励2分
};

/**
 * 评分引擎
 * 管理分数计算、历史记录和排行
 */
export class ScoreEngine {
  private config: ScoreConfig;
  private comboConfigs: ComboConfig[];
  private currentCombo: number = 0;   // 当前连击数
  private totalScore: number = 0;       // 总分
  private roundResults: AnswerResult[] = [];
  private historicalRecords: ScoreRecord[] = [];

  /**
   * 创建评分引擎
   */
  constructor(config?: Partial<ScoreConfig>) {
    this.config = {
      perCorrect: config?.perCorrect ?? 100,
      timeBonusEnabled: config?.timeBonusEnabled ?? true,
      comboEnabled: config?.comboEnabled ?? true
    };
    this.comboConfigs = [...DEFAULT_COMBO_CONFIGS];
    this.currentCombo = 0;
    this.totalScore = 0;
    this.roundResults = [];
    this.historicalRecords = [];
  }

  /**
   * 计算单次答题得分
   * @param roundId 轮次ID
   * @param isCorrect 是否答对
   * @param timeSpent 耗时（秒）
   * @returns 答题结果
   */
  calculateScore(roundId: number, isCorrect: boolean, timeSpent: number): AnswerResult {
    const result: AnswerResult = {
      roundId,
      isCorrect,
      timeSpent,
      pointsEarned: 0,
      timeBonus: 0,
      comboBonus: 0
    };

    if (!isCorrect) {
      // 答错，重置连击
      this.currentCombo = 0;
      // 记录错误结果以便统计
      this.roundResults.push(result);
      return result;
    }

    // 答对，基础分
    result.pointsEarned = this.config.perCorrect;

    // 更新连击
    this.currentCombo++;

    // 时间奖励
    if (this.config.timeBonusEnabled && timeSpent < TIME_BONUS_CONFIG.maxTime) {
      result.timeBonus = Math.round((TIME_BONUS_CONFIG.maxTime - timeSpent) * TIME_BONUS_CONFIG.bonusPerSecond);
    }

    // 连击奖励
    if (this.config.comboEnabled) {
      const comboConfig = this.getComboMultiplier(this.currentCombo);
      if (comboConfig > 1) {
        // 计算连击加成：基础分 * (系数-1) 作为额外奖励
        result.comboBonus = Math.round(this.config.perCorrect * (comboConfig - 1));
      }
    }

    // 更新总分
    this.totalScore += result.pointsEarned + result.timeBonus + result.comboBonus;
    result.pointsEarned += result.timeBonus + result.comboBonus;

    // 记录结果
    this.roundResults.push(result);

    return result;
  }

  /**
   * 获取连击乘数
   */
  private getComboMultiplier(combo: number): number {
    let multiplier = 1.0;
    for (const config of this.comboConfigs) {
      if (combo >= config.threshold) {
        multiplier = Math.max(multiplier, config.multiplier);
      }
    }
    return multiplier;
  }

  /**
   * 获取连击奖励描述
   */
  getComboDescription(combo: number): string {
    if (combo < 2) return '';
    if (combo >= 10) return `${combo}连击！获得3倍连击加成！`;
    if (combo >= 5) return `${combo}连击！获得2倍连击加成！`;
    if (combo >= 3) return `${combo}连击！获得1.5倍连击加成！`;
    return `${combo}连击！获得1.2倍连击加成！`;
  }

  /**
   * 计算总得分
   */
  calculateTotal(): number {
    return this.totalScore;
  }

  /**
   * 获取正确率
   */
  getAccuracy(): number {
    if (this.roundResults.length === 0) return 0;
    const correctCount = this.roundResults.filter(r => r.isCorrect).length;
    return Math.round((correctCount / this.roundResults.length) * 100);
  }

  /**
   * 获取最大连击
   */
  getMaxCombo(): number {
    let maxCombo = 0;
    let currentCombo = 0;
    for (const result of this.roundResults) {
      if (result.isCorrect) {
        currentCombo++;
        maxCombo = Math.max(maxCombo, currentCombo);
      } else {
        currentCombo = 0;
      }
    }
    return maxCombo;
  }

  /**
   * 获取平均答题时间
   */
  getAverageTime(): number {
    if (this.roundResults.length === 0) return 0;
    const totalTime = this.roundResults.reduce((sum, r) => sum + r.timeSpent, 0);
    return Math.round(totalTime / this.roundResults.length);
  }

  /**
   * 获取当前连击数
   */
  getCurrentCombo(): number {
    return this.currentCombo;
  }

  /**
   * 获取总答题数
   */
  getTotalCount(): number {
    return this.roundResults.length;
  }

  /**
   * 获取正确答题数
   */
  getCorrectCount(): number {
    return this.roundResults.filter(r => r.isCorrect).length;
  }

  /**
   * 获取所有轮次结果
   */
  getRoundResults(): AnswerResult[] {
    return [...this.roundResults];
  }

  /**
   * 重置引擎
   */
  reset(): void {
    this.currentCombo = 0;
    this.totalScore = 0;
    this.roundResults = [];
  }

  /**
   * 保存历史成绩
   * @param mode 游戏模式
   */
  saveRecord(mode: string): ScoreRecord {
    const record: ScoreRecord = {
      date: new Date().toISOString(),
      mode,
      totalScore: this.totalScore,
      correctCount: this.getCorrectCount(),
      totalCount: this.getTotalCount(),
      accuracy: this.getAccuracy(),
      maxCombo: this.getMaxCombo(),
      averageTime: this.getAverageTime()
    };
    this.historicalRecords.push(record);
    return record;
  }

  /**
   * 获取历史成绩
   */
  getHistoricalRecords(): ScoreRecord[] {
    return [...this.historicalRecords];
  }

  /**
   * 获取排行榜（按总分排序）
   */
  getLeaderboard(limit: number = 10): ScoreRecord[] {
    return [...this.historicalRecords]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);
  }

  /**
   * 获取某模式的历史成绩
   */
  getRecordsByMode(mode: string): ScoreRecord[] {
    return this.historicalRecords.filter(r => r.mode === mode);
  }

  /**
   * 设置分数配置
   */
  setScoreConfig(config: Partial<ScoreConfig>): void {
    if (config.perCorrect !== undefined) {
      this.config.perCorrect = config.perCorrect;
    }
    if (config.timeBonusEnabled !== undefined) {
      this.config.timeBonusEnabled = config.timeBonusEnabled;
    }
    if (config.comboEnabled !== undefined) {
      this.config.comboEnabled = config.comboEnabled;
    }
  }

  /**
   * 获取分数配置
   */
  getScoreConfig(): ScoreConfig {
    return { ...this.config };
  }

  /**
   * 获取统计摘要
   */
  getSummary(): {
    totalScore: number;
    totalCount: number;
    correctCount: number;
    accuracy: number;
    maxCombo: number;
    averageTime: number;
  } {
    return {
      totalScore: this.totalScore,
      totalCount: this.getTotalCount(),
      correctCount: this.getCorrectCount(),
      accuracy: this.getAccuracy(),
      maxCombo: this.getMaxCombo(),
      averageTime: this.getAverageTime()
    };
  }
}

// 导出默认实例
export const scoreEngine = new ScoreEngine();
