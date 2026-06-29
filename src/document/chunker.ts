export function chunkMarkdown(text: string, maxChunkSize = 1000): string[] {
  const sections = text.split(/(?=^#{1,3}\s)/m);
  const chunks: string[] = [];

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;

    if (trimmed.length <= maxChunkSize) {
      chunks.push(trimmed);
      continue;
    }

    const lines = trimmed.split('\n');
    const heading = lines[0];
    const body = lines.slice(1).join('\n');
    const paragraphs = body.split(/\n\s*\n/);

    let current = heading;
    for (const para of paragraphs) {
      if ((current + '\n\n' + para).length > maxChunkSize) {
        chunks.push(current.trim());
        current = heading + '\n\n' + para;
      } else {
        current += '\n\n' + para;
      }
    }
    if (current.trim() !== heading) chunks.push(current.trim());
  }

  return chunks;
}
