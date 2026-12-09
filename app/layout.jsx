import "./globals.css";

export const metadata = {
  title: "Kreator Custom - Produk Digital Interaktif",
  description:
    "Jasa pembuatan produk digital custom: Aplikasi, Media Ajar Web, AR & 3D, serta UI/UX & Desain profesional.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
