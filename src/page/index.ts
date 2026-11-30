import { src } from '../util/fs';
import BaseGenerator from '../util/generator';
import { registerRoute } from '../util/ast';
import { PageAnswers, TestFrameworks } from '../types';

export default class extends BaseGenerator<PageAnswers> {
  protected templateDirectory(): string {
    return 'page';
  }

  protected initialAnswers(): PageAnswers {
    return { page: {}, flags: {} };
  }

  #testFramework() {
    return this.config.get('testFramework') as string | undefined;
  }

  #addRedux() {
    return this.config.get('flags.addRedux') as boolean | undefined;
  }

  #addStorybook() {
    return this.config.get('flags.addStorybook') as boolean | undefined;
  }

  async prompting() {
    // an unset value means the project predates this key, so still offer tests;
    // an explicit TestFrameworks.None means the app opted out of testing
    const testFramework = this.#testFramework();
    const addRedux = this.#addRedux();
    const addStorybook = this.#addStorybook();

    // prompt() only returns the questions it actually asked, so merge - a run
    // where every flag prompt is skipped would otherwise leave the templates
    // without a flags object at all
    const answers = await this.promptNested<PageAnswers>([
      {
        type: 'input',
        name: 'page.name',
        message: 'Page name'
      },
      {
        type: 'input',
        name: 'page.url',
        message: 'Page URL'
      },
      {
        type: 'confirm',
        name: 'flags.addRedux',
        message: 'Connect this page to the Redux store?',
        default: true,
        when: () => addRedux
      },
      {
        type: 'confirm',
        name: 'flags.addStorybook',
        message: 'Add a Storybook story?',
        default: true,
        when: () => addStorybook
      },
      {
        type: 'confirm',
        name: 'flags.addTest',
        message: 'Add a test case?',
        default: true,
        when: () => testFramework !== TestFrameworks.None
      }
    ]);
    this.answers = { ...this.answers, ...answers };
  }

  async writing() {
    const {
      flags,
      page: { name: pageName, url }
    } = this.answers;
    const name = (pageName ?? '').trim();

    if (!name) {
      this.log('ERROR: No page name provided!');
      return;
    }

    // the templates render page.name, so they have to see the same value the
    // file names are built from
    this.answers.page.name = name;

    this.log(`Creating ${name} page`);
    this.fileSystem.copyTemplate('index.tsx', src('pages', `${name}.tsx`));

    if (flags.addTest) {
      this.fileSystem.copyTemplate(
        this.#testFramework() === TestFrameworks.ReactTestingLibrary
          ? 'index.rtl.test.tsx'
          : 'index.jest.test.tsx',
        src('pages', `${name}.test.tsx`)
      );
    }

    if (flags.addStorybook) {
      this.fileSystem.copyTemplate(
        'index.stories.tsx',
        src('pages', `${name}.stories.tsx`)
      );
    }

    // child routes of the '/' route are relative, and the index route already
    // owns the empty path
    const routePath = (url ?? '').trim().replace(/^\/+|\/+$/g, '');

    if (!routePath) {
      this.log('WARNING: No page URL provided, skipping route');
      return;
    }

    this.editSource(src('routes.tsx'), 'the route table', (contents) =>
      registerRoute(contents, name, routePath)
    );
  }
}
