import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

describe('Alex Interview Studio', () => {
  it('renders offline interview studio and evaluates an answer', async () => {
    render(<App />);
    expect(screen.getByText(/Alex — AI Technical Interview/i)).toBeInTheDocument();
    expect(screen.getByText(/100% Local Offline Mode/i)).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText(/Structure your answer/i);
    fireEvent.change(textarea, {
      target: {
        value:
          'We use an idempotency key header with a unique constraint inside a database transaction so duplicate HTTP retries return safely without errors.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Answer/i }));

    expect(await screen.findByText(/4-Axis Engineering Rubric/i)).toBeInTheDocument();
    expect(screen.getByText(/Concept Accuracy/i)).toBeInTheDocument();
  });
});
