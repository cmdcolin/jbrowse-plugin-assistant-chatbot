const FENCE = /^ {0,3}(`{3,}|~{3,})/

/**
 * Splits markdown at blank lines that end a top-level block, so a streaming
 * message re-parses only its last block. A fenced code block, or a line
 * indented under a list item, stays with the block before it.
 */
export function splitMarkdownBlocks(text: string) {
  const blocks: string[] = []
  const lines = text.split('\n')
  let start = 0
  let fence = ''
  let blank = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const marker = FENCE.exec(line)?.[1]
    if (fence) {
      if (marker?.[0] === fence[0] && marker.length >= fence.length) {
        fence = ''
      }
      continue
    }
    if (line.trim() === '') {
      blank = true
      continue
    }
    if (blank && i > start && !/^[ \t]/.test(line)) {
      blocks.push(lines.slice(start, i).join('\n'))
      start = i
    }
    blank = false
    if (marker) {
      fence = marker
    }
  }
  blocks.push(lines.slice(start).join('\n'))
  return blocks
}
