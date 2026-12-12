import Link from "next/link";

export default function NotFound() {
  return (
    <div className="splash">
      <div className="centered">
        <h1>404 – Page not found</h1>
        <p className="muted">The page you requested does not exist.</p>
        <Link href="/hosted-zones" className="btn mt-20">
          Back to hosted zones
        </Link>
      </div>
    </div>
  );
}
