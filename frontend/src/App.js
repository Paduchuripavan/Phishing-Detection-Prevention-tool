import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Nav from "@/components/Nav";
import Home from "@/pages/Home";
import EmailScan from "@/pages/EmailScan";
import Dashboard from "@/pages/Dashboard";
import Extension from "@/pages/Extension";
import About from "@/pages/About";

const TOAST_OPTIONS = {
  style: {
    background: "#0f0f0f",
    border: "1px solid #1f1f1f",
    color: "#ffffff",
    fontFamily: "JetBrains Mono, monospace",
    borderRadius: 0,
  },
};

function App() {
  return (
    <div className="App min-h-screen bg-background text-foreground">
      <BrowserRouter>
        <Nav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/email" element={<EmailScan />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/extension" element={<Extension />} />
          <Route path="/about" element={<About />} />
        </Routes>
        <Toaster theme="dark" position="bottom-right" toastOptions={TOAST_OPTIONS} />
      </BrowserRouter>
    </div>
  );
}

export default App;
