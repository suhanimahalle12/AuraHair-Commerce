/** Server-rendered JSON-LD script tags — present in the first HTML response. */
export function JsonLd({ graphs }: { graphs: Record<string, unknown>[] }) {
  if (graphs.length === 0) return null;
  return (
    <>
      {graphs.map((graph, i) => (
        <script
          key={i}
          type="application/ld+json"
          // JSON-LD must be embedded raw; content is server-built, never user HTML.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
