import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import "./App.css";

type Page =
  | "Dataset Viewer"
  | "Experiment"
  | "Robot Simulation"
  | "Results"
  | "Ablation Study";

type Method =
  | "Standard"
  | "Uniform Redundancy"
  | "Robustness-trained"
  | "GRIT (Task-aware)";

type View = "Robot POV (RGB)" | "Depth Map" | "Point Cloud" | "Top View";

const pages: Page[] = [
  "Dataset Viewer",
  "Experiment",
  "Robot Simulation",
  "Results",
  "Ablation Study",
];

const methods: Method[] = [
  "Standard",
  "Uniform Redundancy",
  "Robustness-trained",
  "GRIT (Task-aware)",
];

const views: View[] = [
  "Robot POV (RGB)",
  "Depth Map",
  "Point Cloud",
  "Top View",
];

const corruptions = [
  "Random Feature Erasure",
  "Structured / Block Erasure",
  "Burst Corruption",
  "Feature Noise",
];

const scenes = ["000123", "000124", "000125", "000126"];

const categories = [
  "Mug",
  "Bottle",
  "Bowl",
  "Banana",
  "Box",
  "Camera",
  "Can",
  "Laptop",
  "Tool",
  "Device",
  "Misc",
];

const ablations = [
  "No Task Awareness",
  "No Redundancy",
  "No Recovery Module",
  "Reduced Redundancy (50%)",
];

const splits = ["Test (Official)", "Train", "Validation"];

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
      <div className="g-panel-body">{children}</div>
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="g-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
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

function Scene({
  label,
  mode = "rgb",
  corruption = 60,
  className = "",
}: {
  label: string;
  mode?: "rgb" | "depth" | "top" | "corrupt" | "grasp";
  corruption?: number;
  className?: string;
}) {
  const blocks = useMemo(() => {
    if (mode !== "corrupt") return [];

    return Array.from({ length: 160 }, (_, index) => {
      const row = Math.floor(index / 16);
      const column = index % 16;
      const value = (row * 31 + column * 17 + ((row * column) % 7)) % 100;

      return {
        x: column * 20,
        y: row * 20,
        erased: value < corruption,
        color: ["#b98a5a", "#8a6a45", "#c9a274", "#5a4430"][value % 4],
      };
    });
  }, [mode, corruption]);

  return (
    <div className={`g-scene ${mode} ${className}`}>
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="scene-table" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a6a48" />
            <stop offset="100%" stopColor="#5d4430" />
          </linearGradient>
        </defs>

        <rect width="320" height="200" fill="url(#scene-table)" />

        {mode === "corrupt" ? (
          blocks.map((block, index) => (
            <rect
              key={index}
              x={block.x}
              y={block.y}
              width="20"
              height="20"
              fill={block.erased ? "#1d2024" : block.color}
              opacity="0.9"
            />
          ))
        ) : (
          <>
            <rect x="118" y="40" width="46" height="34" rx="3" fill="#d94b3d" />
            <rect x="118" y="52" width="46" height="8" fill="#f2e6d0" />

            <rect x="214" y="22" width="26" height="54" rx="8" fill="#f1c40f" />
            <rect x="221" y="14" width="12" height="10" rx="3" fill="#d8aa0a" />

            <rect x="256" y="78" width="24" height="38" rx="5" fill="#2e8b57" />

            <ellipse cx="68" cy="104" rx="30" ry="14" fill="#b3261e" />
            <ellipse cx="68" cy="100" rx="24" ry="8" fill="#7e1912" />

            <path
              d="M70 150 Q110 176 160 134"
              stroke="#f4d03f"
              strokeWidth="11"
              fill="none"
              strokeLinecap="round"
            />

            <rect x="148" y="86" width="42" height="46" rx="6" fill="#2f7fd1" />
            <ellipse cx="169" cy="86" rx="21" ry="6" fill="#1f5c9c" />

            <path
              d="M190 98 q16 0 16 14 q0 14 -16 14"
              stroke="#2f7fd1"
              strokeWidth="6"
              fill="none"
            />

            <rect x="258" y="136" width="36" height="34" rx="3" fill="#8d9298" />

            {mode === "grasp" && (
              <>
                <rect
                  x="140"
                  y="76"
                  width="68"
                  height="62"
                  fill="none"
                  stroke="#f5c518"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <line
                  x1="169"
                  y1="108"
                  x2="169"
                  y2="70"
                  stroke="#3ddc84"
                  strokeWidth="2.5"
                />
                <line
                  x1="169"
                  y1="108"
                  x2="214"
                  y2="120"
                  stroke="#ff4d4d"
                  strokeWidth="2.5"
                />
                <line
                  x1="169"
                  y1="108"
                  x2="150"
                  y2="136"
                  stroke="#4d9bff"
                  strokeWidth="2.5"
                />
              </>
            )}
          </>
        )}
      </svg>

      <span className="g-scene-label">{label}</span>
    </div>
  );
}

function PointCloudPreview() {
  const points = useMemo(
    () =>
      Array.from({ length: 260 }, (_, index) => ({
        id: index,
        x: 4 + ((index * 47 + 13) % 92),
        y: 28 + ((index * 31 + Math.floor(index / 4) * 7) % 62),
        hue: [190, 215, 52, 330, 160][index % 5],
        opacity: 0.4 + (index % 5) * 0.12,
      })),
    [],
  );

  return (
    <div className="g-cloud">
      {points.map((point) => (
        <i
          key={point.id}
          style={{
            left: `${point.x}%`,
            top: `${point.y}%`,
            background: `hsl(${point.hue} 90% 60%)`,
            opacity: point.opacity,
          }}
        />
      ))}

      <div className="g-cloud-scale">
        <span>2.0 m</span>
        <b />
        <span>0 m</span>
      </div>

      <span className="g-scene-label">Illustrative point cloud</span>
    </div>
  );
}

function PerformanceChart() {
  return (
    <div className="g-chart-empty">
      <div className="g-chart-placeholder">
        <span>Experimental data not loaded</span>
        <small>Connect evaluation outputs to display measured curves.</small>
      </div>
      <p className="g-note">
        No illustrative curves are shown as real experiment results.
      </p>
    </div>
  );
}

function App() {
  const [page, setPage] = useState<Page>("Experiment");
  const [scene, setScene] = useState("000123");
  const [selectedCategory, setSelectedCategory] = useState("Mug");
  const [view, setView] = useState<View>("Robot POV (RGB)");
  const [method, setMethod] = useState<Method>("GRIT (Task-aware)");
  const [corruption, setCorruption] = useState(60);
  const [corruptionType, setCorruptionType] = useState(corruptions[0]);
  const [redundancy, setRedundancy] = useState(75);
  const [seed, setSeed] = useState("42");
  const [split, setSplit] = useState(splits[0]);
  const [sceneTab, setSceneTab] = useState("Scenes");
  const [experimentTab, setExperimentTab] = useState("Method & Corruption");

  const [task, setTask] = useState(
    "Pick up the mug and place it beside the blue box.",
  );
  const [commandInput, setCommandInput] = useState(
    "Pick up the mug and place it beside the blue box.",
  );
  const [voiceListening, setVoiceListening] = useState(false);
  const [movementStep, setMovementStep] = useState(2);
  const [targetOffset, setTargetOffset] = useState({ x: 0, y: 0 });
  const [lastCommand, setLastCommand] = useState("No command submitted");

  const [autonomy, setAutonomy] = useState(true);
  const [manualOverride, setManualOverride] = useState(false);
  const [occlusion, setOcclusion] = useState(true);
  const [activePerception, setActivePerception] = useState(true);
  const [running, setRunning] = useState(false);

  const [status, setStatus] = useState("Backend not connected. Preview mode.");
  const [datasetUrl, setDatasetUrl] = useState("");
  const [datasetLoaded, setDatasetLoaded] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jointValues, setJointValues] = useState([0, -25, 15, 0, 40, 0]);

  const pageDescriptions: Record<Page, string> = {
    "Dataset Viewer": "Browse RGB-D scenes, objects and annotations",
    Experiment: "Task-aware error-correcting representation analysis",
    "Robot Simulation": "Autonomous task execution with human supervision",
    Results: "Compare measured robustness and grasp performance",
    "Ablation Study": "Measure the contribution of each GRIT component",
  };

  function loadDatasetImage(file: File | null) {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setDatasetUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return url;
    });

    setSelectedFile(file);
    setDatasetLoaded(true);
    setStatus(`Local image preview loaded: ${file.name}`);
  }

  function runExperiment() {
    setRunning(true);
    setStatus(
      "Configuration prepared. Connect the FastAPI experiment endpoint to run inference.",
    );
  }

  function submitTaskCommand() {
    const cleaned = commandInput.trim();

    if (!cleaned) {
      setStatus("Enter a task command first.");
      return;
    }

    setTask(cleaned);
    setLastCommand(cleaned);
    setStatus(
      "Command recorded. Connect the task planner and simulation API to execute it.",
    );
  }

  function moveTarget(direction: "up" | "down" | "left" | "right" | "stop") {
    if (direction === "stop") {
      setStatus("Stop selected. A real stop command requires the simulation backend.");
      return;
    }

    setTargetOffset((current) => ({
      x:
        current.x +
        (direction === "left"
          ? -movementStep
          : direction === "right"
            ? movementStep
            : 0),
      y:
        current.y +
        (direction === "up"
          ? movementStep
          : direction === "down"
            ? -movementStep
            : 0),
    }));

    setStatus(`Target preview moved ${direction}. No robot motion was executed.`);
  }

  function startVoiceCommand() {
    type SpeechRecognitionConstructor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };

    const browserWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const Recognition =
      browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setStatus("Speech recognition is not supported. Type your command instead.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setVoiceListening(true);
      setStatus("Listening for your command…");
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";

      if (transcript) {
        setCommandInput(transcript);
        setStatus("Command transcribed. Review it, then submit the command.");
      }
    };

    recognition.onerror = (event) => {
      setStatus(`Speech recognition error: ${event.error ?? "unknown error"}`);
    };

    recognition.onend = () => setVoiceListening(false);

    try {
      recognition.start();
    } catch {
      setVoiceListening(false);
      setStatus("Could not start speech recognition. Check microphone permission.");
    }
  }

  const sceneMode =
    view === "Depth Map" ? "depth" : view === "Top View" ? "top" : "rgb";

  return (
    <div className="g-app">
      <header className="g-topbar">
        <button
          className="g-brand"
          type="button"
          onClick={() => setPage("Dataset Viewer")}
          aria-label="GRIT home"
        >
          <span className="g-logo">G</span>
          <span className="g-brand-text">
            <strong>GRIT</strong>
            <small>Task-aware error-correcting visual representations</small>
          </span>
        </button>

        <nav className="g-nav" aria-label="Dashboard pages">
          {pages.map((item) => (
            <button
              key={item}
              type="button"
              className={page === item ? "on" : ""}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="g-topbar-right">
          <span className="g-dataset-chip">GraspNet-1Billion</span>
          <button
            className="g-icon-btn"
            type="button"
            title="Settings"
            onClick={() => setStatus("Settings panel is not connected yet.")}
          >
            ⚙
          </button>
          <button
            className="g-icon-btn"
            type="button"
            title="Help"
            onClick={() => setStatus("GRIT research dashboard preview mode.")}
          >
            ?
          </button>
        </div>
      </header>

      <main className="g-main">
        <div className="g-page-head">
          <div>
            <h1>{page}</h1>
            <p>{pageDescriptions[page]}</p>
          </div>

          <span className={`g-conn ${datasetLoaded ? "ok" : ""}`}>
            <i />
            {datasetLoaded ? "Local image loaded" : "Dataset API offline"}
          </span>
        </div>

        {page === "Experiment" && (
          <>
            <div className="g-exp-top">
              <Panel title="Dataset & scene" className="g-dataset-panel">
                <SelectField
                  label="Dataset"
                  value="GraspNet-1Billion"
                  options={["GraspNet-1Billion"]}
                  onChange={() => undefined}
                />

                <Tabs
                  items={["Scenes", "Objects", "Categories"] as const}
                  value={sceneTab as "Scenes" | "Objects" | "Categories"}
                  onChange={setSceneTab}
                />

                {sceneTab === "Scenes" && (
                  <div className="g-scene-list">
                    {scenes.map((id, index) => (
                      <button
                        key={id}
                        type="button"
                        className={`g-scene-item ${scene === id ? "on" : ""}`}
                        onClick={() => setScene(id)}
                      >
                        <Scene label="" className={`thumb t${index}`} />
                        <span>
                          Scene {String(index + 1).padStart(3, "0")}
                          <small>{id}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {sceneTab !== "Scenes" && (
                  <div className="g-chip-grid">
                    {(sceneTab === "Objects" ? categories.slice(0, 8) : categories).map(
                      (category) => (
                        <button
                          key={category}
                          type="button"
                          className={selectedCategory === category ? "on" : ""}
                          onClick={() => setSelectedCategory(category)}
                        >
                          {category}
                        </button>
                      ),
                    )}
                  </div>
                )}

                <div className="g-stack">
                  <SelectField
                    label="Split"
                    value={split}
                    options={splits}
                    onChange={setSplit}
                  />

                  <SelectField
                    label="View"
                    value={view}
                    options={views}
                    onChange={(value) => setView(value as View)}
                  />

                  <label className="g-btn ghost file">
                    Load local image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) =>
                        loadDatasetImage(event.target.files?.[0] ?? null)
                      }
                    />
                  </label>

                  <p className="g-note">
                    Image preview only. Full scene loading needs the GraspNet dataset adapter.
                  </p>
                </div>
              </Panel>

              <Panel
                title="Experiment visualization"
                className="g-visual-panel"
                right={
                  <span className="g-badge">
                    Scene {scene} · {selectedCategory}
                  </span>
                }
              >
                <Tabs items={views} value={view} onChange={setView} />

                <div className="g-viewport">
                  {datasetUrl && view === "Robot POV (RGB)" ? (
                    <img src={datasetUrl} alt="Local dataset preview" />
                  ) : view === "Point Cloud" ? (
                    <PointCloudPreview />
                  ) : (
                    <Scene
                      mode={sceneMode}
                      label={
                        datasetLoaded
                          ? selectedFile?.name ?? "Local image"
                          : "Illustrative scene · dataset not connected"
                      }
                    />
                  )}

                  <div className="g-overlay-meta">
                    <span>Scene {scene}</span>
                    <span>Object 0247</span>
                    <span>{selectedCategory}</span>
                    <span>View 1 / 6</span>
                  </div>

                  <div className="g-reticle" />
                </div>
              </Panel>

              <Panel title="Experiment settings" className="g-settings-panel">
                <Tabs
                  items={
                    ["Method & Corruption", "Redundancy", "Task Settings"] as const
                  }
                  value={
                    experimentTab as
                      | "Method & Corruption"
                      | "Redundancy"
                      | "Task Settings"
                  }
                  onChange={setExperimentTab}
                />

                {experimentTab === "Method & Corruption" && (
                  <div className="g-stack">
                    <SelectField
                      label="Representation method"
                      value={method}
                      options={methods}
                      onChange={(value) => setMethod(value as Method)}
                    />

                    <SelectField
                      label="Corruption type"
                      value={corruptionType}
                      options={corruptions}
                      onChange={setCorruptionType}
                    />

                    <div className="g-slider">
                      <div>
                        <span>Corruption level</span>
                        <strong>{corruption}%</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="90"
                        step="10"
                        value={corruption}
                        onChange={(event) => setCorruption(Number(event.target.value))}
                      />
                    </div>

                    <div className="g-slider">
                      <div>
                        <span>Redundancy level</span>
                        <strong>{redundancy}%</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={redundancy}
                        onChange={(event) => setRedundancy(Number(event.target.value))}
                      />
                    </div>

                    <label className="g-field">
                      <span>Random seed</span>
                      <input value={seed} onChange={(event) => setSeed(event.target.value)} />
                    </label>
                  </div>
                )}

                {experimentTab === "Redundancy" && (
                  <div className="g-stack">
                    <div className="g-slider">
                      <div>
                        <span>Redundancy level</span>
                        <strong>{redundancy}%</strong>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={redundancy}
                        onChange={(event) => setRedundancy(Number(event.target.value))}
                      />
                    </div>

                    <SelectField
                      label="Allocation strategy"
                      value="Task-aware allocation"
                      options={["Uniform allocation", "Task-aware allocation"]}
                      onChange={() => undefined}
                    />

                    <p className="g-note">Applied by the model after backend integration.</p>
                  </div>
                )}

                {experimentTab === "Task Settings" && (
                  <div className="g-stack">
                    <label className="g-field">
                      <span>Task instruction</span>
                      <textarea
                        rows={4}
                        value={task}
                        onChange={(event) => setTask(event.target.value)}
                      />
                    </label>

                    <label className="g-check">
                      <input
                        type="checkbox"
                        checked={occlusion}
                        onChange={(event) => setOcclusion(event.target.checked)}
                      />
                      Occlusion scenario
                    </label>

                    <label className="g-check">
                      <input
                        type="checkbox"
                        checked={activePerception}
                        onChange={(event) => setActivePerception(event.target.checked)}
                      />
                      Active re-observation
                    </label>

                    <p className="g-note">Task-aware inference needs the model API.</p>
                  </div>
                )}

                <button className="g-btn primary" type="button" onClick={runExperiment}>
                  Run experiment
                </button>

                <p className="g-status">{status}</p>
              </Panel>
            </div>

            <div className="g-exp-mid">
              <Panel title="Representation analysis" right={<span className="g-sub">Selected frame</span>}>
                <div className="g-steps">
                  <figure>
                    <figcaption>1 · Original image</figcaption>
                    {datasetUrl ? (
                      <img src={datasetUrl} alt="Original local image" />
                    ) : (
                      <Scene label="Awaiting data" />
                    )}
                  </figure>

                  <figure>
                    <figcaption>2 · Corrupted ({corruption}%)</figcaption>
                    <Scene mode="corrupt" corruption={corruption} label="Corruption preview" />
                  </figure>

                  <figure>
                    <figcaption>3 · Recovered</figcaption>
                    <Scene label="Model not connected" />
                  </figure>

                  <figure>
                    <figcaption>4 · Predicted grasp</figcaption>
                    <Scene mode="grasp" label="Prediction pending" />
                  </figure>
                </div>
              </Panel>

              <Panel title="Run details">
                <dl className="g-details">
                  {[
                    ["Method", method],
                    ["Corruption", `${corruptionType} (${corruption}%)`],
                    ["Redundancy", `${redundancy}%`],
                    ["Dataset", "GraspNet-1Billion"],
                    ["Scene", scene],
                    ["Object", `${selectedCategory} (ID 0247)`],
                    ["Seed", seed],
                    ["Status", running ? "Awaiting backend" : "Preview mode"],
                  ].map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </div>

            <div className="g-exp-bottom">
              <Panel title="Detections" right={<span className="g-sub">Current frame</span>}>
                <DataTable
                  head={["#", "Object", "Confidence"]}
                  rows={["Mug", "Bowl", "Banana", "Bottle", "Box"].map((name, index) => [
                    index + 1,
                    name,
                    <span className="g-pending" key={name}>Pending</span>,
                  ])}
                />
                <p className="g-note">Values appear once real model predictions are connected.</p>
              </Panel>

              <Panel title="RGB-D point cloud">
                <PointCloudPreview />
              </Panel>

              <Panel title="Performance comparison" right={<span className="g-sub">Current experiment</span>}>
                <PerformanceChart />
              </Panel>

              <Panel title="Metrics" right={<span className="g-sub">Current frame</span>}>
                <DataTable
                  head={["Metric", "Value"]}
                  rows={[
                    "Detection accuracy",
                    "Pose error (m)",
                    "Grasp success",
                    "Semantic recovery",
                    "Inference time",
                    "Representation overhead",
                  ].map((metric) => [
                    metric,
                    <span className="g-pending" key={metric}>Pending</span>,
                  ])}
                />
                <p className="g-note">No fabricated experiment results.</p>
              </Panel>
            </div>
          </>
        )}

        {page === "Dataset Viewer" && (
          <div className="g-two">
            <Panel title="Dataset browser">
              <p className="g-copy">
                Preview local RGB images. Full GraspNet scene loading connects through the dataset backend.
              </p>

              <label className="g-btn primary file">
                Choose local RGB image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => loadDatasetImage(event.target.files?.[0] ?? null)}
                />
              </label>

              <div className="g-large-image">
                {datasetUrl ? (
                  <img src={datasetUrl} alt="Loaded local image" />
                ) : (
                  <Scene label="No dataset image loaded" />
                )}
              </div>

              <dl className="g-details">
                <div><dt>Scene</dt><dd>{scene}</dd></div>
                <div><dt>Category</dt><dd>{selectedCategory}</dd></div>
                <div>
                  <dt>Image status</dt>
                  <dd>{datasetLoaded ? "Local preview loaded" : "Awaiting dataset"}</dd>
                </div>
              </dl>
            </Panel>

            <Panel title="RGB-D & camera metadata">
              <p className="g-copy">
                Depth scale, camera intrinsics, coordinate frames and grasp annotations appear once the GraspNet adapter is connected.
              </p>

              <dl className="g-details">
                {["RGB image", "Depth map", "Camera intrinsics", "Point cloud", "Grasp annotations"].map(
                  (item) => (
                    <div key={item}>
                      <dt>{item}</dt>
                      <dd className="g-pending">Pending integration</dd>
                    </div>
                  ),
                )}
              </dl>
            </Panel>
          </div>
        )}

        {page === "Robot Simulation" && (
          <div className="g-sim">
            <Panel
              title="Robot workspace"
              className="g-sim-view"
              right={<span className="g-sub">Franka Panda · simulation</span>}
            >
              <div className="g-viewport tall">
                <Scene label="PyBullet connection pending" />
                <div
                  className="g-target"
                  style={{
                    left: `calc(50% + ${targetOffset.x * 5}px)`,
                    top: `calc(50% - ${targetOffset.y * 5}px)`,
                  }}
                >
                  <span>Target</span>
                </div>

                <div className="g-overlay-meta">
                  <span>Robot: Franka Panda</span>
                  <span>Scene {scene}</span>
                  <span>ΔX {targetOffset.x}</span>
                  <span>ΔY {targetOffset.y}</span>
                  <span>{manualOverride ? "Manual" : "Autonomous"}</span>
                </div>
              </div>

              <div className="g-toolbar">
                <button className="g-btn ghost" type="button" onClick={() => {
                  setTargetOffset({ x: 0, y: 0 });
                  setStatus("Target preview reset.");
                }}>Reset target</button>

                <button className="g-btn ghost" type="button" onClick={() =>
                  setStatus("Home target selected. Simulation backend is not connected.")
                }>Home target</button>

                <button className="g-btn ghost" type="button" onClick={() =>
                  setStatus("Grasp requested. Connect PyBullet to execute the action.")
                }>Grasp target</button>
              </div>

              <p className="g-status">{status}</p>
            </Panel>

            <Panel title="Task commander" right={<span className="g-sub">Text / voice</span>}>
              <div className="g-stack">
                <label className="g-field">
                  <span>Task instruction</span>
                  <textarea
                    rows={4}
                    value={commandInput}
                    onChange={(event) => setCommandInput(event.target.value)}
                    placeholder="Move the mug behind the box, then pick it up."
                  />
                </label>

                <div className="g-row">
                  <button className="g-btn primary" type="button" onClick={submitTaskCommand}>
                    Submit command
                  </button>

                  <button
                    className={`g-btn ghost ${voiceListening ? "live" : ""}`}
                    type="button"
                    onClick={startVoiceCommand}
                  >
                    {voiceListening ? "Listening…" : "Speak"}
                  </button>
                </div>

                <div className="g-last">
                  <span>Last command</span>
                  <p>{lastCommand}</p>
                </div>

                <label className="g-check">
                  <input type="checkbox" checked={autonomy} onChange={(event) => setAutonomy(event.target.checked)} />
                  Autonomous task execution
                </label>

                <label className="g-check">
                  <input type="checkbox" checked={occlusion} onChange={(event) => setOcclusion(event.target.checked)} />
                  Occluded-object scenario
                </label>

                <label className="g-check">
                  <input type="checkbox" checked={activePerception} onChange={(event) => setActivePerception(event.target.checked)} />
                  Active re-observation
                </label>

                <button className="g-btn primary" type="button" onClick={() => {
                  setTask(commandInput);
                  setRunning(true);
                  setStatus(autonomy
                    ? "Autonomous execution requested. Simulation backend is not connected."
                    : "Task prepared. Enable autonomy or use manual controls.");
                }}>
                  {autonomy ? "Execute task" : "Prepare task"}
                </button>

                <p className="g-note">
                  Current task: {task}{running ? " (queued)" : ""}. Execution needs the task planner and PyBullet backend.
                </p>
              </div>
            </Panel>

            <Panel title="Manual target control" right={<span className="g-sub">Operator input</span>}>
              <div className="g-stack">
                <div className="g-seg">
                  <button type="button" className={!manualOverride ? "on" : ""} onClick={() => {
                    setManualOverride(false);
                    setAutonomy(true);
                    setStatus("Autonomous mode selected.");
                  }}>Autonomous</button>

                  <button type="button" className={manualOverride ? "on" : ""} onClick={() => {
                    setManualOverride(true);
                    setAutonomy(false);
                    setStatus("Manual override selected.");
                  }}>Manual override</button>
                </div>

                <div className="g-dpad">
                  <span />
                  <button type="button" aria-label="Move up" onClick={() => moveTarget("up")}>↑</button>
                  <span />
                  <button type="button" aria-label="Move left" onClick={() => moveTarget("left")}>←</button>
                  <button type="button" className="stop" aria-label="Stop" onClick={() => moveTarget("stop")}>■</button>
                  <button type="button" aria-label="Move right" onClick={() => moveTarget("right")}>→</button>
                  <span />
                  <button type="button" aria-label="Move down" onClick={() => moveTarget("down")}>↓</button>
                  <span />
                </div>

                <div className="g-slider">
                  <div><span>Movement step</span><strong>{movementStep} units</strong></div>
                  <input type="range" min="1" max="10" value={movementStep} onChange={(event) => setMovementStep(Number(event.target.value))} />
                </div>

                <div className="g-readout">
                  <div><span>Target X</span><strong>{targetOffset.x}</strong></div>
                  <div><span>Target Y</span><strong>{targetOffset.y}</strong></div>
                  <div><span>Step</span><strong>{movementStep}</strong></div>
                </div>

                <button className="g-btn ghost" type="button" onClick={() => {
                  setTargetOffset({ x: 0, y: 0 });
                  setStatus("Target coordinates reset to zero.");
                }}>Reset target position</button>

                <p className="g-note">
                  Arrow controls move the target preview only. Robot joints stay still until the simulation controller is connected.
                </p>

                <div className="g-joints">
                  {jointValues.map((value, index) => (
                    <label key={index}>
                      <span>Joint {index + 1}<b>{value}°</b></span>
                      <input
                        type="range"
                        min="-90"
                        max="90"
                        value={value}
                        onChange={(event) => setJointValues((current) =>
                          current.map((joint, jointIndex) =>
                            jointIndex === index ? Number(event.target.value) : joint,
                          ),
                        )}
                      />
                    </label>
                  ))}
                </div>

                <button className="g-btn ghost" type="button" onClick={() => {
                  setJointValues([0, -25, 15, 0, 40, 0]);
                  setStatus("Joint preview values reset.");
                }}>Reset joint preview</button>
              </div>
            </Panel>
          </div>
        )}

        {page === "Results" && (
          <div className="g-two">
            <Panel title="Experiment results">
              <p className="g-copy">
                Only measured evaluation outputs appear here. No placeholder values are presented as results.
              </p>

              <DataTable
                head={["Method", "Clean", "Corrupted", "Status"]}
                rows={methods.map((item) => [
                  item,
                  <span className="g-pending" key={`${item}-clean`}>Pending</span>,
                  <span className="g-pending" key={`${item}-corrupt`}>Pending</span>,
                  "Not evaluated",
                ])}
              />
            </Panel>

            <Panel title="Corruption severity">
              <PerformanceChart />
            </Panel>
          </div>
        )}

        {page === "Ablation Study" && (
          <div className="g-two">
            <Panel title="GRIT ablation configurations">
              <p className="g-copy">
                Required ablations, evaluated with the same protocol as the full method.
              </p>

              <div className="g-ablation-list">
                {ablations.map((item, index) => (
                  <div className="g-ablation" key={item}>
                    <span className="n">{index + 1}</span>
                    <strong>{item}</strong>
                    <span className="g-pill">Not run</span>
                    <button
                      className="g-btn ghost sm"
                      type="button"
                      onClick={() => setStatus(`${item}: selected. Experiment backend is not connected.`)}
                    >
                      Configure
                    </button>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Ablation results">
              <p className="g-copy">Metrics appear after the ablation experiments finish.</p>

              <DataTable
                head={["Variant", "Grasp metric", "Robustness", "Result"]}
                rows={ablations.map((item) => [
                  item,
                  <span className="g-pending" key={`${item}-grasp`}>Pending</span>,
                  <span className="g-pending" key={`${item}-robust`}>Pending</span>,
                  "Not run",
                ])}
              />
            </Panel>
          </div>
        )}

        <footer className="g-footer">
          <span>GRIT · Local research prototype · No cloud services</span>
          <span>{status}</span>
        </footer>
      </main>
    </div>
  );
}

export default App;