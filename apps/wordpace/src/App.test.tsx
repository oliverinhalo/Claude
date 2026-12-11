import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { store } from './lib/plan';
import { App } from './App';

beforeEach(() => localStorage.clear());

async function setup(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /show me today/i }));
}

describe('App shell', () => {
  it('renders exactly one h1 and the required landmarks', () => {
    render(<App />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('offers a skip link first', async () => {
    render(<App />);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveFocus();
  });

  it('cycles the theme', async () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: /theme/i });
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('core loop', () => {
  it('shows a number after one-click setup, then updates as words are logged', async () => {
    const user = userEvent.setup();
    render(<App />);
    await setup(user);
    expect(screen.getByTestId('headline')).toHaveTextContent('1,667');
    await user.type(screen.getByLabelText(/words you just wrote/i), '500{Enter}');
    expect(screen.getByTestId('headline')).toHaveTextContent('1,167');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('headline')).toHaveTextContent('1,667');
  });

  it('says done when the quota is met and persists across reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await setup(user);
    await user.type(screen.getByLabelText(/words you just wrote/i), '2000{Enter}');
    expect(screen.getByText(/done for today/i)).toBeInTheDocument();
    unmount();
    render(<App />);
    expect(screen.getByText(/done for today/i)).toBeInTheDocument();
  });

  it('shows the finished state once the whole target is logged', async () => {
    const user = userEvent.setup();
    render(<App />);
    const target = screen.getByLabelText(/target, in words/i);
    await user.clear(target);
    await user.type(target, '1000');
    await setup(user);
    await user.type(screen.getByLabelText(/words you just wrote/i), '1000{Enter}');
    expect(screen.getByTestId('headline')).toHaveTextContent('✓');
    expect(screen.getByText(/target reached: 1,000 words/i)).toBeInTheDocument();
  });

  it('rejects an invalid target without saving', async () => {
    const user = userEvent.setup();
    render(<App />);
    const target = screen.getByLabelText(/target, in words/i);
    await user.clear(target);
    await user.type(target, '0');
    await user.click(screen.getByRole('button', { name: /show me today/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/above zero/i);
    expect(localStorage.getItem('wordpace:state')).toBeNull();
  });

  it('rejects non-numeric log entries', async () => {
    const user = userEvent.setup();
    render(<App />);
    await setup(user);
    await user.type(screen.getByLabelText(/words you just wrote/i), 'abc{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/whole number/i);
  });

  it('recovers from corrupt storage with a notice', () => {
    localStorage.setItem('wordpace:state', '{{{nope');
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent(/could not be read/i);
    expect(screen.getByLabelText(/target, in words/i)).toBeInTheDocument();
  });

  it('asks before deleting the plan', async () => {
    const user = userEvent.setup();
    render(<App />);
    await setup(user);
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    await user.click(screen.getByRole('button', { name: /yes, delete/i }));
    expect(screen.getByLabelText(/target, in words/i)).toBeInTheDocument();
    expect(localStorage.getItem('wordpace:state')).toBeNull();
  });
});

describe('cross-tab sync', () => {
  it('adopts a plan written by another tab', async () => {
    localStorage.clear();
    const { unmount } = render(<App />);
    expect(screen.queryByText(/Other tab novel/)).toBeNull();
    localStorage.setItem(
      store.key,
      JSON.stringify({
        v: store.version,
        d: {
          plan: {
            title: 'Other tab novel',
            target: 5000,
            baseline: 0,
            start: '2026-12-01',
            deadline: '2027-12-01',
            rest: [],
            log: [],
          },
        },
      }),
    );
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: store.key }));
    });
    expect(await screen.findByText(/Other tab novel/)).toBeTruthy();
    unmount();
  });
});
