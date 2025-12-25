import React, { useState, useRef } from "react";

/**
 * VoiceQuery.jsx
 * - Uses browser SpeechRecognition for client-side STT (no /ai/voice server required)
 * - Sends the actual recognized transcript to backend /ai/voice/process
 * - Falls back to manual typing if SpeechRecognition not available
 *
 * Notes:
 * - Works best in Chrome/Edge desktop (webkitSpeechRecognition available)
 * - If your browser doesn't support it, use the text input to test
 */

const BASE_URL = import.meta.env.VITE_BACKEND_URL || "https://ubiquitous-space-barnacle-x5p5ww66p5gpf6x99-8000.app.github.dev";

async function safeFetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, json: text ? JSON.parse(text) : null, raw: text };
  } catch (e) {
    return { ok: res.ok, status: res.status, json: null, raw: text };
  }
}

export default function VoiceQuery() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [kpi, setKpi] = useState(null);
  const [loading, setLoading] = useState(false);
  const [debugLog, setDebugLog] = useState([]);

  const recognitionRef = useRef(null);

  function log(msg) {
    setDebugLog((d) => [...d.slice(-80), `${new Date().toLocaleTimeString()}: ${msg}`]);
    console.debug(msg);
  }

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      log("SpeechRecognition not available in this browser.");
      setKpi({ error: "SpeechRecognition not available. Please use Chrome/Edge or type a query." });
      return;
    }

    const recog = new SpeechRecognition();
    recog.lang = "en-US";
    recog.interimResults = false;
    recog.maxAlternatives = 1;

    recog.onstart = () => {
      setIsRecording(true);
      setTranscript("");
      setKpi(null);
      log("Speech recognition started");
    };

    // Use the event result directly and immediately send it to backend (do NOT rely on setState immediately)
    recog.onresult = async (event) => {
      const recognized = event.results[0][0].transcript;
      log("onresult recognized: " + recognized);

      // Update UI quickly
      setTranscript(recognized);

      // Immediately call backend with the recognized text:
      await sendTranscriptToBackend(recognized);
    };

    recog.onerror = (ev) => {
      log("SpeechRecognition error: " + ev.error);
      setKpi({ error: "Speech recognition error: " + ev.error });
      setIsRecording(false);
    };

    recog.onend = () => {
      // recognition ended — set recording flag false if not already
      setIsRecording(false);
      log("Speech recognition ended");
    };

    recognitionRef.current = recog;
    try {
      recog.start();
    } catch (e) {
      log("recog.start() error: " + (e.message || e));
    }
  };

  const stopRecording = () => {
    try {
      recognitionRef.current?.stop();
      setIsRecording(false);
      log("Stop requested");
    } catch (e) {
      log("Stop error: " + e.message);
    }
  };

  async function sendTranscriptToBackend(text) {
    if (!text || !text.trim()) {
      setKpi({ error: "No transcript to send." });
      return;
    }

    setLoading(true);
    setKpi(null);
    log("Sending transcript to backend: " + text);

    try {
      const { ok, status, json, raw } = await safeFetchJson(`${BASE_URL}/ai/voice/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });

      log(`Backend status ${status}`);
      if (!ok) {
        log("Backend error: " + raw);
        setKpi({ error: `Backend returned ${status}`, raw });
      } else {
        // Normalize wrapper {status:'success', result: {...}}
        let result = json;
        if (json && json.status === "success" && json.result !== undefined) result = json.result;
        setKpi(result);
        log("Received KPI result: " + JSON.stringify(result));
      }
    } catch (err) {
      log("Network error: " + (err.message || err));
      setKpi({ error: "Failed to connect to backend.", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  // Manual send (typed)
  const handleManualSend = async () => {
    const text = (transcript || "").trim();
    if (!text) {
      setKpi({ error: "Please speak or type a query." });
      return;
    }
    await sendTranscriptToBackend(text);
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <h3 className="text-xl font-semibold mb-4">🎤 Voice-based KPI Query</h3>

        <div className="mb-4">
          {!isRecording ? (
            <button onClick={startRecording} className="px-4 py-2 bg-green-600 text-white rounded">
              Start Recording
            </button>
          ) : (
            <button onClick={stopRecording} className="px-4 py-2 bg-red-600 text-white rounded">
              Stop
            </button>
          )}
        </div>

        <div className="mb-4 text-left">
          <label className="block font-medium">Transcript:</label>
          <div className="mt-1 p-3 bg-gray-50 rounded border min-h-[48px]">
            {transcript ? transcript : <span className="text-gray-500">No transcript yet.</span>}
          </div>
        </div>

        <div className="mb-4 text-left">
          <label className="block font-medium">Or edit / type query (manual):</label>
          <div className="flex gap-2 mt-2">
            <input
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="e.g. show trends for sales"
              className="flex-1 p-2 border rounded"
            />
            <button onClick={handleManualSend} className="px-4 py-2 bg-blue-600 text-white rounded" disabled={loading}>
              {loading ? "Sending..." : "Send"}
            </button>
          </div>
        </div>

        <div className="mb-4 text-left">
          <label className="block font-medium">KPI Result:</label>
          <div className="mt-1 p-3 bg-gray-50 rounded border min-h-[80px]">
            <pre style={{whiteSpace: "pre-wrap", margin: 0}}>{kpi ? JSON.stringify(kpi, null, 2) : "-"}</pre>
          </div>
        </div>

        <details className="text-left mt-3 p-3 bg-white border rounded">
          <summary className="cursor-pointer font-medium">Debug log</summary>
          <div style={{maxHeight: 220, overflow: "auto", marginTop: 8}}>
            {debugLog.length === 0 ? <div className="text-sm text-gray-500">No logs yet.</div> : null}
            <pre style={{whiteSpace: "pre-wrap", fontSize: 12, margin: 0}}>{debugLog.join("\n")}</pre>
          </div>
          <div className="mt-2 text-xs text-gray-500">Backend: <code>{BASE_URL}</code></div>
        </details>
      </div>
    </div>
  );
}
if (props.onResult) props.onResult(result); 