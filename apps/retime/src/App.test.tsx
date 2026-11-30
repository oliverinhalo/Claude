import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

describe('App shell', () => {
  it('renders exactly one h1', () => {
    render(<App />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('exposes the landmarks the accessibility gate requires', () => {
    render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('offers a skip link as the first focusable element', async () => {
    render(<App />);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveFocus();
  });

  it('cycles the theme and records the choice', async () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: /theme/i });
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});

describe('Retime core loop', () => {
  it('loads a sample and shows before → after for a shift', async () => {
    render(<App />);
    expect(screen.getByText(/sample, so you can see/i)).toBeInTheDocument();
    const shift = screen.getByLabelText(/move every line by/i);
    await userEvent.clear(shift);
    await userEvent.type(shift, '+1');
    expect(screen.getByText(/moves \+1\.000 s/i)).toBeInTheDocument();
    expect(screen.getAllByText('00:00:05,200').length).toBeGreaterThan(0);
  });

  it('explains an invalid shift instead of guessing', async () => {
    render(<App />);
    const shift = screen.getByLabelText(/move every line by/i);
    await userEvent.clear(shift);
    await userEvent.type(shift, 'soon');
    expect(screen.getByText(/enter a shift like/i)).toBeInTheDocument();
  });

  it('rejects a non-subtitle paste and keeps the current file', async () => {
    render(<App />);
    await userEvent.click(screen.getByText(/paste subtitle text/i));
    await userEvent.type(screen.getByLabelText(/subtitle text/i), 'hello world');
    await userEvent.click(screen.getByRole('button', { name: /use this text/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/no timestamps found/i);
    expect(screen.getByText(/sample\.srt/)).toBeInTheDocument();
  });

  it('names the output file with .retimed', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /sample\.retimed\.srt/ })).toBeInTheDocument();
  });
});

describe('Clear', () => {
  it('returns to a drop zone with a sample button, and the sample comes back', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/What is wrong/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Use the sample' }));
    expect(screen.getByText(/What is wrong/)).toBeInTheDocument();
  });
});
