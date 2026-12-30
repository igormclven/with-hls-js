"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#071011",
          color: "#f0f4ee",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main style={{ maxWidth: "32rem", padding: "2rem", textAlign: "center" }}>
          <p
            style={{
              fontFamily: "monospace",
              fontSize: "0.7rem",
              letterSpacing: "0.14em",
              color: "#ff9b70",
            }}
          >
            HLS PLAYER LAB · ERROR GLOBAL
          </p>
          <h1 style={{ fontSize: "2rem", margin: "1rem 0 0.75rem" }}>
            La aplicación no ha podido iniciarse
          </h1>
          <p style={{ color: "#b8c8c4", lineHeight: 1.6 }}>
            Recarga la página para volver a intentarlo.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              border: 0,
              borderRadius: "0.55rem",
              background: "#ff7a45",
              color: "#1b0c05",
              padding: "0.65rem 1rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
