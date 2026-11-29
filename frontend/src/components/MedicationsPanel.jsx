import { useEffect, useState } from 'react';
import { getActiveMedications } from '../services/api';

export default function MedicationsPanel({ patientId }) {
    const [result, setResult] = useState({
        medications: [],
        loading: true,
        error: '',
    });

    useEffect(() => {
        let active = true;

        getActiveMedications(patientId)
            .then((medications) => {
                if (active) {
                    setResult({ medications, loading: false, error: '' });
                }
            })
            .catch((error) => {
                if (active) {
                    setResult({
                        medications: [],
                        loading: false,
                        error: error.message,
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [patientId]);

    return (
        <section className="chart-card">
            <h2>Active Medications</h2>
            <p>Active prescriptions from the synthetic patient’s FHIR record.</p>

            {result.loading && (
                <p role="status">Loading medications...</p>
            )}

            {result.error && (
                <p role="alert">
                    Could not load medications: {result.error}
                </p>
            )}

            {!result.loading && !result.error && result.medications.length === 0 && (
                <p>No active medications recorded for this patient.</p>
            )}

            <ul className="medication-list">
                {result.medications.map((medication) => (
                    <li key={medication.id}>
                        <strong>{medication.name}</strong>
                        <div>
                            Prescriber: {medication.prescriber || 'Not recorded'}
                        </div>
                        <div>
                            Prescribed: {medication.authored_on?.slice(0, 10) || 'Not recorded'}
                        </div>
                        <div>
                            RxNorm: {medication.rxnorm_code || 'Not recorded'}
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
