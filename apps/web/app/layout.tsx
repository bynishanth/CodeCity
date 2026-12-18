import "./global.css";
export const metadata = {
  title: "CodeCity • Your code. Your city.",
  description: "Explore a 3D skyline built from public GitHub repositories.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
