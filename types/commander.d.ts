declare module "commander" {
  export class Command {
    constructor();
    name(name: string): this;
    description(description: string): this;
    command(name: string): this;
    argument(name: string, description?: string): this;
    action(handler: (...args: any[]) => any): this;
    parseAsync(argv?: string[]): Promise<void>;
    parse(argv?: string[]): void;
  }
}

