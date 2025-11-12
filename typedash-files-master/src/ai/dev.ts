
import { genkit, googleAI } from "genkit";
import { configureGenkit } from "genkit/dev";

// This is the entry point for the Genkit developer UI.
// It is used to configure Genkit for local development.
configureGenkit({
  plugins: [
    googleAI({
      // Specify the API version to use.
      // version: "v1beta",
    }),
  ],
  // Log all telemetry to the console.
  telemetry: {
    instrumentation: {
      // OpenTelemetry packages used for instrumentation.
    },
    exporters: {
      // OpenTelemetry Exporter packages used to export telemetry.
    },
  },
  // Log to the console.
  logLevel: "debug",
  // Use a local file to store traces.
  traceStore: "file",
});

// Flows will be imported for their side effects in this file.
import './flows/generate-typing-text-flow';
import './flows/validate-user-name-flow';
import './flows/validate-guest-name-flow';
import './flows/analyze-typing-rhythm-flow';
import './flows/analyze-typing-errors-flow';
