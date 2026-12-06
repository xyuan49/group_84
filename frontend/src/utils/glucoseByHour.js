export function glucoseByHour(readings) {
    const hours = [];

    for (let hourNumber = 0; hourNumber < 24; hourNumber += 1) {
        hours.push({
            hour: `${String(hourNumber).padStart(2, '0')}:00`,
            total: 0,
            low: 0,
            inRange: 0,
            high: 0,
            lowPercent: null,
            inRangePercent: null,
            highPercent: null,
        });
    }

    for (const reading of readings) {
        const timeMatch = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d/.exec(reading.measured_at || '');
        const glucose = reading.value_mg_dl;

        if (!timeMatch || !Number.isFinite(glucose) || glucose <= 0) continue;

        const hourNumber = Number(timeMatch[1]);
        const hour = hours[hourNumber];
        hour.total += 1;

        if (glucose < 70) {
            hour.low += 1;
        } else if (glucose > 180) {
            hour.high += 1;
        } else {
            hour.inRange += 1;
        }
    }

    for (const hour of hours) {
        if (hour.total === 0) continue;

        hour.lowPercent = hour.low / hour.total * 100;
        hour.inRangePercent = hour.inRange / hour.total * 100;
        hour.highPercent = hour.high / hour.total * 100;
    }

    return hours;
}
