/** Reads simple comma-separated text with a header row. Quotes are allowed. */
export function parseCsv(text: string): Record<string, string>[] {
  const [header, ...rows] = text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map(splitLine);
  return rows.map((cells, index) => {
    if (cells.length !== header.length) {
      throw new Error(`Row ${index + 2} should have ${header.length} columns`);
    }
    return Object.fromEntries(header.map((name, i) => [name, cells[i]]));
  });
}

function splitLine(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') {
      cell += '"';
      i++;
    } else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += c;
  }
  return [...cells, cell.trim()];
}
