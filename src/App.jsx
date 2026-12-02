import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Clock3,
  FileAudio,
  Languages,
  LoaderCircle,
  Mic,
  Pencil,
  Play,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import "./App.css";

const API_BASE = "https://speech-to-text-backend-byqv.onrender.com/api/transcriptions";

export default function App() {
  const [history, setHistory] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState("");
  const fileInputRef = useRef(null);

  async function loadHistory() {
    try {
      const response = await fetch(API_BASE);
      if (!response.ok) throw new Error("Could not load transcription history.");
      setHistory(await response.json());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    setSelectedFile(file || null);
    setResult(null);
    setError("");
  }

  async function handleTranscribe(event) {
    event.preventDefault();
    if (!selectedFile) {
      setError("Please choose an audio file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API_BASE}/audio`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Transcription failed (${response.status}).`);
      }

      const savedTranscription = await response.json();
      setResult(savedTranscription);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadHistory();
    } catch (err) {
      setError(err.message || "Unable to transcribe this audio file.");
    } finally {
      setLoading(false);
    }
  }

  function startEditing(item) {
    setEditing(item.id);
    setEditText(item.transcribedText);
  }

  async function saveEdit(item) {
    try {
      const response = await fetch(`${API_BASE}/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcribedText: editText,
          language: item.language,
        }),
      });

      if (!response.ok) throw new Error("Could not update transcription.");
      setEditing(null);
      await loadHistory();
      if (result?.id === item.id) {
        setResult({ ...result, transcribedText: editText });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteTranscription(item) {
    if (!window.confirm("Delete this transcription from your history?")) return;

    try {
      const response = await fetch(`${API_BASE}/${item.id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Could not delete transcription.");
      if (result?.id === item.id) setResult(null);
      await loadHistory();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark"><AudioLines size={22} /></span>
          <span>Vox<span className="brand-light">cribe</span></span>
        </a>
        <div className="topbar-label">
          <span className="status-dot" />
          Speech workspace
        </div>
      </header>

      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">AUDIO WORKSPACE</p>
            <h1>Speech to text</h1>
            <p className="page-subtitle">
              Turn your audio into accurate text, ready to review and manage.
            </p>
          </div>
          <div className="heading-icon"><Mic size={24} /></div>
        </section>

        <section className="workspace-grid">
          <div className="panel upload-panel">
            <div className="panel-heading">
              <div>
                <h2>Transcribe audio</h2>
                <p>Upload an audio file to get started.</p>
              </div>
              <span className="step-badge">01</span>
            </div>

            <form onSubmit={handleTranscribe}>
              <input
                ref={fileInputRef}
                className="visually-hidden"
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
              />

              <button
                type="button"
                className={`dropzone ${selectedFile ? "has-file" : ""}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="upload-icon">
                  {selectedFile ? <FileAudio size={25} /> : <Upload size={25} />}
                </span>
                <strong>
                  {selectedFile ? selectedFile.name : "Choose an audio file"}
                </strong>
                <span>
                  {selectedFile
                    ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Click to change`
                    : "Click to browse your files"}
                </span>
                <small>Audio formats supported by the transcription service</small>
              </button>

              <button className="primary-button" type="submit" disabled={loading || !selectedFile}>
                {loading ? (
                  <>
                    <LoaderCircle className="spin" size={18} />
                    Transcribing…
                  </>
                ) : (
                  <>
                    <AudioLines size={18} />
                    Transcribe audio
                  </>
                )}
              </button>
            </form>

            <div className="privacy-note">
              <span className="privacy-check"><Check size={13} /></span>
              Your transcription is saved to your history.
            </div>
          </div>

          <div className="panel result-panel">
            <div className="panel-heading">
              <div>
                <h2>Transcription result</h2>
                <p>Your converted text will appear here.</p>
              </div>
              <span className="step-badge">02</span>
            </div>

            {result ? (
              <div className="result-content">
                <div className="result-meta">
                  <span><Languages size={15} /> {result.language || "Language unavailable"}</span>
                  <span><Check size={15} /> Saved</span>
                </div>
                <p className="transcript-text">{result.transcribedText}</p>
              </div>
            ) : (
              <div className="empty-result">
                <span className="empty-result-icon"><FileAudio size={25} /></span>
                <strong>No transcription yet</strong>
                <p>Upload an audio file and your transcript will show up here.</p>
              </div>
            )}
          </div>
        </section>

        {error && (
          <div className="error-message" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="panel history-panel">
          <div className="history-heading">
            <div>
              <p className="eyebrow">YOUR LIBRARY</p>
              <h2>Transcription history</h2>
              <p>Review and manage your previous transcriptions.</p>
            </div>
            <span className="history-count">{history.length} {history.length === 1 ? "record" : "records"}</span>
          </div>

          {history.length === 0 ? (
            <div className="empty-history">
              <Clock3 size={22} />
              <span>Your saved transcriptions will appear here.</span>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item) => (
                <article className="history-item" key={item.id}>
                  <div className="history-file-icon"><FileAudio size={20} /></div>
                  <div className="history-item-content">
                    <div className="history-item-meta">
                      <span className="language-tag">{item.language || "Unknown language"}</span>
                      <span>#{item.id}</span>
                      {item.createdAt && (
                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                      )}
                    </div>

                    {editing === item.id ? (
                      <div className="edit-area">
                        <textarea
                          value={editText}
                          onChange={(event) => setEditText(event.target.value)}
                          rows={4}
                        />
                        <div className="edit-actions">
                          <button className="small-button save-button" onClick={() => saveEdit(item)}>
                            <Check size={15} /> Save
                          </button>
                          <button className="small-button" onClick={() => setEditing(null)}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="history-transcript">{item.transcribedText}</p>
                    )}
                  </div>

                  {editing !== item.id && (
                    <div className="history-actions">
                      <button
                        type="button"
                        className="icon-button"
                        title="Edit transcription"
                        aria-label="Edit transcription"
                        onClick={() => startEditing(item)}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-button delete-button"
                        title="Delete transcription"
                        aria-label="Delete transcription"
                        onClick={() => deleteTranscription(item)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <span>Voxcribe</span>
        <span>Simple, clear, accessible transcription.</span>
      </footer>
    </div>
  );
}