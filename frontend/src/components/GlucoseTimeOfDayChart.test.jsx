import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import GlucoseTimeOfDayChart from './GlucoseTimeOfDayChart';
import { glucoseByHour } from '../utils/glucoseByHour';

vi.mock('recharts', async (importOriginal) => {
    const charts = await importOriginal();
    const { cloneElement } = await import('react');
    return { ...charts, ResponsiveContainer: ({ children }) => cloneElement(children, { width: 800, height: 320 }) };
});

const reading = (value, time) => ({ value_mg_dl: value, measured_at: time, source: 'user' });

it('combines local hours across dates without timezone conversion', () => {
    const data = glucoseByHour([
        reading(60, '2026-11-01T08:00:00-05:00'), reading(120, '2026-11-02T08:30:00'),
        reading(200, '2026-11-03T08:45:00'), reading(140, '2026-11-03T09:00:00'),
    ]);
    expect(data[8]).toMatchObject({ total: 3, low: 1, inRange: 1, high: 1 });
    expect(data[8].lowPercent).toBeCloseTo(100 / 3);
    expect(data[9]).toMatchObject({ total: 1, inRangePercent: 100 });
    expect(data[13].total).toBe(0);
});

it('includes 70 and 180 in range and handles midnight and 23:00', () => {
    const data = glucoseByHour([
        reading(70, '2026-11-01T00:00:00'), reading(180, '2026-11-01T00:59:00'),
        reading(181, '2026-11-01T23:59:00'),
    ]);
    expect(data[0]).toMatchObject({ hour: '00:00', inRange: 2, inRangePercent: 100 });
    expect(data[23]).toMatchObject({ hour: '23:00', high: 1, highPercent: 100 });
});

it('keeps unsampled hours blank and ignores invalid records', () => {
    const data = glucoseByHour([
        reading(null, '2026-11-01T08:00:00'), reading(100, 'invalid'),
        reading(NaN, '2026-11-01T08:00:00'),
    ]);
    expect(data).toHaveLength(24);
    expect(data.every((hour) => hour.total === 0 && hour.lowPercent === null && hour.inRangePercent === null && hour.highPercent === null)).toBe(true);
});

it('shows an empty state without readings', () => {
    render(<GlucoseTimeOfDayChart readings={[]} />);
    expect(screen.getByText('No glucose readings available for this summary.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('renders the chart and updates counts when readings change', () => {
    const first = reading(60, '2026-11-01T08:00:00');
    const { container, rerender } = render(<GlucoseTimeOfDayChart readings={[first]} />);
    expect(container.querySelector('.recharts-surface')).not.toBeNull();

    const counts = () => within(screen.getByText('08:00', { selector: 'th' }).closest('tr')).getAllByRole('cell').map((cell) => cell.textContent);
    expect(counts()).toEqual(['1', '0', '0', '1']);

    rerender(<GlucoseTimeOfDayChart readings={[first, reading(200, '2026-11-02T08:30:00')]} />);
    expect(counts()).toEqual(['1', '0', '1', '2']);
});
