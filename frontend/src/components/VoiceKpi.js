// frontend/src/components/VoiceKpi.js
import React, { useState, useRef } from "react";

/**
 * VoiceKpi (improved)
 * - BASE_URL: your public backend URL
 * - Keeps MediaRecorder audio flow, uploads to /ai/voice (STT)
 * - Calls /ai/voice/process for NLP/kpi processing (safe parsing + logging)
 * - Provides a text input to manually send queries
 */

const BASE_URL = "https://ubiquitous-space-barnacle-x5p5ww66p5gpf6x99-8000.app.github.dev";

async function safeParseJsonFromResponse(res) {
  // read raw text and try parse; return { parsed, raw, status }
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch (e) {
    // not JSON
    console.warn("safeParseJsonFromResponse: response not JSON", e, text);
  }
  return { parsed, raw: text, status: res.status, ok: res.ok };
}

async function callVoiceProcess(transcript) {
  // calls /ai/voice/process and returns a normalized object or error
  try {
    const res = await fetch(`${BASE_URL}/ai/voice/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    });

    console.log("callVoiceProcess - status:", res.status, res.statusText);
    const { parsed, raw, status, ok } = await safeParseJsonFromResponse(res);
    console.log("callVoiceProcess - raw:", raw, "parsed:", parsed);

    if (!ok) {
      // return useful error object
      return { error: `Backend returned ${status}`, raw };
    }

    // If backend returns wrapper {status: 'success', result: {...}} normalize to result
    if (parsed && parsed.status === "success" && parsed.result !== undefined) {
      return parsed.result;
    }

    // Otherwise return parsed (may be null or another shape)
    return parsed;
  } catch (err) {
    console.error("callVoiceProcess error:", err);
    return { error: err.message || "Network error" };
  }
}

export default function VoiceKpi() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [kpi, setKpi] = useState(null);
  const [loading, setLoading] = useState(false);
  const [textQuery, setTextQuery] = useState("");
  const [debugLog, setDebugLog] = useState([]);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  function logDebug(msg) {
    setDebugLog((d) => [...d.slice(-30), `${new Date().toLocaleTimeString()}: ${msg}`]);
    console.debug(msg);
  }

  const start = async () => {
    setTranscript("");
    setKpi(null);
    setDebugLog([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await uploadAudioAndProcess(blob);
      };

      mr.start();
      setIsRecording(true);
      logDebug("Recording started");
    } catch (err) {
      console.error("Microphone error:", err);
      setKpi({ error: "Microphone access denied or unavailable." });
      logDebug("Microphone access denied.");
    }
  };

  const stop = () => {
    setIsRecording(false);
    try {
      mediaRecorderRef.current?.stop();
      logDebug("Recording stopped (stop called)");
    } catch (e) {
      console.warn("stop error:", e);
    }
  };

  async function uploadAudioAndProcess(blob) {
    setLoading(true);
    setKpi(null);
    try {
      // build file and formdata
      const file = new File([blob], "rec.webm", { type: "audio/webm" });
      const fd = new FormData();
      fd.append("file", file);

      logDebug("Uploading audio to STT endpoint (/ai/voice) ...");
      // call STT endpoint - this may 404 if not implemented; we handle that gracefully
      const res1 = await fetch(`${BASE_URL}/ai/voice`, { method: "POST", body: fd });
      const { parsed: parsed1, raw: raw1, status: status1, ok: ok1 } = await safeParseJsonFromResponse(res1);

      logDebug(`STT status: ${status1}`);
      logDebug(`STT raw: ${raw1 ? raw1.substring(0, 500) : "<empty>"}`);

      if (!ok1) {
        // STT endpoint not available or returned error
        // Provide helpful message and don't fail silently
        setKpi({ error: `Speech-to-text failed (status ${status1})`, raw: raw1 });
        setLoading(false);
        return;
      }

      // Expect STT JSON to contain { transcript: "..." } or similar
      const sttTranscript = (parsed1 && (parsed1.transcript || parsed1.text || parsed1.result || parsed1.data)) || "";
      if (!sttTranscript) {
        setKpi({ error: "STT returned no transcript.", raw: raw1 });
        setLoading(false);
        return;
      }

      setTranscript(sttTranscript);
      logDebug(`STT transcript: ${sttTranscript.substring(0, 200)}`);

      // Now call /ai/voice/process
      logDebug("Calling /ai/voice/process ...");
      const result = await callVoiceProcess(sttTranscript);
      logDebug("Process result: " + JSON.stringify(result));

      setKpi(result);
    } catch (err) {
      console.error("uploadAudioAndProcess error:", err);
      setKpi({ error: "Failed to connect to backend.", message: err.message });
      logDebug("uploadAudioAndProcess error: " + (err.message || err.toString()));
    } finally {
      setLoading(false);
    }
  }

  // Manual text send (useful for testing)
  const handleSendText = async () => {
    const q = (textQuery || transcript || "").trim();
    if (!q) {
      setKpi({ error: "Please type or record a query before sending." });
      return;
    }
    setLoading(true);
    setKpi(null);
    setTranscript(q);
    logDebug("Manual send: " + q);
    const r = await callVoiceProcess(q);
    logDebug("Manual process result: " + JSON.stringify(r));
    setKpi(r);
    setLoading(false);
  };

  return (
    <div className="text-center space-y-4 max-w-2xl mx-auto p-6">
      <div>
        {!isRecording ? (
          <button onClick={start} className="px-6 py-3 bg-green-600 text-white rounded">
            Start Recording
          </button>
        ) : (
          <button onClick={stop} className="px-6 py-3 bg-red-600 text-white rounded">
            Stop Recording
          </button>
        )}
      </div>

      <div className="bg-gray-50 p-4 rounded">
        <strong>Transcript:</strong>
        <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{transcript || "-"}</pre>
      </div>

      <div className="bg-gray-50 p-4 rounded">
        <strong>Type a query (or use the recorded transcript):</strong>
        <div className="flex gap-2 mt-2">
          <input
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
            placeholder='e.g. "show me the kpi summary"'
            className="flex-1 p-2 border rounded"
          />
          <button onClick={handleSendText} className="px-4 py-2 bg-blue-600 text-white rounded" disabled={loading}>
            {loading ? "Sending..." : "Send"}
          </button>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded">
        <strong>KPI result:</strong>
        <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{kpi ? JSON.stringify(kpi, null, 2) : "-"}</pre>
      </div>

      <details className="bg-white p-3 rounded border mt-2 text-left">
        <summary className="cursor-pointer font-medium">Debug log (click to expand)</summary>
        <div style={{ maxHeight: 220, overflow: "auto", marginTop: 8 }}>
          {debugLog.length === 0 ? <div className="text-sm text-gray-500">No logs yet.</div> : null}
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, margin: 0 }}>
            {debugLog.join("\n")}
          </pre>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          Backend: <code>{BASE_URL}</code>
        </div>
      </details>
    </div>
  );
}
