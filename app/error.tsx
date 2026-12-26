"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="space-y-4">
        <p className="text-2xl font-bold">काहीतरी चूक झाली.</p>
        <button onClick={reset} className="btn btn-primary">पुन्हा प्रयत्न करा</button>
      </div>
    </main>
  );
}
