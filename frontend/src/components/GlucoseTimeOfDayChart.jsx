import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import SourceNote from './SourceNote';
import { glucoseByHour } from '../utils/glucoseByHour';

function HourTooltip({ active, payload }) {
    if (!active || !payload?.length) return null;

    const hour = payload[0].payload;
    if (!hour || hour.total === 0) return null;

    const endTime = hour.hour.slice(0, 2) + ':59';

    return (
        <div className="time-of-day-tooltip">
            <strong>{hour.hour} to {endTime}</strong>
            <div>Total readings: {hour.total}</div>
            <div>Low: {hour.low} ({hour.lowPercent.toFixed(1)}%)</div>
            <div>In range: {hour.inRange} ({hour.inRangePercent.toFixed(1)}%)</div>
            <div>High: {hour.high} ({hour.highPercent.toFixed(1)}%)</div>
        </div>
    );
}

export default function GlucoseTimeOfDayChart({ readings }) {
    const hourlyData = glucoseByHour(readings);
    const recordedHours = hourlyData.filter((hour) => hour.total > 0);

    if (recordedHours.length === 0) {
        return (
            <section className="chart-card">
                <h2>Glucose by Time of Day</h2>
                <p>No glucose readings available for this summary.</p>
            </section>
        );
    }

    return (
        <section className="chart-card">
            <h2>Glucose by Time of Day</h2>
            <p>Readings grouped by local clock hour across the last 14 days of available data.</p>
            <SourceNote records={readings} />
            <p>
                Low: below 70 · In range: 70–180 · High: above 180 mg/dL.
                Blank hours have no readings. Percentages describe readings, not time spent in range.
            </p>

            <ResponsiveContainer width="100%" height={320}>
                <BarChart data={hourlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" interval={2} />
                    <YAxis domain={[0, 100]} unit="%" width={55} />
                    <Tooltip content={<HourTooltip />} />
                    <Legend />
                    <Bar dataKey="lowPercent" name="Low" stackId="glucose" fill="#dc2626" />
                    <Bar dataKey="inRangePercent" name="In range" stackId="glucose" fill="#0d9488" />
                    <Bar dataKey="highPercent" name="High" stackId="glucose" fill="#d97706" />
                </BarChart>
            </ResponsiveContainer>

            <details>
                <summary>View hourly reading counts</summary>
                <div className="time-of-day-table">
                    <table>
                        <caption>Glucose readings by local clock hour</caption>
                        <thead>
                            <tr>
                                <th scope="col">Hour</th>
                                <th scope="col">Low</th>
                                <th scope="col">In range</th>
                                <th scope="col">High</th>
                                <th scope="col">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recordedHours.map((hour) => (
                                <tr key={hour.hour}>
                                    <th scope="row">{hour.hour}</th>
                                    <td>{hour.low}</td>
                                    <td>{hour.inRange}</td>
                                    <td>{hour.high}</td>
                                    <td>{hour.total}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </section>
    );
}
