import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import MedicationsPanel from './MedicationsPanel';

beforeEach(() => vi.stubGlobal('fetch', vi.fn()));
afterEach(() => vi.unstubAllGlobals());

function mockMedications(medications) {
    fetch.mockResolvedValue({ ok: true, json: async () => medications });
}

it('requests and displays active prescriptions', async () => {
    mockMedications([{
        id: 'm-1', name: 'Metformin 500 MG', prescriber: 'Dr. Lee',
        authored_on: '2026-11-01T09:00:00', rxnorm_code: '860975',
    }]);
    render(<MedicationsPanel patientId="patient/1" />);

    expect(await screen.findByText('Metformin 500 MG')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/patients/patient%2F1/medications?status=active');
    expect(screen.getByText('Prescriber: Dr. Lee')).toBeInTheDocument();
    expect(screen.getByText('Prescribed: 2026-11-01')).toBeInTheDocument();
    expect(screen.getByText('RxNorm: 860975')).toBeInTheDocument();
});

it('shows when no active medications exist', async () => {
    mockMedications([]);
    render(<MedicationsPanel patientId="p-1" />);

    expect(await screen.findByText('No active medications recorded for this patient.')).toBeInTheDocument();
});

it('shows request errors instead of an empty history', async () => {
    fetch.mockResolvedValue({ ok: false, status: 500 });
    render(<MedicationsPanel patientId="p-1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load medications: API request failed (500)');
    expect(screen.queryByText('No active medications recorded for this patient.')).not.toBeInTheDocument();
});

it('handles missing prescription details', async () => {
    mockMedications([{ id: 'm-1', name: 'Medication', prescriber: null, authored_on: null, rxnorm_code: null }]);
    render(<MedicationsPanel patientId="p-1" />);

    expect(await screen.findByText('Prescriber: Not recorded')).toBeInTheDocument();
    expect(screen.getByText('Prescribed: Not recorded')).toBeInTheDocument();
    expect(screen.getByText('RxNorm: Not recorded')).toBeInTheDocument();
});

it('ignores an old response after switching patients', async () => {
    let finishPrevious;
    fetch.mockImplementationOnce(() => new Promise((resolve) => { finishPrevious = resolve; }));
    mockMedications([{ id: 'm-2', name: 'New patient medication' }]);

    const { rerender } = render(<MedicationsPanel key="p-1" patientId="p-1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading medications...');

    rerender(<MedicationsPanel key="p-2" patientId="p-2" />);
    expect(await screen.findByText('New patient medication')).toBeInTheDocument();

    await act(async () => {
        finishPrevious({ ok: true, json: async () => [{ id: 'm-1', name: 'Old patient medication' }] });
    });
    expect(screen.queryByText('Old patient medication')).not.toBeInTheDocument();
});
