import { MainMenu, MenuOptions } from '../../src/ui/main-menu';

// Mock inquirer
jest.mock('inquirer', () => ({
  prompt: jest.fn()
}));

import inquirer from 'inquirer';

const mockInquirer = inquirer as jest.Mocked<typeof inquirer>;

describe('MainMenu', () => {
  let mainMenu: MainMenu;

  beforeEach(() => {
    mainMenu = new MainMenu();
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default state', () => {
      const state = mainMenu.getOptions();
      expect(state.mode).toBe('DEBATE');
      expect(state.difficulty).toBe('MEDIUM');
      expect(state.timeLimit).toBe(30);
      expect(state.soundEnabled).toBe(true);
    });
  });

  describe('getOptions', () => {
    it('should return current menu options', () => {
      const options = mainMenu.getOptions();
      expect(options).toHaveProperty('mode');
      expect(options).toHaveProperty('difficulty');
      expect(options).toHaveProperty('timeLimit');
      expect(options).toHaveProperty('soundEnabled');
    });

    it('should return a copy of options, not the original', () => {
      const options1 = mainMenu.getOptions();
      const options2 = mainMenu.getOptions();
      expect(options1).not.toBe(options2);
    });
  });

  describe('setOptions', () => {
    it('should update options partially', () => {
      mainMenu.setOptions({ difficulty: 'HARD', timeLimit: 15 });
      const options = mainMenu.getOptions();
      expect(options.difficulty).toBe('HARD');
      expect(options.timeLimit).toBe(15);
    });

    it('should preserve unchanged options', () => {
      mainMenu.setOptions({ difficulty: 'EASY' });
      const options = mainMenu.getOptions();
      expect(options.mode).toBe('DEBATE');
      expect(options.difficulty).toBe('EASY');
      expect(options.soundEnabled).toBe(true);
    });
  });

  describe('showMainMenu', () => {
    it('should return mainChoice from inquirer prompt', async () => {
      mockInquirer.prompt.mockResolvedValue({ mainChoice: 'START_DEBATE' });

      const result = await mainMenu.showMainMenu();

      expect(result.mainChoice).toBe('START_DEBATE');
      expect(mockInquirer.prompt).toHaveBeenCalled();
    });
  });

  describe('showSettings', () => {
    it('should update options based on user input', async () => {
      // showSettings calls inquirer.prompt with an array of 4 questions at once
      // so the result is a single object with all answers
      mockInquirer.prompt.mockResolvedValue({
        difficulty: 'HARD',
        timeLimit: 15,
        soundEnabled: false,
        confirm: 'BACK'
      });

      const result = await mainMenu.showSettings();

      expect(result.difficulty).toBe('HARD');
      expect(result.timeLimit).toBe(15);
      expect(result.soundEnabled).toBe(false);
    });
  });

  describe('confirmExit', () => {
    it('should return true when user confirms exit', async () => {
      mockInquirer.prompt.mockResolvedValue({ confirm: 'YES' });

      const result = await mainMenu.confirmExit();

      expect(result).toBe(true);
    });

    it('should return false when user cancels', async () => {
      mockInquirer.prompt.mockResolvedValue({ confirm: 'NO' });

      const result = await mainMenu.confirmExit();

      expect(result).toBe(false);
    });
  });
});
