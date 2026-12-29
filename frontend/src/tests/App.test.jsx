import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';
import App from '../App';

describe('Alex v2 End-to-End Interview Studio', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('completes full lifecycle from Setup -> Interview Room -> Rubric Eval -> Report Card -> Analytics', async () => {
    render(<App />);

    expect(screen.getByText(/Configure Your Engineering Interview/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Load Sample Profile/i }));
    fireEvent.click(screen.getByRole('button', { name: /3 Qs/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start Interview Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/Prompt 1 of 3/i)).toBeInTheDocument();
      expect(screen.getByText(/Alex Live Interviewer/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Turn On Camera/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Privacy & Safety/i }));
    expect(screen.getByText(/Zero Recording or Cloud Upload/i)).toBeInTheDocument();

    const evalBtn = screen.getByRole('button', { name: /Evaluate Answer/i });
    expect(evalBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Insert Sample/i }));
    expect(evalBtn).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Code \/ Design Notes/i }));
    const codeBox = screen.getByPlaceholderText(/Write pseudocode, SQL indexes/i);
    fireEvent.change(codeBox, {
      target: { value: 'UNIQUE INDEX idx_idempotency_key ON payments(key);' },
    });

    fireEvent.click(evalBtn);

    await waitFor(() => {
      expect(screen.getByText(/Evaluated/i)).toBeInTheDocument();
      expect(screen.getByText(/Concept Accuracy/i)).toBeInTheDocument();
    });

    const followUpInput = screen.getByPlaceholderText(/Answer the interviewer's follow-up probe/i);
    fireEvent.change(followUpInput, {
      target: { value: 'Expire keys after 24h TTL and acquire a short Redis lock for concurrent retries.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Follow-Up/i }));

    await waitFor(() => {
      expect(screen.getByText(/Follow-Up Defense Scored:/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Finish & View Report/i }));

    await waitFor(() => {
      expect(screen.getByText(/Final Engineering Report Card/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/4-Axis Engineering Rubric Radar Chart/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Per-Question Score Breakdown Chart/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Concept Mastery Donut Chart/i)).toBeInTheDocument();
      expect(screen.getByText(/Live Presence, Posture & Interview Etiquette Coach/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Print \/ PDF/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Analytics/i }));
    await waitFor(() => {
      expect(screen.getByText(/Session History/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Score Progression Trend Chart/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Engineering Axis Benchmark Chart/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Track Average Performance Chart/i)).toBeInTheDocument();
      expect(screen.getByText(/Neha Giri Goswami/i)).toBeInTheDocument();
    });
  });

  test('switches prompt language between English and Japanese in Setup and Interview Room', async () => {
    render(<App />);

    const langSelect = await screen.findByTitle('Switch Interview Prompt & Speech Language');
    expect(langSelect.value).toBe('en');

    fireEvent.change(langSelect, { target: { value: 'ja' } });
    expect(langSelect.value).toBe('ja');

    fireEvent.click(screen.getByRole('button', { name: /Start Interview Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/冪等なREST API設計/i)).toBeInTheDocument();
    });
  });

  test('scores conversational spoken synonyms fairly in Free Offline Mode', async () => {
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Start Interview Session/i }));
    await waitFor(() => {
      expect(screen.getByText(/Hands-Free ON/i)).toBeInTheDocument();
    });

    const box = screen.getByPlaceholderText(/Explain your architecture/i);
    fireEvent.change(box, {
      target: {
        value:
          'We store a unique token per request inside an atomic acid db check so network retry calls never double charge or break status code consistency.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Answer/i }));

    await waitFor(() => {
      expect(screen.getByText(/✓ idempotency key/i)).toBeInTheDocument();
      expect(screen.getByText(/✓ transaction/i)).toBeInTheDocument();
    });
  });

  test('uploads a resume file locally and asks tailored interviewer questions about its projects', async () => {
    render(<App />);

    const fileInput = await screen.findByLabelText(/Upload resume file/i);
    const sampleFile = new File(
      [
        'Neha Giri Goswami\nProjects:\nBuilt CogniSuite FastAPI Gemini PostgreSQL platform\nBuilt Task Queue with Redis DLQ',
      ],
      'Neha_Resume.txt',
      { type: 'text/plain' }
    );
    sampleFile.text = async () =>
      'Neha Giri Goswami\nProjects:\nBuilt CogniSuite FastAPI Gemini PostgreSQL platform\nBuilt Task Queue with Redis DLQ';

    fireEvent.change(fileInput, { target: { files: [sampleFile] } });

    await waitFor(() => {
      expect(screen.getByText(/Neha_Resume\.txt/i)).toBeInTheDocument();
      expect(screen.getByText(/Resume Qs ON/i)).toBeInTheDocument();
      expect(screen.getByText(/2 projects detected/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Start Interview Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/walk me through.*CogniSuite/i)).toBeInTheDocument();
    });
  });

  test('seeds interactive showcase demo data for first-time visitors and allows clearing it cleanly', async () => {
    render(<App />);

    const viewSampleBtn = await screen.findByRole('button', { name: /View Sample Report/i });
    fireEvent.click(viewSampleBtn);

    await waitFor(() => {
      expect(screen.getByText(/Sample Showcase Data/i)).toBeInTheDocument();
      expect(screen.getByText(/Demo Candidate \(Sample\)/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/4-Axis Engineering Rubric Radar Chart/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Analytics/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Export CSV/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Clear Demo Data/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Clear Demo Data/i }));
    await waitFor(() => {
      expect(screen.getByText(/No interview sessions recorded yet/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Load Demo Data/i })).toBeInTheDocument();
    });
  });

  test('supports 8 global languages cleanly and provides honest polite feedback across locales', async () => {
    render(<App />);

    const langGroup = await screen.findByRole('group', { name: /Select interview language/i });
    expect(langGroup.querySelectorAll('button').length).toBeGreaterThanOrEqual(8);

    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start Interview Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/साक्षात्कार में आपका स्वागत है/i)).toBeInTheDocument();
    });

    const box = screen.getByPlaceholderText(/Explain your architecture/i);
    fireEvent.change(box, { target: { value: 'Not sure.' } });
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Answer/i }));

    await waitFor(() => {
      expect(screen.getByText(/स्पष्ट रूप से कहें तो/i)).toBeInTheDocument();
    });
  });
});
