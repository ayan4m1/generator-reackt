import Generator, {
  type BaseFeatures,
  type BaseOptions,
  type PromptQuestions
} from 'yeoman-generator';

import fileSystem from './fs';
import {
  CustomGenerator,
  FS,
  NestedPromptQuestion,
  SourceEdit
} from '../types';

export default abstract class BaseGenerator<A extends Record<string, unknown>>
  extends Generator
  implements CustomGenerator<A>
{
  answers: A;
  fileSystem: FS;

  // must be a method rather than a field - subclass field initializers do not
  // run until after super() returns, but the prototype is already in place
  protected abstract templateDirectory(): string;

  // prompt() only returns the questions it actually asked and the merge after it
  // is shallow, so every nested object that writing() or a template reads has to
  // be seeded here - skipping all the flags.* prompts would otherwise leave no
  // flags object at all. a method for the same reason as templateDirectory()
  protected abstract initialAnswers(): A;

  // both generators reach into an already-generated project the same way: read
  // the file if it is there, apply an edit that may not recognize it, write back
  // only when something actually changed
  protected editSource(
    path: string,
    label: string,
    edit: (contents: string) => SourceEdit
  ) {
    const filePath = this.destinationPath(path);

    if (!this.fs.exists(filePath)) {
      this.log(`WARNING: ${path} is missing, skipping ${label}`);
      return;
    }

    const result = edit(this.fs.read(filePath));

    switch (result.status) {
      case 'updated':
        this.fs.write(filePath, result.contents);
        break;
      case 'unrecognized':
        this.log(`WARNING: could not find ${label} in ${path}, skipping it`);
        break;
    }
  }

  // inquirer nests dotted question names at runtime, but yeoman's typings only
  // accept top-level keys - see NestedPromptQuestion
  protected promptNested<T extends Record<string, unknown>>(
    questions: NestedPromptQuestion<T>[]
  ): Promise<T> {
    return this.prompt<T>(questions as unknown as PromptQuestions<T>);
  }

  constructor(args: string[], options: BaseOptions, features?: BaseFeatures) {
    super(args, options, features);

    this.answers = this.initialAnswers();
    this.fileSystem = fileSystem(this);
    this.sourceRoot(
      this.fileSystem.resolve('templates', this.templateDirectory())
    );
  }
}
