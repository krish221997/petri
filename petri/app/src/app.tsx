// Petri, the app (served by Petri's server on localhost:3000). Plain paths, the v12 screens reading live
// data (src/screens/v12/app-routes.tsx). Old paths redirect to their new page.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./globals.css";
import { AppsPage } from "./screens/v12/Apps";
import { liveRoutes, moved } from "./screens/v12/app-routes";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {liveRoutes.map(({ path, el: El }) => <Route key={path} path={path} element={<El />} />)}
        <Route path="/activity" element={<AppsPage />} />
        {moved.map(([from, dest]) => <Route key={from} path={from} element={<Navigate to={dest} replace />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
