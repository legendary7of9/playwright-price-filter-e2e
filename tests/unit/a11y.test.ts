import { describe, expect, it } from 'vitest'

import { describeViolations, splitViolations, type AxeViolation } from '../../src/utils/a11y'

const violation = (id: string, htmls: string[]): AxeViolation => ({
  id,
  impact: 'critical',
  help: `${id} help`,
  helpUrl: 'https://example.test',
  tags: ['wcag2a'],
  nodes: htmls.map((html) => ({ html, target: [html] })),
})

const PB = { ruleId: 'label', nodeHtml: 'PriceSelector__input' }

describe('splitViolations', () => {
  it('moves the known nodes out and keeps the rest', () => {
    const { known, unexpected } = splitViolations(
      [
        violation('label', ['<input class="PriceSelector__input a">', '<input class="Other">']),
        violation('color-contrast', ['<button>']),
      ],
      [PB],
    )
    expect(known).toEqual([violation('label', ['<input class="PriceSelector__input a">'])])
    expect(unexpected.map((v) => [v.id, v.nodes.length])).toEqual([
      ['label', 1],
      ['color-contrast', 1],
    ])
  })

  it('does not treat a marker under another rule as known', () => {
    const { known, unexpected } = splitViolations(
      [violation('color-contrast', ['<input class="PriceSelector__input">'])],
      [PB],
    )
    expect(known).toEqual([])
    expect(unexpected).toHaveLength(1)
  })

  it('returns two empty lists for a clean scan', () => {
    expect(splitViolations([], [PB])).toEqual({ known: [], unexpected: [] })
  })
})

describe('describeViolations', () => {
  it('lists one line per node', () => {
    expect(describeViolations([violation('label', ['<a>', '<b>'])])).toEqual([
      'label (critical): label help — <a>',
      'label (critical): label help — <b>',
    ])
  })
})
