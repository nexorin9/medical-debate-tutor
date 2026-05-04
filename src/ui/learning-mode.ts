import inquirer, { Question } from 'inquirer';
import chalk from 'chalk';
import { timeLimitRules } from '../rules/time-limit-rules';
import { mutualExclusionRules } from '../rules/mutual-exclusion-rules';
import { completenessRules } from '../rules/completeness-rules';
import { QualityRule, RuleCategory } from '../types';

/**
 * 学习模式状态
 */
export interface LearningState {
  currentRule: QualityRule | null;
  currentCategory: RuleCategory | null;
  notes: string[];
  progress: {
    totalViewed: number;
    byCategory: Record<string, number>;
  };
}

/**
 * 学习记录条目
 */
export interface LearningRecord {
  ruleId: string;
  viewedAt: number;
  notes: string;
}

/**
 * 学习模式类
 * 提供规则详解和案例分析学习功能
 */
export class LearningMode {
  private state: LearningState;
  private records: LearningRecord[];

  constructor() {
    this.state = this.initState();
    this.records = [];
  }

  /**
   * 初始化状态
   */
  private initState(): LearningState {
    return {
      currentRule: null,
      currentCategory: null,
      notes: [],
      progress: {
        totalViewed: 0,
        byCategory: {}
      }
    };
  }

  /**
   * 显示学习模式主界面
   */
  async showMenu(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    📚 学习模式                              ║
╠══════════════════════════════════════════════════════════════╣
║  选择规则分类进行学习                                        ║
╚══════════════════════════════════════════════════════════════╝
    `);
  }

  /**
   * 获取规则分类列表
   */
  getCategories(): Array<{ name: string; value: RuleCategory }> {
    return [
      { name: '⏱️ 时限类规则', value: RuleCategory.TIME_LIMIT },
      { name: '🚫 互斥类规则', value: RuleCategory.MUTUAL_EXCLUSION },
      { name: '📋 完整性类规则', value: RuleCategory.COMPLETENESS }
    ];
  }

  /**
   * 显示规则分类浏览
   */
  async browseByCategory(): Promise<RuleCategory | null> {
    this.showMenu();

    const questions: Question[] = [
      {
        type: 'list',
        name: 'category',
        message: '选择规则分类：',
        choices: [...this.getCategories(), { name: '📊 查看进度', value: 'VIEW_PROGRESS' }, { name: '📝 我的笔记', value: 'VIEW_NOTES' }, { name: '🏠 返回主菜单', value: 'BACK' }]
      }
    ];

    const answers = await inquirer.prompt(questions) as { category: string };

    if (answers.category === 'BACK' || answers.category === 'VIEW_PROGRESS' || answers.category === 'VIEW_NOTES') {
      return null;
    }

    return answers.category as RuleCategory;
  }

  /**
   * 获取指定分类的规则列表
   */
  getRulesByCategory(category: RuleCategory): QualityRule[] {
    switch (category) {
      case RuleCategory.TIME_LIMIT:
        return timeLimitRules;
      case RuleCategory.MUTUAL_EXCLUSION:
        return mutualExclusionRules;
      case RuleCategory.COMPLETENESS:
        return completenessRules;
      default:
        return [];
    }
  }

  /**
   * 显示规则列表供选择
   */
  async selectRule(category: RuleCategory): Promise<QualityRule | null> {
    const rules = this.getRulesByCategory(category);

    if (rules.length === 0) {
      console.log(chalk.yellow('该分类下暂无规则'));
      return null;
    }

    const choices = rules.map(rule => ({
      name: `[${rule.severity}] ${rule.name} (${rule.id})`,
      value: rule.id
    }));

    choices.push({ name: '🔙 返回', value: 'BACK' });

    const questions: Question[] = [
      {
        type: 'list',
        name: 'ruleId',
        message: '选择要学习的规则：',
        choices: choices
      }
    ];

    const answers = await inquirer.prompt(questions) as { ruleId: string };

    if (answers.ruleId === 'BACK') {
      return null;
    }

    return rules.find(r => r.id === answers.ruleId) || null;
  }

  /**
   * 显示规则详情
   */
  async showRuleDetail(rule: QualityRule): Promise<void> {
    console.clear();

    // 显示规则基本信息
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                      📖 规则详情                             ║
╠══════════════════════════════════════════════════════════════╣
    `);

    console.log(chalk.cyan(`规则ID: ${rule.id}`));
    console.log(chalk.yellow(`规则名称: ${rule.name}`));
    console.log(chalk.red(`严重程度: ${rule.severity}`));
    console.log(chalk.gray(`分类: ${rule.category}`));
    console.log();
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.yellow('【规则描述】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.white(rule.description));
    console.log();

    // 显示示例
    if (rule.examples && rule.examples.length > 0) {
      console.log(chalk.cyan('━'.repeat(60)));
      console.log(chalk.yellow('【示例】'));
      console.log(chalk.cyan('━'.repeat(60)));
      rule.examples.forEach((example, index) => {
        console.log(chalk.white(`${index + 1}. ${example}`));
      });
      console.log();
    }

    // 记录学习进度
    this.recordLearning(rule);
  }

  /**
   * 显示正确写法示例
   */
  showCorrectExample(): void {
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green('【正确写法示例】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.green('符合规范的病历书写示例'));
    console.log();
  }

  /**
   * 显示错误写法示例
   */
  showIncorrectExample(): void {
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.red('【错误写法示例】'));
    console.log(chalk.cyan('━'.repeat(60)));
    console.log(chalk.red('常见的违规病历书写示例'));
    console.log();
  }

  /**
   * 显示案例对比（缺陷 vs 正确）
   */
  async showCaseComparison(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                      🔄 案例对比                            ║
╠══════════════════════════════════════════════════════════════╣
    `);

    console.log(chalk.red('【左侧：缺陷病历】'));
    console.log(chalk.red('━'.repeat(30)));
    console.log('缺陷病历示例内容...');
    console.log();

    console.log(chalk.green('【右侧：正确病历】'));
    console.log(chalk.green('━'.repeat(30)));
    console.log('正确病历示例内容...');
    console.log();
  }

  /**
   * 添加笔记
   */
  async addNote(): Promise<void> {
    const questions: Question[] = [
      {
        type: 'input',
        name: 'note',
        message: '输入学习笔记：',
        validate: (input: string) => input.length > 0 || '笔记不能为空'
      }
    ];

    const answers = await inquirer.prompt(questions) as { note: string };
    this.state.notes.push(answers.note);
    console.log(chalk.green('笔记已保存！'));
  }

  /**
   * 查看笔记
   */
  async viewNotes(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                      📝 我的笔记                             ║
╠══════════════════════════════════════════════════════════════╣
    `);

    if (this.state.notes.length === 0) {
      console.log(chalk.gray('暂无笔记'));
    } else {
      this.state.notes.forEach((note, index) => {
        console.log(chalk.white(`${index + 1}. ${note}`));
      });
    }

    console.log();
    const questions: Question[] = [
      {
        type: 'list',
        name: 'action',
        message: '选择操作：',
        choices: [
          { name: '➕ 添加笔记', value: 'ADD' },
          { name: '🏠 返回主菜单', value: 'BACK' }
        ]
      }
    ];

    const answers = await inquirer.prompt(questions) as { action: string };
    if (answers.action === 'ADD') {
      await this.addNote();
    }
  }

  /**
   * 显示学习进度
   */
  async showProgress(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                      📊 学习进度                             ║
╠══════════════════════════════════════════════════════════════╣
    `);

    console.log(chalk.white(`已学习规则数：${this.state.progress.totalViewed}`));
    console.log();

    console.log(chalk.cyan('【分类统计】'));
    Object.entries(this.state.progress.byCategory).forEach(([category, count]) => {
      console.log(chalk.white(`  ${category}: ${count} 条规则`));
    });

    console.log();
  }

  /**
   * 记录学习
   */
  private recordLearning(rule: QualityRule): void {
    this.state.currentRule = rule;
    this.state.progress.totalViewed++;

    const categoryKey = rule.category;
    if (!this.state.progress.byCategory[categoryKey]) {
      this.state.progress.byCategory[categoryKey] = 0;
    }
    this.state.progress.byCategory[categoryKey]++;

    this.records.push({
      ruleId: rule.id,
      viewedAt: Date.now(),
      notes: ''
    });
  }

  /**
   * 获取学习记录
   */
  getRecords(): LearningRecord[] {
    return [...this.records];
  }

  /**
   * 获取进度
   */
  getProgress(): LearningState['progress'] {
    return { ...this.state.progress };
  }

  /**
   * 重置学习状态
   */
  reset(): void {
    this.state = this.initState();
    this.records = [];
  }
}

/**
 * 创建学习模式实例
 */
export const createLearningMode = (): LearningMode => {
  return new LearningMode();
};