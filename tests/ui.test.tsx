// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { LandingPage } from '@/components/LandingPage';
import { PitchDeckClient } from '@/components/PitchDeckClient';
import { WorkbenchClient } from '@/components/WorkbenchClient';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';

afterEach(() => {
  cleanup();
});

describe('NoCompact Ribbon & Coral UI components', () => {
  const specs = buildLiveMissionSpecs();

  it('renders Ribbon LandingPage with telemetry sliders, architecture info, and all 3 mission cards', () => {
    render(<LandingPage specs={specs} subqOnline />);
    expect(screen.getByText('Full code, full logs, no fade.')).toBeTruthy();
    expect(screen.getByText(/Best Agent Workflow/i)).toBeTruthy();
    expect(screen.getAllByText(/Settlement Idempotency/i).length).toBeGreaterThanOrEqual(2);
    const fader = screen.getByLabelText('CI logs') as HTMLInputElement;
    fireEvent.change(fader, { target: { value: '60' } });
    expect(screen.getByText('60% verbatim')).toBeTruthy();
  });

  it('renders Coral PitchDeckClient and advances slides', () => {
    render(<PitchDeckClient specs={specs} subqOnline />);
    expect(screen.getByText('NEVER SUMMARIZE AWAY STEP ONE')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('33% RECALL AT STEP 3')).toBeTruthy();
  });

  it('renders WorkbenchClient with pinned Step-1 invariants visible', () => {
    render(<WorkbenchClient specs={specs} subqOnline />);
    expect(screen.getByText('Zero-compaction IDE')).toBeTruthy();
    expect(screen.getByText(/Pinned Step-1\/Step-2 invariants/i)).toBeTruthy();
  });
});
