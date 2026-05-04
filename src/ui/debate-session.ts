import chalk from 'chalk';
import inquirer, { Question } from 'inquirer';
import { DebateEngine, DebateRoundState, DebateMode, DebateResult } from '../engine/debate-engine';
import { Scenario, ScenarioOption } from '../engine/scenario-generator';
import { ScoreEngine } from '../engine/score-engine';

/**
 * 辩论会话状态
 */
export interface DebateSessionState {
  isActive: boolean;
  currentScenario: Scenario | null;
  options: ScenarioOption[];
  userAnswer: string | null;
  isCorrect: boolean | null;
  score: number;
  combo: number;
  roundNumber: number;
  totalRounds: number;
  timeRemaining: number;
  timeSpent: number;
}

/**
 * 辩论会话反馈
 */
export interface DebateFeedback {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  points: number;
  timeBonus: number;
  comboBonus: number;
  comboDescription: string;
}

/**
 * 辩论会话类
 * 管理辩论模式的交互流程
 */
export class DebateSession {
  private engine: DebateEngine;
  private scoreEngine: ScoreEngine;
  private state: DebateSessionState;
  private timeLimit: number;
  private soundEnabled: boolean;
  private timerInterval: NodeJS.Timeout | null = null;

  constructor(mode: DebateMode = 'DEBATE', timeLimit: number = 30, soundEnabled: boolean = true) {
    this.engine = new DebateEngine(mode);
    this.scoreEngine = new ScoreEngine();
    this.timeLimit = timeLimit;
    this.soundEnabled = soundEnabled;
    this.state = this.initState();
  }

  /**
   * 初始化状态
   */
  private initState(): DebateSessionState {
    return {
      isActive: false,
      currentScenario: null,
      options: [],
      userAnswer: null,
      isCorrect: null,
      score: 0,
      combo: 0,
      roundNumber: 0,
      totalRounds: 0,
      timeRemaining: this.timeLimit,
      timeSpent: 0
    };
  }

  /**
   * 设置场景队列
   */
  setScenarios(scenarios: Scenario[]): void {
    this.engine.setScenarioQueue(scenarios);
    this.state.totalRounds = scenarios.length;
    this.state.roundNumber = 0;
    this.state.score = 0;
    this.state.combo = 0;
  }

  /**
   * 开始辩论会话
   */
  async startSession(): Promise<void> {
    this.state.isActive = true;
    const firstRound = this.engine.startDebate();
    if (!firstRound) {
      console.log(chalk.red('无可用场景，辩论结束'));
      return;
    }
    await this.nextRound();
  }

  /**
   * 进入下一轮
   */
  async nextRound(): Promise<void> {
    this.resetTimer();
    this.state.roundNumber++;
    this.state.userAnswer = null;
    this.state.isCorrect = null;

    const round = this.engine.nextRound();
    if (!round || this.engine.isDebateComplete()) {
      await this.showResult();
      return;
    }

    this.state.currentScenario = round.scenario as Scenario;
    this.engine.showScenario();
    this.engine.enableAnswering();

    // 生成选项
    this.state.options = this.engine.generateOptions(true);
    this.state.timeRemaining = this.timeLimit;
    this.state.timeSpent = 0;

    // 展示场景
    await this.showScenario();
  }

  /**
   * 展示场景（缺陷病历）
   */
  async showScenario(): Promise<void> {
    console.clear();
    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║                    📋 病历质控辩论                          ║
╠══════════════════════════════════════════════════════════════╣
║  轮次：${String(this.state.roundNumber).padStart(2, ' ')}/${String(this.state.totalRounds).padStart(2, ' ')}          得分：${String(this.state.score).padStart(4, ' ')}          连击：${String(this.state.combo).padStart(2, ' ')}    ║
╚══════════════════════════════════════════════════════════════╝
    `));

    if (this.state.currentScenario) {
      const scenario = this.state.currentScenario;

      // 场景标题
      console.log(chalk.yellow(`【${scenario.metadata.title}】`));
      console.log(chalk.gray(`难度：${scenario.metadata.difficulty}  |  规则：${scenario.metadata.ruleId}`));
      console.log();

      // 显示缺陷病历
      console.log(chalk.red('━'.repeat(60)));
      console.log(chalk.red('缺陷病历：'));
      console.log(chalk.red('━'.repeat(60)));
      console.log(chalk.white(scenario.defectRecord));
      console.log(chalk.red('━'.repeat(60)));
      console.log();

      // 显示选项
      console.log(chalk.cyan('请判断该病历是否存在质量问题：'));
      console.log();
    }
  }

  /**
   * 显示选项并获取用户选择
   */
  async promptUserChoice(): Promise<string | null> {
    this.startTimer();

    const choices = this.state.options.map((option, index) => ({
      name: `${option.id}. ${option.text}`,
      value: option.id
    }));

    const questions: Question[] = [
      {
        type: 'list',
        name: 'choice',
        message: chalk.cyan('您的选择：'),
        choices: choices
      }
    ];

    try {
      const answers = await inquirer.prompt(questions) as { choice: string };
      return answers.choice;
    } catch {
      return null;
    }
  }

  /**
   * 评估用户选择
   */
  async evaluateChoice(choiceId: string): Promise<DebateFeedback | null> {
    this.resetTimer();
    this.state.userAnswer = choiceId;

    const result = this.engine.evaluateChoice(choiceId);
    if (!result) return null;

    this.state.isCorrect = result.isCorrect;

    // 更新评分引擎
    const scoreResult = this.scoreEngine.calculateScore(
      this.state.roundNumber,
      result.isCorrect,
      this.engine.getCurrentRound()?.timeSpent || 0
    );

    // 更新连击
    if (result.isCorrect) {
      this.state.combo = this.scoreEngine.getCurrentCombo();
      this.state.score = this.scoreEngine.calculateTotal();
    } else {
      this.state.combo = 0;
    }

    const feedback: DebateFeedback = {
      isCorrect: result.isCorrect,
      correctAnswer: result.correctAnswer,
      explanation: result.explanation,
      points: result.points,
      timeBonus: scoreResult.timeBonus,
      comboBonus: scoreResult.comboBonus,
      comboDescription: this.scoreEngine.getComboDescription(this.state.combo)
    };

    // 显示反馈
    await this.showFeedback(feedback);

    return feedback;
  }

  /**
   * 显示反馈
   */
  async showFeedback(feedback: DebateFeedback): Promise<void> {
    console.clear();

    if (feedback.isCorrect) {
      console.log(chalk.green(`
╔══════════════════════════════════════════════════════════════╗
║                    ✅ 回答正确！                             ║
╚══════════════════════════════════════════════════════════════╝
      `));
      this.playSound('correct');
    } else {
      console.log(chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    ❌ 回答错误！                             ║
╚══════════════════════════════════════════════════════════════╝
      `));
      this.playSound('incorrect');
    }

    console.log();
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【规则解析】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(feedback.explanation));
    console.log();

    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【正确答案】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green(feedback.correctAnswer));
    console.log();

    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【得分详情】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(`基础得分：+100`));
    if (feedback.timeBonus > 0) {
      console.log(chalk.green(`时间奖励：+${feedback.timeBonus}`));
    }
    if (feedback.comboBonus > 0) {
      console.log(chalk.green(`连击加成：+${feedback.comboBonus}`));
      console.log(chalk.magenta(feedback.comboDescription));
    }
    console.log(chalk.yellow(`本题得分：+${feedback.points}`));
    console.log();

    // 显示当前统计
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【当前进度】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(`轮次：${this.state.roundNumber}/${this.state.totalRounds}`));
    console.log(chalk.white(`累计得分：${this.state.score}`));
    console.log(chalk.white(`当前连击：${this.state.combo}`));
    console.log(chalk.white(`最大连击：${this.scoreEngine.getMaxCombo()}`));
    console.log(chalk.white(`正确率：${this.scoreEngine.getAccuracy()}%`));

    if (this.state.combo >= 5) {
      console.log(chalk.magenta(`
    ╔═══════════════════════════════════════╗
    ║         🔥🔥🔥 火力全开！ 🔥🔥🔥        ║
    ╚═══════════════════════════════════════╝
      `));
    }

    console.log();
  }

  /**
   * 显示辩论结果
   */
  async showResult(): Promise<void> {
    this.state.isActive = false;
    this.resetTimer();

    const result = this.engine.getResult();
    if (!result) {
      console.log(chalk.red('无辩论结果'));
      return;
    }

    console.clear();
    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║                    🎉 辩论结束！                            ║
╚══════════════════════════════════════════════════════════════╝
    `));

    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【最终成绩】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(`总题数：${result.totalRounds}`));
    console.log(chalk.green(`正确数：${result.correctAnswers}`));
    console.log(chalk.yellow(`总得分：${result.totalScore}`));
    console.log(chalk.white(`正确率：${result.accuracy}%`));
    console.log(chalk.white(`平均用时：${result.averageTime}秒`));
    console.log(chalk.magenta(`最大连击：${result.maxCombo}`));
    console.log();

    // 评级
    const rating = this.getRating(result.accuracy);
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【综合评级】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green(`
    ╔═══════════════════════════════════════╗
    ║            ${rating}              ║
    ╚═══════════════════════════════════════╝
    `));

    // 保存成绩
    this.scoreEngine.saveRecord(this.engine.getMode());

    // 询问是否继续
    const questions: Question[] = [
      {
        type: 'list',
        name: 'continue',
        message: '选择操作：',
        choices: [
          { name: '🔄 再来一轮', value: 'RETRY' },
          { name: '📊 查看排行榜', value: 'RANKING' },
          { name: '🏠 返回主菜单', value: 'MENU' }
        ]
      }
    ];

    const answers = await inquirer.prompt(questions) as { continue: string };
    this.handleResultAction(answers.continue);
  }

  /**
   * 根据正确率获取评级
   */
  private getRating(accuracy: number): string {
    if (accuracy >= 90) return '🏆 精通大师';
    if (accuracy >= 80) return '🥇 优秀';
    if (accuracy >= 70) return '🥈 良好';
    if (accuracy >= 60) return '🥉 及格';
    return '📚 继续努力';
  }

  /**
   * 处理结果页操作
   */
  private handleResultAction(action: string): void {
    switch (action) {
      case 'RETRY':
        this.reset();
        break;
      case 'RANKING':
        this.showLeaderboard();
        break;
      case 'MENU':
        // 返回主菜单，由调用者处理
        break;
    }
  }

  /**
   * 显示排行榜
   */
  private showLeaderboard(): void {
    console.clear();
    const leaderboard = this.scoreEngine.getLeaderboard(10);

    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║                    📊 排行榜                                ║
╠══════════════════════════════════════════════════════════════╣
║  排名  │    日期    │   模式   │    分数    │   正确率   │   最大连击    ║
╠══════════════════════════════════════════════════════════════╣
    `));

    if (leaderboard.length === 0) {
      console.log(chalk.gray('暂无排行数据'));
    } else {
      leaderboard.forEach((record, index) => {
        const date = new Date(record.date).toLocaleDateString('zh-CN');
        console.log(
          chalk.white(
            `  ${String(index + 1).padStart(2, ' ')}   │ ${date}  │ ${record.mode.padStart(8)} │ ${String(record.totalScore).padStart(6)} │ ${String(record.accuracy).padStart(4)}% │ ${String(record.maxCombo).padStart(4)}`
          )
        );
      });
    }

    console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════╝'));
  }

  /**
   * 启动计时器
   */
  private startTimer(): void {
    this.resetTimer();
    this.state.timeRemaining = this.timeLimit;
    this.state.timeSpent = 0;

    this.timerInterval = setInterval(() => {
      this.state.timeRemaining--;
      this.state.timeSpent++;

      if (this.state.timeRemaining <= 0) {
        this.resetTimer();
        this.onTimeout();
      }
    }, 1000);
  }

  /**
   * 重置计时器
   */
  private resetTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * 超时处理
   */
  private onTimeout(): void {
    console.log(chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    ⏰ 时间到！                              ║
╚══════════════════════════════════════════════════════════════╝
    `));
  }

  /**
   * 播放音效（预留接口）
   */
  private playSound(type: 'correct' | 'incorrect' | 'combo'): void {
    if (!this.soundEnabled) return;
    // 预留音效接口，实际音效需要额外的音频库支持
    // 目前通过控制台输出模拟
  }

  /**
   * 获取辩论结果
   */
  getResult(): DebateResult | null {
    return this.engine.getResult();
  }

  /**
   * 获取状态
   */
  getState(): DebateSessionState {
    return { ...this.state };
  }

  /**
   * 重置会话
   */
  reset(): void {
    this.resetTimer();
    this.engine.reset();
    this.scoreEngine.reset();
    this.state = this.initState();
  }

  /**
   * 设置时间限制
   */
  setTimeLimit(limit: number): void {
    this.timeLimit = limit;
    this.state.timeRemaining = limit;
  }

  /**
   * 设置音效开关
   */
  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  /**
   * 获取辩论引擎
   */
  getEngine(): DebateEngine {
    return this.engine;
  }
}

/**
 * 创建辩论会话实例
 */
export const createDebateSession = (
  mode: DebateMode = 'DEBATE',
  timeLimit: number = 30,
  soundEnabled: boolean = true
): DebateSession => {
  return new DebateSession(mode, timeLimit, soundEnabled);
};