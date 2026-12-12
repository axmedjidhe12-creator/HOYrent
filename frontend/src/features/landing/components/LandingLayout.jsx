import Navbar from "./Navbar";
import Footer from "./Footer";

export default function LandingLayout({ children }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Navbar />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </div>
  );
}
