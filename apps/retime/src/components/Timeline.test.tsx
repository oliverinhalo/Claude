import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Timeline } from './Timeline';

describe('Timeline', () => {
  it('handles 150k cues without overflowing the call stack', () => {
    const cues = Array.from({ length: 150_000 }, (_, i) => ({
      start: i,
      end: i + 1,
      text: '',
    }));
    const { container } = render(<Timeline before={cues} after={[]} />);
    expect(container.querySelectorAll('rect')).toHaveLength(150_000);
  }, 60_000);
});
