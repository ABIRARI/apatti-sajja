import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="space-y-4">
        <p className="text-2xl font-bold">हे पान सापडले नाही.</p>
        <Link href="/" className="btn btn-primary">मुख्यपृष्ठ</Link>
      </div>
    </main>
  );
}
