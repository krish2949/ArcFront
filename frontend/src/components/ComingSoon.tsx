import Link from "next/link";

/** Placeholder for the parts of the console that aren't built in this clone. */
export default function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <div className="card coming-soon">
        <div className="empty roomy">
          <h3>Coming soon</h3>
          <p>{title} isn&apos;t available in this Route 53 clone yet.</p>
          <Link href="/hosted-zones" className="btn">
            Go to hosted zones
          </Link>
        </div>
      </div>
    </>
  );
}
