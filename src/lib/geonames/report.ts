/** Counts problems in the source files and keeps a few examples of each. */
export class Report {
  readonly problems = new Map<string, { count: number; examples: string[] }>();

  add(problem: string, example: string): void {
    const entry = this.problems.get(problem) ?? { count: 0, examples: [] };
    entry.count++;
    if (entry.examples.length < 5) entry.examples.push(example);
    this.problems.set(problem, entry);
  }

  count(problem: string): number {
    return this.problems.get(problem)?.count ?? 0;
  }

  lines(): string[] {
    return [...this.problems].map(
      ([problem, { count, examples }]) =>
        `${count} ${problem}, such as ${examples.join("; ")}`,
    );
  }
}
