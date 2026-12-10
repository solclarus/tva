import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Graph } from "@/components/graph/graph";
import { TooltipProvider } from "@/components/ui/tooltip";
import { appRendered } from "@/lib/boot";
import { I18nProvider } from "@/lib/i18n";
import { startTheme } from "@/lib/theme";

import "@/globals.css";

startTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      {/* Skips transform animations when the OS asks for reduced motion. */}
      <MotionConfig reducedMotion="user">
        <I18nProvider>
          <TooltipProvider>
            <Graph />
          </TooltipProvider>
        </I18nProvider>
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
);

// Once the first frame of the app is painted, the boot screen may go.
requestAnimationFrame(() => requestAnimationFrame(appRendered));
