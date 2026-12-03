import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./app/base.css";
import "./app/shell.css";
import "./shared/ui/ui.css";
import "./shared/ui/screen.css";
import "./features/home/home.css";
import "./features/exchange/exchange.css";

createRoot(document.getElementById("root")!).render(<App />);
