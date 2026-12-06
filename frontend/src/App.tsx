import { useState } from "react";
import type { ReactNode } from "react";
import "./App.css";

// ======================================================
// TYPES
// ======================================================

type Page =
  | "Dataset Viewer"
  | "Experiment"
  | "Robot Simulation"
  | "Results"
  | "Ablation Study";

type Method =
  | "Standard"
  | "Robust"
  | "Uniform Redundancy"
  | "Original GRIT"
  | "Selective GRIT v2"
  | "Full GRIT v2";

type View =
  | "Robot POV (RGB)"
  | "Depth Map"
  | "Point Cloud";

type ExecutionMode =
  | "Benchmark Replay"
  | "Live Inference";

type CorruptionType =
  | "Random Feature Erasure"
  | "Channel Erasure"
  | "Block Erasure";

type CorruptionLocation =
  | "Seed"
  | "Grasp"
  | "Both";

interface SpeechResult {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResult) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

// ======================================================
// CONFIGURATION
// ======================================================

const pages: Page[] = [
  "Dataset Viewer",
  "Experiment",
  "Robot Simulation",
  "Results",
  "Ablation Study",
];

const methods: Method[] = [
  "Standard",
  "Robust",
  "Uniform Redundancy",
  "Original GRIT",
  "Selective GRIT v2",
  "Full GRIT v2",
];

const views: View[] = [
  "Robot POV (RGB)",
  "Depth Map",
  "Point Cloud",
];

const corruptions: CorruptionType[] = [
  "Random Feature Erasure",
  "Channel Erasure",
  "Block Erasure",
];

const severities = [0, 30, 50, 70, 90];

const scenes = Array.from(
  { length: 10 },
  (_, index) =>
    `scene_${String(90 + index).padStart(4, "0")}`
);

const measured = [
  {
    name: "Standard",
    top1: 38.27,
    top5: 65.86,
    availability: 82.82,
  },
  {
    name: "Robust",
    top1: 36.92,
    top5: 67.18,
    availability: 81.40,
  },
  {
    name: "Uniform Redundancy",
    top1: 35.16,
    top5: 64.95,
    availability: 81.47,
  },
  {
    name: "Original GRIT",
    top1: 38.05,
    top5: 65.64,
    availability: 80.01,
  },
  {
    name: "Selective GRIT v2",
    top1: 37.54,
    top5: 65.31,
    availability: 80.01,
  },
  {
    name: "Full GRIT v2",
    top1: 38.27,
    top5: 73.72,
    availability: 92.84,
  },
];

const robustnessResults = [
  { severity: 0, top5: 68.42 },
  { severity: 30, top5: 74.71 },
  { severity: 50, top5: 75.00 },
  { severity: 70, top5: 75.00 },
  { severity: 90, top5: 70.18 },
];

const ablationResults = [
  {
    name: "Original Recovery",
    description: "Original learned redundancy decoder",
    nmse: 0.18545261,
  },
  {
    name: "Shuffled Geometry",
    description: "Capacity-matched shuffled geometry",
    nmse: 0.17311045,
  },
  {
    name: "Aligned Geometry",
    description: "Geometry-guided feature recovery",
    nmse: 0.17200121,
  },
];

const architectureExperiments = [
  {
    name: "Geometry-Guided Recovery",
    description:
      "Incorporates local geometric descriptors into feature reconstruction.",
    outcome:
      "7.25% lower missing-feature NMSE than original recovery in the pilot.",
  },
  {
    name: "Aligned vs Shuffled Geometry",
    description:
      "Separates geometry alignment effects from increased decoder capacity.",
    outcome:
      "0.64% lower NMSE with aligned geometry than shuffled geometry.",
  },
  {
    name: "Task-Aware Channel Selection",
    description:
      "Uses signed seed importance and absolute grasp importance.",
    outcome:
      "Stage-specific protected channel selection.",
  },
  {
    name: "Weighted Reconstruction",
    description:
      "Prioritizes reconstruction of task-relevant missing features.",
    outcome:
      "Selected for the final training pipeline.",
  },
  {
    name: "Joint vs Stagewise Training",
    description:
      "Compares joint recovery training with sequential stage optimization.",
    outcome:
      "Jointly trained model used for Full GRIT v2.",
  },
  {
    name: "Full vs Selective Recovery",
    description:
      "Compares full recovery with selective architecture modification.",
    outcome:
      "73.72% vs 65.31% corrupted target Top-5 pose matching.",
  },
];

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

function Panel({
  title,
  children,
  className = "",
  right,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
}) {
  return (
    <section className={`g-panel ${className}`}>
      <header className="g-panel-head">
        <h2>{title}</h2>
        {right}
      </header>

      <div className="g-panel-body">
        {children}
      </div>
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="g-field">
      <span>{label}</span>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="g-tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={value === item}
          className={value === item ? "on" : ""}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="g-table-wrap">
      <table className="g-table">
        <thead>
          <tr>
            {head.map((heading) => (
              <th key={heading}>{heading}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="g-metric-card">
      <span className="g-metric-label">
        {label}
      </span>

      <strong className="g-metric-value">
        {value}
      </strong>

      {description && (
        <small>{description}</small>
      )}
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="g-empty-state">
      <div className="g-empty-icon">◇</div>

      <h3>{title}</h3>

      <p>{description}</p>
    </div>
  );
}

// ======================================================
// DATASET SCENE PREVIEW
// ======================================================

function ScenePreview({
  scene,
  view,
}: {
  scene: string;
  view: View;
}) {
  return (
    <div className="g-scene-preview">
      <div className="g-preview-header">
        <span>{scene}</span>

        <span className="g-pill">
          {view}
        </span>
      </div>

      <EmptyState
        title={
          view === "Point Cloud"
            ? "3D point cloud"
            : view === "Depth Map"
            ? "Depth visualization"
            : "RGB scene visualization"
        }
        description="Dataset assets will appear here after backend integration."
      />

      <div className="g-preview-footer">
        <span>GraspNet-1Billion</span>
        <span>Validation dataset</span>
      </div>
    </div>
  );
}

// ======================================================
// FEATURE REPRESENTATION
// ======================================================

function FeaturePreview({
  title,
  mode,
  severity,
}: {
  title: string;
  mode: "original" | "corrupted" | "recovered";
  severity: number;
}) {
  return (
    <div className="g-feature-card">
      <div className="g-feature-grid">
        {Array.from({ length: 144 }, (_, index) => {
          const value =
            (index * 37 + Math.floor(index / 12) * 11) %
            100;

          const erased =
            mode === "corrupted" && value < severity;

          const lightness =
            mode === "recovered"
              ? 25 + (value % 40)
              : 20 + (value % 50);

          return (
            <div
              key={index}
              className="g-feature-cell"
              style={{
                background: erased
                  ? "#20242a"
                  : `hsl(${180 + (value % 65)}, 65%, ${lightness}%)`,
              }}
            />
          );
        })}
      </div>

      <strong>{title}</strong>

      <small>Conceptual illustration</small>
    </div>
  );
}

// ======================================================
// PERFORMANCE CHARTS
// ======================================================

function PerformanceChart({
  metric = "top5",
}: {
  metric?: "top1" | "top5" | "availability";
}) {
  return (
    <div className="g-measured">
      <p className="g-note">
        Archived validation results across corrupted
        conditions.
      </p>

      {measured.map((model) => (
        <div
          className="g-measured-row"
          key={model.name}
        >
          <span
            className={
              model.name === "Full GRIT v2"
                ? "g-highlight"
                : ""
            }
          >
            {model.name}
          </span>

          <div className="g-measured-track">
            <div
              style={{
                width: `${model[metric]}%`,
                background:
                  model.name === "Full GRIT v2"
                    ? "#f5c518"
                    : "#626b78",
              }}
            />
          </div>

          <strong>
            {model[metric].toFixed(2)}%
          </strong>
        </div>
      ))}
    </div>
  );
}

function RobustnessChart() {
  const points = robustnessResults.map(
    (item, index) => ({
      x: 55 + index * 100,
      y: 220 - item.top5 * 1.8,
      ...item,
    })
  );

  return (
    <div className="g-robustness-chart">
      <svg viewBox="0 0 510 265">
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = 220 - tick * 1.8;

          return (
            <g key={tick}>
              <line
                x1="45"
                y1={y}
                x2="470"
                y2={y}
                stroke="#30343b"
                strokeDasharray="4 4"
              />

              <text
                x="35"
                y={y + 4}
                textAnchor="end"
                fill="#9299a5"
                fontSize="11"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <polyline
          points={points
            .map((point) => `${point.x},${point.y}`)
            .join(" ")}
          fill="none"
          stroke="#f5c518"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <g key={point.severity}>
            <circle
              cx={point.x}
              cy={point.y}
              r="5"
              fill="#f5c518"
            />

            <text
              x={point.x}
              y={point.y - 12}
              textAnchor="middle"
              fill="#f5c518"
              fontSize="12"
            >
              {point.top5.toFixed(2)}%
            </text>

            <text
              x={point.x}
              y="242"
              textAnchor="middle"
              fill="#9299a5"
              fontSize="12"
            >
              {point.severity}%
            </text>
          </g>
        ))}

        <text
          x="255"
          y="260"
          textAnchor="middle"
          fill="#9299a5"
          fontSize="11"
        >
          Feature corruption severity
        </text>
      </svg>
    </div>
  );
}

// ======================================================
// GRASP COORDINATE COMPARISON
// ======================================================

function CoordinateComparison() {
  return (
    <div className="g-coordinate-section">
      <div className="g-coordinate-grid">
        <div className="g-coordinate-card predicted">
          <h3>Predicted grasp</h3>

          <div>
            <span>X coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Y coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Z coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Gripper width</span>
            <strong>— mm</strong>
          </div>
        </div>

        <div className="g-coordinate-card reference">
          <h3>Reference grasp</h3>

          <div>
            <span>X coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Y coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Z coordinate</span>
            <strong>— mm</strong>
          </div>

          <div>
            <span>Gripper width</span>
            <strong>— mm</strong>
          </div>
        </div>
      </div>

      <div className="g-metric-grid">
        <MetricCard
          label="Translation error"
          value="—"
        />

        <MetricCard
          label="Rotation error"
          value="—"
        />

        <MetricCard
          label="Width error"
          value="—"
        />

        <MetricCard
          label="Pose match"
          value="Pending"
        />
      </div>

      <p className="g-note">
        Coordinates and errors will be populated using
        actual predictions and matched grasp annotations.
        All coordinates use the camera reference frame.
      </p>
    </div>
  );
}

// ======================================================
// MAIN APPLICATION
// ======================================================

function App() {
  const [page, setPage] =
    useState<Page>("Experiment");

  const [scene, setScene] =
    useState("scene_0090");

  const [view, setView] =
    useState<View>("Robot POV (RGB)");

  const [method, setMethod] =
    useState<Method>("Full GRIT v2");

  const [executionMode, setExecutionMode] =
    useState<ExecutionMode>("Benchmark Replay");

  const [corruption, setCorruption] =
    useState(70);

  const [corruptionType, setCorruptionType] =
    useState<CorruptionType>("Channel Erasure");

  const [corruptionLocation, setCorruptionLocation] =
    useState<CorruptionLocation>("Both");

  const [task, setTask] =
    useState("Pick the yellow cup");

  const [topK, setTopK] =
    useState(5);

  const [voiceListening, setVoiceListening] =
    useState(false);

  const [status, setStatus] =
    useState("Frontend ready. Backend not connected.");

  const [showPredicted, setShowPredicted] =
    useState(true);

  const [showReference, setShowReference] =
    useState(true);

  const [showTarget, setShowTarget] =
    useState(true);

  const [resultMetric, setResultMetric] =
    useState<"top1" | "top5" | "availability">(
      "top5"
    );

  const [experimentTab, setExperimentTab] =
    useState<
      "Method & Corruption" | "Visualization"
    >("Method & Corruption");

  const [selectedAblation, setSelectedAblation] =
    useState(0);

  const selectedMetrics =
    measured.find(
      (item) => item.name === method
    ) ?? measured[5];

  const isRedundant =
    method !== "Standard" &&
    method !== "Robust";

  // ====================================================
  // EVENT HANDLERS
  // ====================================================

  function selectExecutionMode(value: string) {
    const nextMode = value as ExecutionMode;

    setExecutionMode(nextMode);

    if (nextMode === "Benchmark Replay") {
      setCorruptionLocation("Both");

      setCorruption((current) =>
        severities.reduce((nearest, item) =>
          Math.abs(item - current) <
          Math.abs(nearest - current)
            ? item
            : nearest
        )
      );
    } else {
      setMethod("Full GRIT v2");
    }

    setStatus(`${nextMode} selected.`);
  }

  function startVoiceCommand() {
    const speechWindow = window as unknown as {
      SpeechRecognition?: new () =>
        SpeechRecognitionInstance;

      webkitSpeechRecognition?: new () =>
        SpeechRecognitionInstance;
    };

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setStatus(
        "Speech recognition is not supported in this browser."
      );

      return;
    }

    const recognition = new Recognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript =
        event.results[0][0].transcript;

      setTask(transcript);
      setVoiceListening(false);

      setStatus(
        `Voice command received: ${transcript}`
      );
    };

    recognition.onerror = () => {
      setVoiceListening(false);

      setStatus(
        "Voice recognition failed. Please try again."
      );
    };

    recognition.onend = () => {
      setVoiceListening(false);
    };

    try {
      recognition.start();

      setVoiceListening(true);
      setStatus("Listening for a grasp command...");
    } catch {
      setVoiceListening(false);
      setStatus("Unable to start voice recognition.");
    }
  }

  function runExperiment() {
    if (!task.trim()) {
      setStatus(
        "Please enter a natural language grasp instruction."
      );

      return;
    }

    setStatus(
      "Experiment configuration is ready. " +
      "Connect the backend to execute inference."
    );
  }

  function resetExperiment() {
    setMethod("Full GRIT v2");
    setExecutionMode("Benchmark Replay");
    setCorruption(70);
    setCorruptionType("Channel Erasure");
    setCorruptionLocation("Both");
    setTask("Pick the yellow cup");
    setTopK(5);

    setStatus(
      "Experiment configuration reset."
    );
  }

  // ====================================================
  // DATASET VIEWER
  // ====================================================

  function renderDatasetViewer() {
    return (
      <div className="g-dataset-layout">
        <Panel
          title="Dataset browser"
          right={
            <span className="g-pill">
              Validation
            </span>
          }
        >
          <p className="g-copy">
            Browse the validation scenes used to
            evaluate GRIT.
          </p>

          <div className="g-scene-list">
            {scenes.map((item) => (
              <button
                key={item}
                type="button"
                className={`g-scene-item ${
                  scene === item ? "on" : ""
                }`}
                onClick={() => {
                  setScene(item);
                  setStatus(`${item} selected.`);
                }}
              >
                <div className="g-scene-thumbnail">
                  ◇
                </div>

                <div>
                  <strong>{item}</strong>
                  <small>RGB-D scene</small>
                </div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel
          title="Scene visualization"
          right={
            <span className="g-sub">
              {scene}
            </span>
          }
        >
          <Tabs
            items={views}
            value={view}
            onChange={setView}
          />

          <ScenePreview
            scene={scene}
            view={view}
          />

          <div className="g-toolbar">
            <button
              type="button"
              className="g-btn primary"
              onClick={() => setPage("Experiment")}
            >
              Use in experiment
            </button>

            <button
              type="button"
              className="g-btn ghost"
              onClick={() =>
                setView("Point Cloud")
              }
            >
              View point cloud
            </button>
          </div>
        </Panel>

        <Panel title="Dataset information">
          <DataTable
            head={["Property", "Value"]}
            rows={[
              ["Dataset", "GraspNet-1Billion"],
              ["Split", "Validation"],
              ["Selected scene", scene],
              ["Packaged scenes", "10"],
              ["Packaged frames", "24"],
              ["Visible object instances", "229"],
              ["Eligible target instances", "228"],
              ["Model input", "20,000 × 3"],
              ["Coordinate units", "Metres"],
            ]}
          />

          <h3 className="g-section-title">
            Scene objects
          </h3>

          <EmptyState
            title="Object catalog"
            description="Visible objects, segmentation masks and frame metadata will be retrieved from the dataset service."
          />
        </Panel>
      </div>
    );
  }

  // ====================================================
  // EXPERIMENT PAGE
  // ====================================================

  function renderExperiment() {
    return (
      <>
        <div className="g-page-heading">
          <div>
            <span className="g-eyebrow">
              EXPERIMENT WORKSPACE
            </span>

            <h1>Grasping experiment</h1>

            <p>
              Geometry-guided redundancy and intelligent
              recovery under feature corruption.
            </p>
          </div>

          <span className="g-pill">
            {executionMode}
          </span>
        </div>

        <div className="g-metric-grid">
          <MetricCard
            label="Archived Top-5 matching"
            value={`${selectedMetrics.top5.toFixed(2)}%`}
            description={method}
          />

          <MetricCard
            label="Archived Top-1 matching"
            value={`${selectedMetrics.top1.toFixed(2)}%`}
            description="Moderate pose threshold"
          />

          <MetricCard
            label="Target availability"
            value={`${selectedMetrics.availability.toFixed(2)}%`}
            description="Across corrupted conditions"
          />

          <MetricCard
            label="GRIT v2 improvement"
            value="+12.31%"
            description="Relative Top-5 vs original GRIT"
          />
        </div>

        <div className="g-experiment-layout">

          {/* LEFT COLUMN */}

          <Panel
            title="Dataset selection"
            right={
              <span className="g-sub">
                GraspNet
              </span>
            }
          >
            <SelectField
              label="Dataset split"
              value="Validation"
              options={["Validation"]}
              onChange={() => {}}
              disabled
            />

            <div className="g-scene-list">
              {scenes.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`g-scene-item ${
                    scene === item ? "on" : ""
                  }`}
                  onClick={() => setScene(item)}
                >
                  <div className="g-scene-thumbnail">
                    ◇
                  </div>

                  <div>
                    <strong>{item}</strong>
                    <small>Validation scene</small>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="g-btn ghost"
              onClick={() =>
                setPage("Dataset Viewer")
              }
            >
              Open dataset viewer
            </button>
          </Panel>

          {/* CENTRE COLUMN */}

          <div className="g-stack">
            <Panel
              title="Grasp visualization"
              right={
                <span className="g-sub">
                  {scene}
                </span>
              }
            >
              <Tabs
                items={views}
                value={view}
                onChange={setView}
              />

              <ScenePreview
                scene={scene}
                view={view}
              />

              <div className="g-legend">
                <span>
                  <i
                    style={{
                      background: "#ff6464",
                    }}
                  />
                  Predicted grasp
                </span>

                <span>
                  <i
                    style={{
                      background: "#3ddc84",
                    }}
                  />
                  Reference grasp
                </span>

                <span>
                  <i
                    style={{
                      background: "#f5c518",
                    }}
                  />
                  Target object
                </span>
              </div>
            </Panel>

            <Panel title="Grasp coordinate comparison">
              <CoordinateComparison />
            </Panel>
          </div>

          {/* RIGHT COLUMN */}

          <Panel title="Experiment configuration">
            <Tabs
              items={[
                "Method & Corruption",
                "Visualization",
              ] as const}
              value={experimentTab}
              onChange={setExperimentTab}
            />

            {experimentTab ===
              "Method & Corruption" && (
              <div className="g-stack">
                <SelectField
                  label="Execution mode"
                  value={executionMode}
                  options={[
                    "Benchmark Replay",
                    "Live Inference",
                  ]}
                  onChange={selectExecutionMode}
                />

                <SelectField
                  label="Model architecture"
                  value={method}
                  options={
                    executionMode === "Live Inference"
                      ? ["Full GRIT v2"]
                      : methods
                  }
                  onChange={(value) =>
                    setMethod(value as Method)
                  }
                />

                <div className="g-architecture-info">
                  <span>Feature channels</span>
                  <strong>256</strong>

                  <span>Redundant channels</span>
                  <strong>
                    {isRedundant ? 64 : 0}
                  </strong>
                </div>

                <SelectField
                  label="Corruption type"
                  value={corruptionType}
                  options={corruptions}
                  onChange={(value) =>
                    setCorruptionType(
                      value as CorruptionType
                    )
                  }
                />

                <div className="g-slider">
                  <div>
                    <span>Corruption severity</span>

                    <strong>{corruption}%</strong>
                  </div>

                  {executionMode ===
                  "Benchmark Replay" ? (
                    <div className="g-severity-options">
                      {severities.map((value) => (
                        <button
                          type="button"
                          key={value}
                          className={
                            corruption === value
                              ? "on"
                              : ""
                          }
                          onClick={() =>
                            setCorruption(value)
                          }
                        >
                          {value}%
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="range"
                      min="0"
                      max="90"
                      step="1"
                      value={corruption}
                      onChange={(event) =>
                        setCorruption(
                          Number(event.target.value)
                        )
                      }
                    />
                  )}
                </div>

                <SelectField
                  label="Corruption location"
                  value={corruptionLocation}
                  options={
                    executionMode === "Benchmark Replay"
                      ? ["Both"]
                      : ["Seed", "Grasp", "Both"]
                  }
                  onChange={(value) =>
                    setCorruptionLocation(
                      value as CorruptionLocation
                    )
                  }
                  disabled={
                    executionMode === "Benchmark Replay"
                  }
                />

                <SelectField
                  label="Grasp candidates"
                  value={String(topK)}
                  options={["1", "2", "3", "4", "5"]}
                  onChange={(value) =>
                    setTopK(Number(value))
                  }
                />

                <div className="g-divider" />

                <label className="g-field">
                  <span>Natural language task</span>

                  <textarea
                    rows={3}
                    value={task}
                    onChange={(event) =>
                      setTask(event.target.value)
                    }
                    placeholder="Describe the object to grasp..."
                  />
                </label>

                <button
                  type="button"
                  className={`g-btn ghost ${
                    voiceListening ? "live" : ""
                  }`}
                  onClick={startVoiceCommand}
                  disabled={voiceListening}
                >
                  {voiceListening
                    ? "Listening..."
                    : "🎙 Voice command"}
                </button>

                <div className="g-prompt-examples">
                  <span>Example prompts</span>

                  {[
                    "Pick the yellow cup",
                    "Grasp the red bowl",
                    "Pick the blue bottle",
                  ].map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => setTask(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="g-btn primary"
                  onClick={runExperiment}
                >
                  Run experiment
                </button>

                <button
                  type="button"
                  className="g-btn ghost"
                  onClick={resetExperiment}
                >
                  Reset configuration
                </button>

                <p className="g-note">
                  Corruption is applied to internal
                  features, not RGB pixels.
                </p>
              </div>
            )}

            {experimentTab === "Visualization" && (
              <div className="g-stack">
                <label className="g-check">
                  <input
                    type="checkbox"
                    checked={showPredicted}
                    onChange={(event) =>
                      setShowPredicted(
                        event.target.checked
                      )
                    }
                  />

                  Show predicted grasp
                </label>

                <label className="g-check">
                  <input
                    type="checkbox"
                    checked={showReference}
                    onChange={(event) =>
                      setShowReference(
                        event.target.checked
                      )
                    }
                  />

                  Show reference grasp
                </label>

                <label className="g-check">
                  <input
                    type="checkbox"
                    checked={showTarget}
                    onChange={(event) =>
                      setShowTarget(
                        event.target.checked
                      )
                    }
                  />

                  Highlight target object
                </label>

                <p className="g-note">
                  Overlay preferences will take effect
                  after actual grasp data is connected.
                </p>
              </div>
            )}
          </Panel>
        </div>

        {/* FEATURE ANALYSIS */}

        <Panel
          title="Feature representation analysis"
          right={
            <span className="g-pill">
              Conceptual preview
            </span>
          }
        >
          <div className="g-representation-grid">
            <FeaturePreview
              title="01. Original features"
              mode="original"
              severity={corruption}
            />

            <FeaturePreview
              title="02. Corrupted features"
              mode="corrupted"
              severity={corruption}
            />

            <FeaturePreview
              title="03. Recovered features"
              mode="recovered"
              severity={corruption}
            />

            <div className="g-feature-card">
              <EmptyState
                title="Grasp prediction"
                description="Awaiting inference data."
              />

              <strong>04. Predicted grasp</strong>
            </div>
          </div>

          <p className="g-note">
            Feature grids are conceptual illustrations,
            not measured feature tensors. Actual feature
            visualization requires live inference
            instrumentation.
          </p>
        </Panel>

        <Panel
          title="Archived model comparison"
          right={
            <span className="g-sub">
              Moderate Top-5 matching
            </span>
          }
        >
          <PerformanceChart metric="top5" />
        </Panel>
      </>
    );
  }

  // ====================================================
  // ROBOT SIMULATION PAGE
  // ====================================================

  function renderRobotSimulation() {
    return (
      <>
        <div className="g-page-heading">
          <div>
            <span className="g-eyebrow">
              ROBOTICS WORKSPACE
            </span>

            <h1>Grasp simulation</h1>

            <p>
              Inspect predicted and reference grasp poses
              in three-dimensional space.
            </p>
          </div>

          <span className="g-pill">
            Visualization mode
          </span>
        </div>

        <div className="g-simulation-layout">
          <Panel
            title="3D grasp workspace"
            right={
              <span className="g-sub">
                Camera coordinate frame
              </span>
            }
          >
            <div className="g-simulation-canvas">
              <EmptyState
                title="Interactive 3D workspace"
                description="Real point clouds and gripper geometry will be rendered here."
              />
            </div>

            <div className="g-legend">
              <span>
                <i
                  style={{
                    background: "#ff6464",
                  }}
                />
                Predicted gripper
              </span>

              <span>
                <i
                  style={{
                    background: "#3ddc84",
                  }}
                />
                Reference gripper
              </span>

              <span>
                <i
                  style={{
                    background: "#f5c518",
                  }}
                />
                Target point cloud
              </span>
            </div>

            <p className="g-note">
              This workspace visualizes grasp poses.
              Physical robot execution and collision
              checking are not connected.
            </p>
          </Panel>

          <Panel title="Task commander">
            <div className="g-stack">
              <label className="g-field">
                <span>Grasp instruction</span>

                <textarea
                  rows={4}
                  value={task}
                  onChange={(event) =>
                    setTask(event.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="g-btn ghost"
                onClick={startVoiceCommand}
                disabled={voiceListening}
              >
                {voiceListening
                  ? "Listening..."
                  : "🎙 Speak command"}
              </button>

              <SelectField
                label="Selected scene"
                value={scene}
                options={scenes}
                onChange={setScene}
              />

              <SelectField
                label="Grasp candidates"
                value={String(topK)}
                options={["1", "2", "3", "4", "5"]}
                onChange={(value) =>
                  setTopK(Number(value))
                }
              />

              <button
                type="button"
                className="g-btn primary"
                onClick={() => {
                  setPage("Experiment");

                  setStatus(
                    "Task prepared in experiment workspace."
                  );
                }}
              >
                Configure grasp experiment
              </button>
            </div>
          </Panel>
        </div>

        <Panel title="Grasp pose parameters">
          <CoordinateComparison />
        </Panel>

        <Panel title="Rotation matrix">
          <div className="g-matrix">
            {Array.from(
              { length: 9 },
              (_, index) => (
                <div key={index}>—</div>
              )
            )}
          </div>

          <p className="g-note">
            The 3 × 3 rotation matrix will be populated
            from the predicted 6-DoF grasp pose.
          </p>
        </Panel>
      </>
    );
  }

  // ====================================================
  // RESULTS PAGE
  // ====================================================

  function renderResults() {
    return (
      <>
        <div className="g-page-heading">
          <div>
            <span className="g-eyebrow">
              RESEARCH ANALYTICS
            </span>

            <h1>Experimental results</h1>

            <p>
              Quantitative comparison of the six
              evaluated architectures.
            </p>
          </div>

          <span className="g-pill">
            Archived results
          </span>
        </div>

        <div className="g-metric-grid">
          <MetricCard
            label="Full GRIT v2 Top-5"
            value="73.72%"
          />

          <MetricCard
            label="Target availability"
            value="92.84%"
          />

          <MetricCard
            label="Top-5 at 90% corruption"
            value="70.18%"
          />

          <MetricCard
            label="Target evaluation records"
            value="17,784"
          />
        </div>

        <div className="g-two">
          <Panel title="Model performance comparison">
            <SelectField
              label="Evaluation metric"
              value={resultMetric}
              options={[
                "top1",
                "top5",
                "availability",
              ]}
              onChange={(value) =>
                setResultMetric(
                  value as
                    | "top1"
                    | "top5"
                    | "availability"
                )
              }
            />

            <PerformanceChart
              metric={resultMetric}
            />
          </Panel>

          <Panel title="GRIT v2 robustness curve">
            <RobustnessChart />

            <p className="g-note">
              Moderate target-specific Top-5 pose
              matching across corruption severities.
            </p>
          </Panel>
        </div>

        <Panel title="Quantitative comparison">
          <DataTable
            head={[
              "Architecture",
              "Top-1 matching",
              "Top-5 matching",
              "Target availability",
            ]}
            rows={measured.map((model) => [
              <strong
                key={model.name}
                className={
                  model.name === "Full GRIT v2"
                    ? "g-highlight"
                    : ""
                }
              >
                {model.name}
              </strong>,

              `${model.top1.toFixed(2)}%`,
              `${model.top5.toFixed(2)}%`,
              `${model.availability.toFixed(2)}%`,
            ])}
          />
        </Panel>

        <div className="g-two">
          <Panel title="Improvement over baselines">
            <DataTable
              head={[
                "Compared with",
                "Top-5 gain (pp)",
                "Relative gain",
              ]}
              rows={[
                ["Standard", "+7.86", "+11.93%"],
                ["Robust", "+6.54", "+9.74%"],
                [
                  "Uniform Redundancy",
                  "+8.77",
                  "+13.51%",
                ],
                [
                  "Original GRIT",
                  "+8.08",
                  "+12.31%",
                ],
                [
                  "Selective GRIT v2",
                  "+8.41",
                  "+12.87%",
                ],
              ]}
            />
          </Panel>

          <Panel title="Model complexity">
            <DataTable
              head={["Property", "Value"]}
              rows={[
                [
                  "Original GRIT parameters",
                  "1,404,204",
                ],
                [
                  "Full GRIT v2 parameters",
                  "1,417,452",
                ],
                [
                  "Additional parameters",
                  "13,248",
                ],
                [
                  "Parameter overhead",
                  "0.94%",
                ],
                [
                  "Final checkpoint size",
                  "5.51 MiB",
                ],
                [
                  "Geometry descriptors",
                  "13",
                ],
                [
                  "Redundant channels",
                  "64",
                ],
              ]}
            />
          </Panel>
        </div>

        <Panel title="Evaluation protocol">
          <div className="g-metric-grid">
            <MetricCard
              label="Translation threshold"
              value="20 mm"
            />

            <MetricCard
              label="Rotation threshold"
              value="30°"
            />

            <MetricCard
              label="Width threshold"
              value="20 mm"
            />

            <MetricCard
              label="Eligible targets"
              value="228"
            />
          </div>

          <p className="g-copy">
            Moderate pose matching compares predicted
            grasp poses with valid target-specific
            annotations using translation, rotation and
            gripper-width thresholds.
          </p>

          <p className="g-note">
            These results represent annotation-based
            pose matching, not physical robotic grasp
            success or official GraspNet Average Precision.
            Full GRIT v2 leads in corrupted Top-5 matching
            and target availability, but does not
            outperform every baseline on every metric.
          </p>
        </Panel>
      </>
    );
  }

  // ====================================================
  // ABLATION STUDY PAGE
  // ====================================================

  function renderAblationStudy() {
    return (
      <>
        <div className="g-page-heading">
          <div>
            <span className="g-eyebrow">
              ARCHITECTURAL ANALYSIS
            </span>

            <h1>Ablation study</h1>

            <p>
              Understanding the contribution of each
              architectural modification in GRIT v2.
            </p>
          </div>
        </div>

        <div className="g-two">
          <Panel title="Architecture experiments">
            <div className="g-ablation-list">
              {architectureExperiments.map(
                (item, index) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`g-ablation ${
                      selectedAblation === index
                        ? "on"
                        : ""
                    }`}
                    onClick={() =>
                      setSelectedAblation(index)
                    }
                  >
                    <span className="n">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <strong>{item.name}</strong>
                  </button>
                )
              )}
            </div>
          </Panel>

          <Panel title="Selected experiment">
            <div className="g-ablation-detail">
              <span className="g-pill">
                Architecture study
              </span>

              <h2>
                {
                  architectureExperiments[
                    selectedAblation
                  ].name
                }
              </h2>

              <p>
                {
                  architectureExperiments[
                    selectedAblation
                  ].description
                }
              </p>

              <div className="g-outcome">
                <span>Observed outcome</span>

                <strong>
                  {
                    architectureExperiments[
                      selectedAblation
                    ].outcome
                  }
                </strong>
              </div>
            </div>
          </Panel>
        </div>

        <Panel title="Geometry recovery pilot">
          <p className="g-copy">
            Missing-feature normalized mean squared error.
            Lower values indicate better reconstruction.
          </p>

          <DataTable
            head={[
              "Recovery architecture",
              "Description",
              "Missing-feature NMSE",
            ]}
            rows={ablationResults.map((item) => [
              item.name,
              item.description,
              item.nmse.toFixed(6),
            ])}
          />

          <div className="g-metric-grid">
            <MetricCard
              label="Geometry vs original"
              value="7.25%"
              description="Relative NMSE reduction"
            />

            <MetricCard
              label="Aligned vs shuffled"
              value="0.64%"
              description="Relative NMSE reduction"
            />
          </div>

          <p className="g-note">
            The shuffled-geometry control also improves
            reconstruction substantially. Therefore, the
            entire improvement cannot be attributed to
            geometry alignment alone.
          </p>
        </Panel>

        <Panel title="Full vs selective GRIT v2">
          <DataTable
            head={[
              "Architecture",
              "Top-1",
              "Top-5",
              "Availability",
            ]}
            rows={[
              [
                "Original GRIT",
                "38.05%",
                "65.64%",
                "80.01%",
              ],
              [
                "Selective GRIT v2",
                "37.54%",
                "65.31%",
                "80.01%",
              ],
              [
                "Full GRIT v2",
                "38.27%",
                "73.72%",
                "92.84%",
              ],
            ]}
          />

          <p className="g-copy">
            Full GRIT v2 was selected as the final
            deployment architecture based on its higher
            target-specific Top-5 pose matching and
            target grasp availability.
          </p>
        </Panel>
      </>
    );
  }

  // ====================================================
  // APPLICATION LAYOUT
  // ====================================================

  return (
    <div className="g-app">

      {/* NAVIGATION HEADER */}

      <header className="g-header">
        <div className="g-brand">
          <div className="g-logo">G</div>

          <div className="g-brand-text">
            <strong>GRIT<span> v2</span></strong>

            <small>
              Geometry-Guided Robotic Grasping
            </small>
          </div>
        </div>

        <nav className="g-nav">
          {pages.map((item) => (
            <button
              type="button"
              key={item}
              className={
                page === item ? "on" : ""
              }
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="g-system-status">
          <span className="g-status-dot" />

          <span>Frontend preview</span>
        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="g-main">
        {page === "Dataset Viewer" &&
          renderDatasetViewer()}

        {page === "Experiment" &&
          renderExperiment()}

        {page === "Robot Simulation" &&
          renderRobotSimulation()}

        {page === "Results" &&
          renderResults()}

        {page === "Ablation Study" &&
          renderAblationStudy()}

        {/* STATUS BAR */}

        <div
          className="g-status-bar"
          role="status"
        >
          <span className="g-status-indicator" />

          <span>{status}</span>
        </div>

        {/* FOOTER */}

        <footer className="g-footer">
          <span>
            GRIT v2 — Geometry-Guided Redundancy
            and Intelligent Recovery
          </span>

          <span>
            Robotic Grasping Research Platform
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;