export default function Busy({ message, error, onBack }: { message: string; error?: string; onBack: () => void }) {
  return (
    <div className="card mt-8 text-center">
      {error ? (
        <>
          <h2 className="text-3xl">Something went wrong</h2>
          <p role="alert" className="my-3 font-semibold text-coral">{error}</p>
          <button className="btn" onClick={onBack}>Back</button>
        </>
      ) : (
        <>
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-gold border-t-transparent" aria-hidden="true" />
          <h2 className="text-3xl">{message}</h2>
          <p role="status" className="mt-2 text-mute">This can take up to a minute.</p>
        </>
      )}
    </div>
  );
}
