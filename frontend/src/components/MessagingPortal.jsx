
import { useState, useEffect } from 'react';

export default function MessagingPortal({ patientId }) {
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!patientId) {
          setMessages([]);
          return;
        }

        async function loadMessages() {
          try {
            setLoading(true);
            setError('');

            const response = await fetch(
              `/api/patients/${patientId}/messages`
            );

            if (!response.ok) {
              throw new Error(
                `Failed to load messages: ${response.status}`
              );
            }

            const data = await response.json();

            setMessages(data.messages ?? []);
          } catch (err) {
            console.error(err);
            setError('Unable to load messages.');
          } finally {
            setLoading(false);
          }
        }

        loadMessages();
      }, [patientId]);

    const sendingAvailable = false;

    async function handleSubmit(event) {
        event.preventDefault();

        const content = draft.trim();

        if (!patientId || !content || sending) {
          return;
        }

        try {
          setSending(true);
          setError('');

          const response = await fetch(
            `/api/patients/${patientId}/messages`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                content,
              }),
            }
          );

          if (!response.ok) {
            throw new Error(
              `Failed to send message: ${response.status}`
            );
          }

          const message = await response.json();

          setMessages((current) => [
            ...current,
            message,
          ]);

          setDraft('');
        } catch (err) {
          console.error(err);
          setError('Unable to send message.');
        } finally {
          setSending(false);
        }
      }

    function formatTimestamp(timestamp) {
        return new Date(timestamp).toLocaleString();
    }

    return (
        <section className="chart-card messaging-portal">
            <div className="messaging-header">
                <div>
                    <h2>Patient-Provider Messaging</h2>
                    <p>
                        Communicate securely with your healthcare team.
                    </p>
                </div>

                <span className="messaging-status">
                    {patientId
                    ? 'Messaging Available'
                    : 'No Patient Selected'}
                </span>
            </div>

            <div className="messaging-conversation">
                {loading ? (
                    <div className="messaging-empty">
                        <h3>No Messages Yet</h3>
                        <p>
                            Your conversation with your healthcare
                            provider will appear here when messaging
                            is connected to the backend.
                        </p>
                    </div>
                ) : (
                    messages.map((message) => (
                        <div
                            key={message.id}
                            className={`message-bubble ${
                                message.sender === 'patient'
                                    ? 'message-sent'
                                    : 'message-received'
                            }`}
                        >
                            <div className="message-sender">
                                {message.sender === 'patient'
                                    ? 'You'
                                    : 'Healthcare Provider'}
                            </div>

                            <p>{message.content}</p>

                            <span className="message-time">
                                {formatTimestamp(message.created_at)}
                            </span>
                        </div>
                    ))
                )}
            </div>

            <form
                className="messaging-composer"
                onSubmit={handleSubmit}
            >
                <label htmlFor="message-draft">
                    New Message
                </label>

                <textarea
                    id="message-draft"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Write a message to your healthcare provider..."
                    rows={4}
                    maxLength={2000}
                />

                <div className="messaging-actions">
                    <span className="message-character-count">
                        {draft.length}/2000 characters
                    </span>

                    <button
                        type="submit"
                        disabled={
                            sending ||
                            !patientId ||
                            !draft.trim()
                        }
                    >
                         {sending
                          ? 'Sending...'
                          : 'Send Message'}
                    </button>
                </div>
            </form>

            <p className="messaging-notice" role="status">
                Messaging is not yet connected to the backend.
                Messages cannot be sent or received at this time.
            </p>
        </section>
    );
}
