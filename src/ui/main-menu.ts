import inquirer, { Question } from 'inquirer';

/**
 * 菜单选项
 */
export interface MenuOptions {
  mode?: 'DEBATE' | 'LEARNING' | 'CHALLENGE';
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  timeLimit?: number;
  soundEnabled?: boolean;
}

/**
 * 主菜单状态
 */
export interface MainMenuState {
  currentScreen: 'WELCOME' | 'MAIN_MENU' | 'SETTINGS' | 'CONFIRM_EXIT';
  options: MenuOptions;
}

/**
 * 菜单操作结果
 */
export interface MenuResult {
  action: 'START_DEBATE' | 'START_LEARNING' | 'START_CHALLENGE' | 'SETTINGS' | 'SHOW_RANKING' | 'EXIT';
  options: MenuOptions;
}

/**
 * 主菜单类
 * 处理主界面交互
 */
export class MainMenu {
  private state: MainMenuState;

  constructor() {
    this.state = {
      currentScreen: 'WELCOME',
      options: {
        mode: 'DEBATE',
        difficulty: 'MEDIUM',
        timeLimit: 30,
        soundEnabled: true
      }
    };
  }

  /**
   * 显示欢迎页
   */
  async showWelcome(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║            病历质控模拟辩论学习工具 v1.0.0                     ║
║                                                              ║
║   把病历质控规则学习做成辩论式闯关游戏                         ║
║                                                              ║
║   一方扮演「书写方」（住院医师）展示典型缺陷病历                ║
║   一方扮演「检查方」（质控科）找问题                           ║
║   学习者判断并查看规则详解                                     ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
    `);
  }

  /**
   * 显示主菜单
   */
  async showMainMenu(): Promise<{ mainChoice: string }> {
    this.state.currentScreen = 'MAIN_MENU';

    const questions: Question[] = [
      {
        type: 'list',
        name: 'mainChoice',
        message: '请选择操作：',
        choices: [
          { name: '🎮 开始辩论', value: 'START_DEBATE' },
          { name: '📚 学习模式', value: 'START_LEARNING' },
          { name: '⏱️ 闯关模式', value: 'START_CHALLENGE' },
          { name: '⚙️ 设置', value: 'SETTINGS' },
          { name: '📊 查看排行榜', value: 'SHOW_RANKING' },
          { name: '🚪 退出', value: 'EXIT' }
        ]
      }
    ];

    const answers = await inquirer.prompt(questions) as { mainChoice: string };
    return answers;
  }

  /**
   * 显示设置菜单
   */
  async showSettings(): Promise<MenuOptions> {
    this.state.currentScreen = 'SETTINGS';

    const questions: Question[] = [
      {
        type: 'list',
        name: 'difficulty',
        message: '选择难度：',
        default: this.state.options.difficulty,
        choices: [
          { name: '简单（时间不限）', value: 'EASY' },
          { name: '中等（30秒/题）', value: 'MEDIUM' },
          { name: '困难（15秒/题）', value: 'HARD' }
        ]
      },
      {
        type: 'list',
        name: 'timeLimit',
        message: '选择答题时间限制：',
        default: this.state.options.timeLimit,
        choices: [
          { name: '15秒', value: 15 },
          { name: '30秒', value: 30 },
          { name: '45秒', value: 45 },
          { name: '60秒', value: 60 },
          { name: '无限制', value: 0 }
        ]
      },
      {
        type: 'confirm',
        name: 'soundEnabled',
        message: '是否启用音效？',
        default: this.state.options.soundEnabled
      },
      {
        type: 'list',
        name: 'confirm',
        message: '设置完成',
        choices: [{ name: '返回主菜单', value: 'BACK' }]
      }
    ];

    const answers = await inquirer.prompt(questions);

    this.state.options.difficulty = answers.difficulty;
    this.state.options.timeLimit = answers.timeLimit;
    this.state.options.soundEnabled = answers.soundEnabled;

    return this.state.options;
  }

  /**
   * 显示退出确认
   */
  async confirmExit(): Promise<boolean> {
    this.state.currentScreen = 'CONFIRM_EXIT';

    const questions: Question[] = [
      {
        type: 'list',
        name: 'confirm',
        message: '确定要退出吗？',
        choices: [
          { name: '是，退出', value: 'YES' },
          { name: '否，返回', value: 'NO' }
        ]
      }
    ];

    const answers = await inquirer.prompt(questions);
    return answers.confirm === 'YES';
  }

  /**
   * 显示排行榜
   */
  async showRanking(): Promise<void> {
    console.clear();
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                        📊 排行榜                              ║
╠══════════════════════════════════════════════════════════════╣
║  排名  │    玩家    │    分数    │   正确率   │   最大连击    ║
╠══════════════════════════════════════════════════════════════╣
    `);

    // 预留排行榜显示逻辑（后续集成进度追踪器）
    console.log('暂无排行数据，请先完成游戏！');
    console.log('╚══════════════════════════════════════════════════════════════╝');

    const questions: Question[] = [
      {
        type: 'list',
        name: 'back',
        message: '按任意键返回',
        choices: [{ name: '返回主菜单', value: 'BACK' }]
      }
    ];

    await inquirer.prompt(questions);
  }

  /**
   * 获取当前设置
   */
  getOptions(): MenuOptions {
    return { ...this.state.options };
  }

  /**
   * 设置选项
   */
  setOptions(options: Partial<MenuOptions>): void {
    this.state.options = { ...this.state.options, ...options };
  }

  /**
   * 运行主菜单循环
   */
  async run(): Promise<MenuResult> {
    await this.showWelcome();

    while (true) {
      const choice = await this.showMainMenu();

      switch (choice.mainChoice) {
        case 'START_DEBATE':
          return { action: 'START_DEBATE', options: this.state.options };
        case 'START_LEARNING':
          return { action: 'START_LEARNING', options: this.state.options };
        case 'START_CHALLENGE':
          return { action: 'START_CHALLENGE', options: this.state.options };
        case 'SETTINGS':
          await this.showSettings();
          break;
        case 'SHOW_RANKING':
          await this.showRanking();
          break;
        case 'EXIT':
          const confirmed = await this.confirmExit();
          if (confirmed) {
            console.log('感谢使用！再见！');
            return { action: 'EXIT', options: this.state.options };
          }
          break;
      }
    }
  }
}

/**
 * 创建主菜单实例
 */
export const createMainMenu = (): MainMenu => {
  return new MainMenu();
};
