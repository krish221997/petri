import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./globals.css";
import { routes } from "./routes";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {Object.entries(routes).map(([path, El]) => <Route key={path} path={path} element={<El />} />)}
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
