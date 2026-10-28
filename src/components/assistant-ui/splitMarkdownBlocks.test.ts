import { splitMarkdownBlocks } from './splitMarkdownBlocks'

test('splits paragraphs at blank lines and keeps the text', () => {
  const text = '# Title\n\nOne\ntwo\n\n\nThree'
  const blocks = splitMarkdownBlocks(text)
  expect(blocks).toEqual(['# Title\n', 'One\ntwo\n\n', 'Three'])
  expect(blocks.join('\n')).toBe(text)
})

test('keeps a fenced code block with blank lines whole', () => {
  const text = 'Intro\n\n```js\na()\n\nb()\n```\n\nAfter'
  expect(splitMarkdownBlocks(text)).toEqual([
    'Intro\n',
    '```js\na()\n\nb()\n```\n',
    'After',
  ])
})

test('keeps an unclosed fence open to the end while streaming', () => {
  expect(splitMarkdownBlocks('Intro\n\n```\na\n\nb')).toEqual([
    'Intro\n',
    '```\na\n\nb',
  ])
})

test('keeps indented list continuations with their list', () => {
  const text = '- one\n\n  more of one\n- two\n\nNext'
  expect(splitMarkdownBlocks(text)).toEqual([
    '- one\n\n  more of one\n- two\n',
    'Next',
  ])
})
