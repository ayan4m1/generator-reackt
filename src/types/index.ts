import { mkdirp } from 'mkdirp';
import Generator, { type PromptQuestion } from 'yeoman-generator';

export interface FS {
  copy: (file: string) => void;
  copyTo: (source: string, destination: string) => void;
  copyDirectory: (directory: string) => void;
  copyTemplate: (source: string, destination: string) => void;
  copyTemplateInPlace: (file: string) => void;
  createFile: (file: string, contents: string | Buffer) => void;
  makeDirectory: typeof mkdirp;
  resolve: (...paths: string[]) => string;
}

// an edit either rewrites the file, finds its work already done, or does not
// recognize the shape it was pointed at - only the last one is worth warning about
export type SourceEditStatus = 'updated' | 'unchanged' | 'unrecognized';

export type SourceEdit =
  | { status: 'updated'; contents: string }
  | { status: 'unchanged' | 'unrecognized' };

/**
 * Workaround for a yeoman/inquirer typing mismatch: every dotted path to a leaf
 * of T, e.g. 'package.name' | 'flags.addRedux'. Inquirer nests dotted question
 * names at runtime, but yeoman's PromptQuestion<A> only allows keyof A because it
 * never forwards inquirer's Flat type parameter.
 */
export type AnswerPath<T> = {
  [K in Extract<keyof T, string>]: NonNullable<T[K]> extends Record<
    string,
    unknown
  >
    ? `${K}.${AnswerPath<NonNullable<T[K]>>}`
    : K;
}[Extract<keyof T, string>];

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * Workaround for a yeoman/inquirer typing mismatch: a yeoman prompt question
 * whose name may be a dotted AnswerPath<A>. Callbacks (when/validate/filter)
 * stay typed against the nested A, which matches what inquirer passes them.
 * Remove once yeoman-generator forwards inquirer's Flat type parameter.
 */
export type NestedPromptQuestion<A extends Record<string, unknown>> =
  DistributiveOmit<PromptQuestion<A>, 'name'> & { name: AnswerPath<A> };

export type AppAnswers = {
  package: {
    name: string;
    version: string;
    description: string;
    license?: string;
  };
  author: {
    name: string;
    email: string;
  };
  deploy?: {
    domain: string;
  };
  styleFramework?: string;
  testFramework?: string;
  flags: AppFlags;
};

export type ComponentAnswers = {
  component: {
    name: string;
  };
  flags: ComponentFlags;
};

export type ContextAnswers = {
  context: {
    name: string;
  };
};

export type ModuleAnswers = {
  directoryMode?: string;
  module: {
    name?: string;
  };
  flags: ModuleFlags;
};

export type PageAnswers = {
  page: {
    name?: string;
    url?: string;
  };
  flags: PageFlags;
};

export type AppFlags = {
  addCnamePlugin?: boolean;
  addEsDoc?: boolean;
  addFontAwesome?: boolean;
  addLintStaged?: boolean;
  addRedux?: boolean;
  addSaga?: boolean;
  addStorybook?: boolean;
  addTest?: boolean;
};

export type ComponentFlags = {
  addRedux?: boolean;
  addStorybook?: boolean;
  addTest?: boolean;
};

export type ModuleFlags = {
  createSaga?: boolean;
  createSelector?: boolean;
  createReducer?: boolean;
  addTest?: boolean;
};

export type PageFlags = {
  addRedux?: boolean;
  addStorybook?: boolean;
  addTest?: boolean;
};

export type CustomGenerator<
  A extends Record<string, unknown> = Record<string, unknown>
> = Generator & {
  answers: A;
  fileSystem: FS;
};

export enum StyleFrameworks {
  None = '',
  Bootstrap = 'bootstrap',
  Bulma = 'bulma',
  Foundation = 'foundation',
  Materialize = 'materialize',
  UIkit = 'uikit',
  MaterialUI = 'materialUi'
}

export enum TestFrameworks {
  None = '',
  Jest = 'jest',
  ReactTestingLibrary = 'rtl'
}

export type FrameworkChoice = {
  name: string;
  value: string;
};
