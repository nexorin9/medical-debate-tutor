import { Scenario, ScenarioOption } from './scenario-generator';
import { QualityRule } from '../types/rule';

/**
 * 辩论轮次状态
 */
export enum DebateRoundState {
  READY = 'READY',           // 就绪
  PRESENTING = 'PRESENTING', // 展示中
  ANSWERING = 'ANSWERING',   // 待回答
  EVALUATING = 'EVALUATING', // 评判中
  FEEDBACK = 'FEEDBACK',     // 反馈中
  COMPLETED = 'COMPLETED'    // 已完成
}

/**
 * 单个辩论轮次
 */
export interface Round {
  roundId: number;
  scenario: Scenario;
  state: DebateRoundState;
  startTime: Date;
  endTime?: Date;
  userChoice?: string;
  isCorrect?: boolean;
  timeSpent?: number;  // 耗时（秒）
  pointsEarned?: number; // 获得的分数
}

/**
 * 辩论模式
 */
export type DebateMode = 'DEBATE' | 'LEARNING' | 'CHALLENGE';

/**
 * 辩论结果
 */
export interface DebateResult {
  totalRounds: number;
  correctAnswers: number;
  totalScore: number;
  accuracy: number;
  averageTime: number;
  maxCombo: number;
  rounds: Round[];
}

/**
 * 辩论引擎
 * 管理辩论场景的轮次逻辑
 */
export class DebateEngine {
  private rounds: Round[] = [];
  private currentRoundIndex: number = 0;
  private mode: DebateMode = 'DEBATE';
  private scenarioQueue: Scenario[] = [];
  private scorePerCorrect: number = 100;
  private timeBonusEnabled: boolean = true;
  private comboEnabled: boolean = true;

  /**
   * 初始化辩论引擎
   */
  constructor(mode: DebateMode = 'DEBATE') {
    this.mode = mode;
    this.rounds = [];
    this.currentRoundIndex = 0;
  }

  /**
   * 设置场景队列
   */
  setScenarioQueue(scenarios: Scenario[]): void {
    this.scenarioQueue = [...scenarios];
    this.rounds = [];
    this.currentRoundIndex = 0;
  }

  /**
   * 添加单个场景
   */
  addScenario(scenario: Scenario): void {
    this.scenarioQueue.push(scenario);
  }

  /**
   * 开始辩论
   */
  startDebate(): Round | null {
    if (this.scenarioQueue.length === 0) {
      return null;
    }

    this.currentRoundIndex = 0;
    return this.createRound(this.currentRoundIndex);
  }

  /**
   * 创建轮次
   */
  private createRound(index: number): Round | null {
    if (index >= this.scenarioQueue.length) {
      return null;
    }

    const scenario = this.scenarioQueue[index];
    const round: Round = {
      roundId: index + 1,
      scenario,
      state: DebateRoundState.READY,
      startTime: new Date()
    };

    this.rounds.push(round);
    return round;
  }

  /**
   * 获取当前轮次
   */
  getCurrentRound(): Round | null {
    if (this.currentRoundIndex >= this.rounds.length) {
      return null;
    }
    return this.rounds[this.currentRoundIndex];
  }

  /**
   * 进入展示阶段
   */
  showScenario(): Round | null {
    const round = this.getCurrentRound();
    if (!round) return null;

    round.state = DebateRoundState.PRESENTING;
    return round;
  }

  /**
   * 进入答题阶段
   */
  enableAnswering(): Round | null {
    const round = this.getCurrentRound();
    if (!round) return null;

    round.state = DebateRoundState.ANSWERING;
    return round;
  }

  /**
   * 生成选项
   * @param correct 是否生成正确答案选项
   */
  generateOptions(correct: boolean = true): ScenarioOption[] {
    const round = this.getCurrentRound();
    if (!round) return [];

    const options = [...round.scenario.options];

    if (correct) {
      // 确保正确答案在选项中
      const hasCorrect = options.some(o => o.isCorrect);
      if (!hasCorrect) {
        // 添加正确答案选项
        options.push({
          id: 'CORRECT',
          text: '该病历存在质量问题，需要整改',
          isCorrect: true,
          explanation: round.scenario.explanation
        });
      }
    }

    return this.shuffleOptions(options);
  }

  /**
   * 打乱选项顺序
   */
  private shuffleOptions(options: ScenarioOption[]): ScenarioOption[] {
    const shuffled = [...options];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * 评估用户选择
   */
  evaluateChoice(choiceId: string): { isCorrect: boolean; correctAnswer: string; explanation: string; points: number } | null {
    const round = this.getCurrentRound();
    if (!round) return null;

    round.state = DebateRoundState.EVALUATING;
    round.userChoice = choiceId;

    const selectedOption = round.scenario.options.find(o => o.id === choiceId);
    const correctOption = round.scenario.options.find(o => o.isCorrect);

    if (!selectedOption || !correctOption) {
      return null;
    }

    const isCorrect = selectedOption.isCorrect;
    round.isCorrect = isCorrect;
    round.endTime = new Date();
    round.timeSpent = Math.round((round.endTime.getTime() - round.startTime.getTime()) / 1000);

    // 计算得分
    let points = 0;
    if (isCorrect) {
      points = this.scorePerCorrect;
      // 时间奖励（如果启用）
      if (this.timeBonusEnabled && round.timeSpent < 30) {
        const timeBonus = Math.round((30 - round.timeSpent) * 2);
        points += timeBonus;
      }
    }
    round.pointsEarned = points;

    return {
      isCorrect,
      correctAnswer: correctOption.text,
      explanation: selectedOption.explanation,
      points
    };
  }

  /**
   * 进入反馈阶段
   */
  showFeedback(): Round | null {
    const round = this.getCurrentRound();
    if (!round) return null;

    round.state = DebateRoundState.FEEDBACK;
    return round;
  }

  /**
   * 进入下一轮
   */
  nextRound(): Round | null {
    this.currentRoundIndex++;
    return this.createRound(this.currentRoundIndex);
  }

  /**
   * 检查辩论是否完成
   */
  isDebateComplete(): boolean {
    return this.currentRoundIndex >= this.scenarioQueue.length;
  }

  /**
   * 获取辩论结果
   */
  getResult(): DebateResult | null {
    if (this.rounds.length === 0) return null;

    const correctAnswers = this.rounds.filter(r => r.isCorrect).length;
    const totalScore = this.rounds.reduce((sum, r) => sum + (r.pointsEarned || 0), 0);
    const totalTime = this.rounds.reduce((sum, r) => sum + (r.timeSpent || 0), 0);

    // 计算最大连击
    let maxCombo = 0;
    let currentCombo = 0;
    for (const round of this.rounds) {
      if (round.isCorrect) {
        currentCombo++;
        maxCombo = Math.max(maxCombo, currentCombo);
      } else {
        currentCombo = 0;
      }
    }

    return {
      totalRounds: this.rounds.length,
      correctAnswers,
      totalScore,
      accuracy: Math.round((correctAnswers / this.rounds.length) * 100),
      averageTime: Math.round(totalTime / this.rounds.length),
      maxCombo,
      rounds: this.rounds
    };
  }

  /**
   * 获取剩余题目数
   */
  getRemainingCount(): number {
    return Math.max(0, this.scenarioQueue.length - this.currentRoundIndex);
  }

  /**
   * 获取当前轮次号
   */
  getCurrentRoundNumber(): number {
    return this.currentRoundIndex + 1;
  }

  /**
   * 获取总题数
   */
  getTotalRounds(): number {
    return this.scenarioQueue.length;
  }

  /**
   * 获取已完成的轮次
   */
  getCompletedRounds(): number {
    return this.rounds.filter(r => r.state === DebateRoundState.COMPLETED || r.state === DebateRoundState.FEEDBACK).length;
  }

  /**
   * 重置辩论引擎
   */
  reset(): void {
    this.rounds = [];
    this.currentRoundIndex = 0;
    this.scenarioQueue = [];
  }

  /**
   * 设置分数配置
   */
  setScoreConfig(config: { perCorrect?: number; timeBonusEnabled?: boolean; comboEnabled?: boolean }): void {
    if (config.perCorrect !== undefined) {
      this.scorePerCorrect = config.perCorrect;
    }
    if (config.timeBonusEnabled !== undefined) {
      this.timeBonusEnabled = config.timeBonusEnabled;
    }
    if (config.comboEnabled !== undefined) {
      this.comboEnabled = config.comboEnabled;
    }
  }

  /**
   * 获取辩论模式
   */
  getMode(): DebateMode {
    return this.mode;
  }
}

export const debateEngine = new DebateEngine();
