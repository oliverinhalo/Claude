import { beforeEach, describe, expect, it } from 'vitest';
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

describe('Sleep Ledger core loop', () => {
  beforeEach(() => localStorage.clear());

  it('shows the empty state and an example week on request', async () => {
    render(<App />);
    expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /try an example week/i }));
    expect(screen.getByTestId('debt')).toHaveTextContent(/\d+h/);
    expect(screen.getByText(/this is an example week/i)).toBeInTheDocument();
  });

  it('logs a night, shows the debt, and replaces the example on the first real entry', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /try an example week/i }));
    await userEvent.type(screen.getByLabelText(/slept for/i), '6h30{Enter}');
    expect(screen.queryByText(/this is an example week/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('debt')).toHaveTextContent('1h 30m');
    expect(screen.getByTestId('recovery')).toHaveTextContent(/2 nights/);
  });

  it('rejects unreadable input with a message and keeps focus on the field', async () => {
    render(<App />);
    const field = screen.getByLabelText(/slept for/i);
    await userEvent.type(field, 'lots{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/isn't a duration/i);
    expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/enter how long/i);
  });

  it('removes a night and restores it with undo', async () => {
    render(<App />);
    await userEvent.type(screen.getByLabelText(/slept for/i), '5h{Enter}');
    expect(screen.getByTestId('debt')).toHaveTextContent('3h');
    await userEvent.click(screen.getByRole('button', { name: /remove/i }));
    expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('debt')).toHaveTextContent('3h');
  });

  it('clears the form when the night it was editing is removed', async () => {
    render(<App />);
    const field = screen.getByLabelText(/slept for/i);
    await userEvent.type(field, '5h{Enter}');
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(field).toHaveValue('5h');
    await userEvent.click(screen.getByRole('button', { name: /remove/i }));
    expect(field).toHaveValue('');
  });

  it('recomputes when the need changes, and persists it', async () => {
    render(<App />);
    await userEvent.type(screen.getByLabelText(/slept for/i), '7h{Enter}');
    expect(screen.getByTestId('debt')).toHaveTextContent('1h');
    await userEvent.selectOptions(screen.getByLabelText(/sleep you need/i), '420');
    expect(screen.getByTestId('debt')).toHaveTextContent('Even');
    expect(localStorage.getItem('sleep-ledger:state')).toContain('"needMin":420');
  });

  it('starts fresh with a notice when stored data is corrupt', () => {
    localStorage.setItem('sleep-ledger:state', '{"v":1,"d":{"needMin":"x"}}');
    render(<App />);
    expect(screen.getByText(/couldn't be read/i)).toBeInTheDocument();
    expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument();
  });

  it('edits a night through the form', async () => {
    render(<App />);
    await userEvent.type(screen.getByLabelText(/slept for/i), '5h{Enter}');
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByLabelText(/slept for/i)).toHaveValue('5h');
    await userEvent.clear(screen.getByLabelText(/slept for/i));
    await userEvent.type(screen.getByLabelText(/slept for/i), '8h{Enter}');
    expect(screen.getByTestId('debt')).toHaveTextContent('Even');
  });
});
