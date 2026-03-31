import { Moon } from "lucide-react";
import "./Logo.css";

export default function Logo() {
  return (
    <div className="logo">
      <span className="logo-text">playmoon</span>
      <Moon className="logo-moon" size={36} strokeWidth={1.5} />
    </div>
  );
}
