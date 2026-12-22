import "./globals.css";

export const metadata = {
  title: "Semiconductor Virtual Laboratory",
  description: "Computer-based practical for optical band gap determination using simulated data and Tauc plots."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
