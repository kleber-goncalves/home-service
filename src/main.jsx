import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { AuthProvider } from "./contexts/auth-provider.jsx";
import { SmoothScrollProvider } from "./contexts/smooth-scroll-provider.jsx";
import { ToastProvider } from "./contexts/toast-provider.jsx";
import "./index.css";
import "lenis/dist/lenis.css";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <ToastProvider>
            <SmoothScrollProvider>
                <AuthProvider>
                    <App />
                </AuthProvider>
            </SmoothScrollProvider>
        </ToastProvider>
    </StrictMode>,
);
