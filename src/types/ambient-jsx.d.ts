// Single source of ambient JSX and A11y testing typing for TSX/TS files in pure Astro tsconfig
declare namespace JSX {
  interface IntrinsicElements {
    [elem: string]: any;
  }
  interface Element {}
}

// Real @types/react and @types/react-dom are installed in package.json

declare module "@axe-core/react" {
  export default function axe(
    React: any,
    ReactDOM: any,
    timeout: number,
    conf?: Record<string, any>
  ): Promise<void>;
}

declare module "@playwright/test" {
  export interface Page {
    goto(url: string, options?: Record<string, any>): Promise<any>;
    locator(selector: string): any;
    evaluate<R>(pageFunction: (...args: any[]) => R, arg?: any): Promise<R>;
    keyboard: { press(key: string): Promise<void> };
    waitForLoadState(state?: string): Promise<void>;
  }
  export const test: {
    (title: string, fn: (args: { page: Page }) => Promise<void> | void): void;
    describe(title: string, fn: () => void): void;
  };
  export function expect(actual: any): {
    toEqual(expected: any): void;
    toBe(expected: any): void;
    toBeTruthy(): void;
    toHaveLength(len: number): void;
  };
}

declare module "@axe-core/playwright" {
  export class AxeBuilder {
    constructor(options: { page: any });
    withTags(tags: string[]): this;
    exclude(selector: string): this;
    include(selector: string): this;
    disableRules(rules: string[]): this;
    analyze(): Promise<{
      violations: Array<{
        id: string;
        impact?: string | null;
        description: string;
        helpUrl: string;
        nodes: Array<{ html: string; target: string[] }>;
      }>;
    }>;
  }
  export default AxeBuilder;
}
