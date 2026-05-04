import chalk from 'chalk';
import inquirer, { Question } from 'inquirer';
import { Scenario, ScenarioOption } from '../engine/scenario-generator';
import { DebateEngine, DebateMode } from '../engine/debate-engine';
import { ScoreEngine } from '../engine/score-engine';
import { timeLimitRules } from '../rules/time-limit-rules';
import { mutualExclusionRules } from '../rules/mutual-exclusion-rules';
import { completenessRules } from '../rules/completeness-rules';
import { QualityRule } from '../types/rule';

/**
 * 闯关模式状态
 */
export interface ChallengeState {
  isActive: boolean;
  currentScenario: Scenario | null;
  options: ScenarioOption[];
  userAnswer: string | null;
  isCorrect: boolean | null;
  score: number;
  combo: number;
  roundNumber: number;
  totalRounds: number;
  lives: number;
  maxLives: number;
  stage: number;
  questionsPerStage: number;
  timeRemaining: number;
  timeSpent: number;
  skipPenalties: number;
  timeLimit: number;
}

/**
 * 闯关模式反馈
 */
export interface ChallengeFeedback {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  points: number;
  timeBonus: number;
  comboBonus: number;
  comboDescription: string;
  isTimeout: boolean;
  isSkipped: boolean;
}

/**
 * 闯关阶段结果
 */
export interface StageResult {
  stage: number;
  questionsAnswered: number;
  correctCount: number;
  accuracy: number;
  maxCombo: number;
  score: number;
  passed: boolean;
}

/**
 * 闯关模式结果
 */
export interface ChallengeResult {
  totalStages: number;
  stagesPassed: number;
  totalScore: number;
  totalCorrect: number;
  totalQuestions: number;
  accuracy: number;
  maxCombo: number;
  averageTime: number;
  stageResults: StageResult[];
}

/**
 * 闯关模式类
 * 管理计时闯关模式的交互流程
 */
export class ChallengeMode {
  private engine: DebateEngine;
  private scoreEngine: ScoreEngine;
  private state: ChallengeState;
  private timeLimit: number;
  private questionsPerStage: number;
  private maxLives: number;
  private soundEnabled: boolean;
  private timerInterval: NodeJS.Timeout | null = null;
  private allRules: QualityRule[] = [];
  private stageResults: StageResult[] = [];

  constructor(
    timeLimit: number = 30,
    questionsPerStage: number = 10,
    maxLives: number = 3,
    soundEnabled: boolean = true
  ) {
    this.engine = new DebateEngine('CHALLENGE');
    this.scoreEngine = new ScoreEngine();
    this.timeLimit = timeLimit;
    this.questionsPerStage = questionsPerStage;
    this.maxLives = maxLives;
    this.soundEnabled = soundEnabled;
    this.state = this.initState();
    this.collectRules();
  }

  /**
   * 收集所有规则
   */
  private collectRules(): void {
    this.allRules = [
      ...timeLimitRules,
      ...mutualExclusionRules,
      ...completenessRules
    ];
  }

  /**
   * 初始化状态
   */
  private initState(): ChallengeState {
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
      lives: this.maxLives,
      maxLives: this.maxLives,
      stage: 1,
      questionsPerStage: this.questionsPerStage,
      timeRemaining: this.timeLimit,
      timeSpent: 0,
      skipPenalties: 0,
      timeLimit: this.timeLimit
    };
  }

  /**
   * 随机获取题目
   */
  private getRandomScenarios(count: number): Scenario[] {
    const shuffled = [...this.allRules].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(count, shuffled.length));

    // 使用场景生成器生成场景
    const scenarios: Scenario[] = selected.map(rule => {
      const template = this.getTemplateForRule(rule);
      const scenario = this.engine.addScenario.bind(this.engine);
      // 创建简单场景
      return this.createSimpleScenario(rule);
    });

    return scenarios;
  }

  /**
   * 为规则创建简单场景
   */
  private createSimpleScenario(rule: QualityRule): Scenario {
    const templates: Record<string, string> = {
      'admission-record': `患者姓名：张三，性别：男，年龄：45岁
入院时间：2024-01-15 10:00
科室：内科

主诉：反复咳嗽咳痰3天，加重伴发热1天

入院记录：
患者因"反复咳嗽咳痰3天，加重伴发热1天"入院。入院后完善相关检查，给予抗感染、对症支持治疗。

医师签名：王医生`,
      'rescue-record': `患者姓名：李四，性别：女，年龄：62岁
抢救时间：2024-01-15 14:30
科室：急诊科

抢救记录：
患者于14:30突然出现意识丧失、心脏骤停，立即启动心肺复苏抢救流程。

抢救结束时间：15:10

抢救医师签名：急诊科抢救小组`,
      'death-discussion': `患者姓名：王五，性别：男，年龄：78岁
死亡时间：2024-01-15 08:00
科室：ICU

死亡病例讨论记录：
患者因"慢性阻塞性肺疾病急性加重"入院，住院期间病情进展，于08:00抢救无效死亡。

参与医师：ICU全体医师
讨论时间：2024-01-16 10:00`,
      'surgery-record': `患者姓名：赵六，性别：女，年龄：55岁
手术时间：2024-01-15 09:00
科室：普外科

手术记录：
患者在全麻下行腹腔镜胆囊切除术，手术过程顺利，术中出血约50ml。

手术结束时间：10:30

手术医师签名：普外科主任`,
      'progress-note': `患者姓名：孙七，性别：男，年龄：35岁
入院时间：2024-01-15 08:00
科室：心内科

首次病程记录：
患者因"胸闷心悸3天"入院。入院后完善相关检查。

主治医师查房记录：患者病情稳定，继续当前治疗方案。

值班医师签名：心内科值班医师`,
      'consultation-record': `患者姓名：周八，性别：女，年龄：48岁
会诊时间：2024-01-15 11:00
科室：呼吸科

会诊记录：
因患者病情复杂，请内分泌科会诊。

会诊意见：继续当前治疗方案，定期复查。

会诊医师签名：内分泌科会诊医师
会诊结束时间：2024-01-15 12:00`,
      'default': `患者姓名：患者某，性别：男/女，年龄：XX岁
入院时间：XXXX年XX月XX日 XX:XX
科室：XX科

主诉：XXXXXXXX

入院记录：
患者因"XXXXXXXX"入院。入院后完善相关检查，给予相应治疗。

医师签名：XX医师`
    };

    const defectRecord = templates[rule.id] || templates['default'];
    const correctRecord = defectRecord; // 简化版

    return {
      metadata: {
        id: `CH_${rule.id}_${Date.now()}`,
        title: rule.name,
        description: rule.description,
        category: rule.category,
        ruleId: rule.id,
        difficulty: rule.severity === 'CRITICAL' ? 'HARD' : rule.severity === 'HIGH' ? 'MEDIUM' : 'EASY',
        tags: [rule.category, rule.severity]
      },
      defectRecord,
      correctRecord,
      explanation: rule.description + '\n\n规则详情：' + rule.examples?.join('\n') || '请根据质控规则进行判断',
      options: this.generateOptions(rule)
    };
  }

  /**
   * 获取规则对应模板
   */
  private getTemplateForRule(rule: QualityRule): string {
    return '';
  }

  /**
   * 生成选项
   */
  private generateOptions(rule: QualityRule): ScenarioOption[] {
    return [
      {
        id: 'A',
        text: '该病历存在质量问题，需要整改',
        isCorrect: true,
        explanation: rule.description
      },
      {
        id: 'B',
        text: '该病历书写规范，无问题',
        isCorrect: false,
        explanation: '实际上该病历存在问题，请仔细核对相关规则要求'
      },
      {
        id: 'C',
        text: '该病历有小瑕疵，但不影响使用',
        isCorrect: false,
        explanation: '该病历存在的问题属于严重缺陷，必须整改'
      },
      {
        id: 'D',
        text: '无法判断，需要更多信息',
        isCorrect: false,
        explanation: '根据现有信息已可明确判断存在问题'
      }
    ];
  }

  /**
   * 开始闯关
   */
  async startChallenge(): Promise<void> {
    this.state.isActive = true;
    this.state.lives = this.maxLives;
    this.state.stage = 1;
    this.state.score = 0;
    this.stageResults = [];

    // 预加载第一关题目
    const scenarios = this.getRandomScenarios(this.questionsPerStage);
    this.engine.setScenarioQueue(scenarios);
    this.state.totalRounds = scenarios.length;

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
      // 检查是否过关
      const passed = await this.checkStageCompletion();
      if (passed && this.state.lives > 0) {
        // 进入下一关
        await this.startNextStage();
      } else {
        await this.showResult();
      }
      return;
    }

    this.state.currentScenario = round.scenario as Scenario;
    this.engine.showScenario();
    this.engine.enableAnswering();

    this.state.options = this.engine.generateOptions(true);
    this.state.timeRemaining = this.timeLimit;
    this.state.timeSpent = 0;

    await this.showScenario();
  }

  /**
   * 开始下一关
   */
  async startNextStage(): Promise<void> {
    this.state.stage++;
    this.state.roundNumber = 0;

    // 保存当前关卡结果
    const stageResult: StageResult = {
      stage: this.state.stage - 1,
      questionsAnswered: this.state.totalRounds,
      correctCount: this.scoreEngine.getCorrectCount(),
      accuracy: this.scoreEngine.getAccuracy(),
      maxCombo: this.scoreEngine.getMaxCombo(),
      score: this.state.score,
      passed: true
    };
    this.stageResults.push(stageResult);

    // 显示过关画面
    console.clear();
    console.log(chalk.green(`
╔══════════════════════════════════════════════════════════════╗
║                    🎉 恭喜过关！                             ║
╠══════════════════════════════════════════════════════════════╣
║  第 ${this.state.stage - 1} 关完成！                                             ║
║  得分：${this.state.score}  正确率：${this.scoreEngine.getAccuracy()}%                              ║
║  最大连击：${this.scoreEngine.getMaxCombo()}                                               ║
╚══════════════════════════════════════════════════════════════╝
    `));

    // 加载下一关题目
    const scenarios = this.getRandomScenarios(this.questionsPerStage);
    this.engine.setScenarioQueue(scenarios);
    this.state.totalRounds = scenarios.length;

    const questions: Question[] = [
      {
        type: 'list',
        name: 'continue',
        message: '准备进入下一关：',
        choices: [{ name: '继续挑战', value: 'CONTINUE' }]
      }
    ];
    await inquirer.prompt(questions);

    await this.nextRound();
  }

  /**
   * 检查关卡完成情况
   */
  private async checkStageCompletion(): Promise<boolean> {
    const questionsAnswered = this.engine.getCompletedRounds();
    return questionsAnswered >= this.questionsPerStage;
  }

  /**
   * 展示场景
   */
  async showScenario(): Promise<void> {
    console.clear();
    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║                    ⏱️ 计时闯关                                ║
╠══════════════════════════════════════════════════════════════╣
║  关卡：${String(this.state.stage).padStart(2, ' ')}        题目：${String(this.state.roundNumber).padStart(2, ' ')}/${String(this.state.totalRounds).padStart(2, ' ')}      得分：${String(this.state.score).padStart(4, ' ')}       ║
║  生命：${'❤️'.repeat(this.state.lives)}${'🖤'.repeat(this.maxLives - this.state.lives)}    连击：${String(this.state.combo).padStart(2, ' ')}                                ║
╚══════════════════════════════════════════════════════════════╝
    `));

    if (this.state.currentScenario) {
      const scenario = this.state.currentScenario;

      console.log(chalk.yellow(`【${scenario.metadata.title}】`));
      console.log(chalk.gray(`难度：${scenario.metadata.difficulty}  |  规则：${scenario.metadata.ruleId}`));
      console.log();

      console.log(chalk.red('━'.repeat(60)));
      console.log(chalk.red('病历内容：'));
      console.log(chalk.red('━'.repeat(60)));
      console.log(chalk.white(scenario.defectRecord));
      console.log(chalk.red('━'.repeat(60)));
      console.log();

      console.log(chalk.cyan('请判断该病历是否存在质量问题：'));
      console.log();
    }
  }

  /**
   * 显示选项并获取用户选择
   */
  async promptUserChoice(): Promise<string | null> {
    this.startTimer();

    const choices = [
      ...this.state.options.map((option, index) => ({
        name: `${option.id}. ${option.text}`,
        value: option.id
      })),
      { name: '⏭️ 跳过此题（-50分）', value: 'SKIP' }
    ];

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
  async evaluateChoice(choiceId: string): Promise<ChallengeFeedback | null> {
    this.resetTimer();
    this.state.userAnswer = choiceId;

    // 跳过处理
    if (choiceId === 'SKIP') {
      return this.handleSkip();
    }

    const result = this.engine.evaluateChoice(choiceId);
    if (!result) return null;

    this.state.isCorrect = result.isCorrect;

    const scoreResult = this.scoreEngine.calculateScore(
      this.state.roundNumber,
      result.isCorrect,
      this.engine.getCurrentRound()?.timeSpent || 0
    );

    if (result.isCorrect) {
      this.state.combo = this.scoreEngine.getCurrentCombo();
      this.state.score = this.scoreEngine.calculateTotal();
    } else {
      this.state.combo = 0;
      this.state.lives--;
    }

    const feedback: ChallengeFeedback = {
      isCorrect: result.isCorrect,
      correctAnswer: result.correctAnswer,
      explanation: result.explanation,
      points: result.points,
      timeBonus: scoreResult.timeBonus,
      comboBonus: scoreResult.comboBonus,
      comboDescription: this.scoreEngine.getComboDescription(this.state.combo),
      isTimeout: false,
      isSkipped: false
    };

    await this.showFeedback(feedback);
    return feedback;
  }

  /**
   * 处理跳过
   */
  private handleSkip(): ChallengeFeedback {
    this.state.skipPenalties += 50;
    this.state.lives--;
    this.state.combo = 0;

    const feedback: ChallengeFeedback = {
      isCorrect: false,
      correctAnswer: '该病历存在质量问题，需要整改',
      explanation: '您选择了跳过此题',
      points: -50,
      timeBonus: 0,
      comboBonus: 0,
      comboDescription: '',
      isTimeout: false,
      isSkipped: true
    };

    this.showSkipFeedback(feedback);
    return feedback;
  }

  /**
   * 显示跳过反馈
   */
  private async showSkipFeedback(feedback: ChallengeFeedback): Promise<void> {
    console.clear();
    console.log(chalk.yellow(`
╔══════════════════════════════════════════════════════════════╗
║                    ⏭️ 跳过此题                             ║
╚══════════════════════════════════════════════════════════════╝
    `));

    console.log();
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【正确答案】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green(feedback.correctAnswer));
    console.log();
    console.log(chalk.yellow(`扣除分数：-50`));
    console.log(chalk.red(`剩余生命：${this.state.lives}`));
    console.log();

    if (this.state.lives <= 0) {
      console.log(chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    💀 游戏结束！                             ║
╚══════════════════════════════════════════════════════════════╝
      `));
    }
  }

  /**
   * 显示反馈
   */
  async showFeedback(feedback: ChallengeFeedback): Promise<void> {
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

    if (!feedback.isCorrect) {
      console.log(chalk.red(`剩余生命：${this.state.lives}`));
      console.log();
    }

    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【当前进度】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(`关卡：${this.state.stage}`));
    console.log(chalk.white(`题目：${this.state.roundNumber}/${this.state.totalRounds}`));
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
   * 显示闯关结果
   */
  async showResult(): Promise<void> {
    this.state.isActive = false;
    this.resetTimer();

    // 保存最后一关结果
    const finalStageResult: StageResult = {
      stage: this.state.stage,
      questionsAnswered: this.engine.getCompletedRounds(),
      correctCount: this.scoreEngine.getCorrectCount(),
      accuracy: this.scoreEngine.getAccuracy(),
      maxCombo: this.scoreEngine.getMaxCombo(),
      score: this.state.score,
      passed: this.state.lives > 0
    };
    this.stageResults.push(finalStageResult);

    const passed = this.state.lives > 0;
    const totalCorrect = this.stageResults.reduce((sum, r) => sum + r.correctCount, 0);
    const totalQuestions = this.stageResults.reduce((sum, r) => sum + r.questionsAnswered, 0);

    console.clear();
    console.log(passed ? chalk.green(`
╔══════════════════════════════════════════════════════════════╗
║                    🎉 闯关成功！                            ║
╚══════════════════════════════════════════════════════════════╝
    `) : chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    💀 游戏结束                              ║
╚══════════════════════════════════════════════════════════════╝
    `));

    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【闯关总结】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(`通关关卡：${this.state.stage} 关`));
    console.log(chalk.green(`总正确数：${totalCorrect}`));
    console.log(chalk.yellow(`总得分：${this.state.score}`));
    console.log(chalk.white(`总正确率：${totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0}%`));
    console.log(chalk.white(`最大连击：${this.scoreEngine.getMaxCombo()}`));
    console.log(chalk.white(`跳过扣分：-${this.state.skipPenalties}`));
    console.log();

    // 显示各关卡结果
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【各关卡成绩】'));
    console.log(chalk.cyan('━'.repeat(60)));
    this.stageResults.forEach((result, index) => {
      const status = result.passed ? '✅' : '❌';
      console.log(
        chalk.white(
          `  第${String(result.stage).padStart(2, ' ')}关  ${status}  正确：${String(result.correctCount).padStart(2, ' ')}/${String(result.questionsAnswered).padStart(2, ' ')}  正确率：${String(result.accuracy).padStart(3, ' ')}%  最大连击：${String(result.maxCombo).padStart(2, ' ')}`
        )
      );
    });
    console.log();

    // 评级
    const rating = this.getRating(totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0);
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【综合评级】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green(`
    ╔═══════════════════════════════════════╗
    ║            ${rating}              ║
    ╚═══════════════════════════════════════╝
    `));

    // 保存成绩
    this.scoreEngine.saveRecord('CHALLENGE');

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

      // 紧迫感提示（最后10秒）
      if (this.state.timeRemaining <= 10 && this.state.timeRemaining > 0) {
        // 可以添加闪烁效果
      }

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
  private async onTimeout(): Promise<void> {
    console.clear();
    console.log(chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    ⏰ 时间到！                              ║
╚══════════════════════════════════════════════════════════════╝
    `));

    this.state.lives--;
    this.state.combo = 0;

    if (this.state.currentScenario) {
      const correctOption = this.state.currentScenario.options.find(o => o.isCorrect);
      console.log(chalk.cyan('━'.repeat(60)));
      console.log(chalk.yellow('【正确答案】'));
      console.log(chalk.cyan('━'.repeat(60)));
      console.log(chalk.green(correctOption?.text || '该病历存在质量问题，需要整改'));
      console.log();
      console.log(chalk.red(`剩余生命：${this.state.lives}`));
      console.log();
    }

    if (this.state.lives <= 0) {
      console.log(chalk.red(`
╔══════════════════════════════════════════════════════════════╗
║                    💀 游戏结束！                            ║
╚══════════════════════════════════════════════════════════════╝
      `));
      await this.showResult();
    }
  }

  /**
   * 播放音效（预留接口）
   */
  private playSound(type: 'correct' | 'incorrect' | 'combo'): void {
    if (!this.soundEnabled) return;
    // 预留音效接口
  }

  /**
   * 获取状态
   */
  getState(): ChallengeState {
    return { ...this.state };
  }

  /**
   * 重置闯关
   */
  reset(): void {
    this.resetTimer();
    this.engine.reset();
    this.scoreEngine.reset();
    this.state = this.initState();
    this.stageResults = [];
  }

  /**
   * 设置时间限制
   */
  setTimeLimit(limit: number): void {
    this.timeLimit = limit;
    this.state.timeLimit = limit;
  }

  /**
   * 设置音效开关
   */
  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  /**
   * 获取闯关引擎
   */
  getEngine(): DebateEngine {
    return this.engine;
  }
}

/**
 * 创建闯关模式实例
 */
export const createChallengeMode = (
  timeLimit: number = 30,
  questionsPerStage: number = 10,
  maxLives: number = 3,
  soundEnabled: boolean = true
): ChallengeMode => {
  return new ChallengeMode(timeLimit, questionsPerStage, maxLives, soundEnabled);
};