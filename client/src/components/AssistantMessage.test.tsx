import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { AssistantMessage } from './AssistantMessage';

describe('AssistantMessage', () => {
  it('renders Markdown headings, emphasis, and lists as formatted content', () => {
    render(<AssistantMessage content={'## DFA\nA **deterministic** machine:\n- One path\n- No guessing'} />);

    expect(screen.getByRole('heading', { name: 'DFA' })).toBeInTheDocument();
    expect(screen.getByText('deterministic').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
