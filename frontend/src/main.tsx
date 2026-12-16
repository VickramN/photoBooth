import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { UploadProvider } from "./upload/UploadProvider.tsx";
import { BrowserRouter } from "react-router";
import "./index.css";
import App from "./App.tsx";
import { queryClient } from "./queryClient";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <UploadProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </UploadProvider>
    </QueryClientProvider>
  </StrictMode>,
);
