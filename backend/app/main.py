import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# --------------------------------------------------
# Project paths
# --------------------------------------------------

ROOT = Path(__file__).resolve().parents[2]
STORE = ROOT / "artifacts" / "experiments.json"


# --------------------------------------------------
# FastAPI application
# --------------------------------------------------

app = FastAPI(
    title="GRIT Research API",
    version="1.0.0",
    description="Local API for GRIT robotic perception experiments.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Experiment request model
# --------------------------------------------------

class ExperimentCreate(BaseModel):
    name: str = Field(
        default="GRIT run",
        min_length=1,
        max_length=100,
    )

    method: str = Field(
        pattern="^(standard|uniform|robustness_trained|grit)$"
    )

    ablation: str | None = None

    corruption: str = Field(
        default="random",
        pattern="^(random|block|burst|noise)$",
    )

    severity: float = Field(
        default=0.3,
        ge=0,
        le=0.9,
    )

    epochs: int = Field(
        default=5,
        ge=1,
        le=500,
    )


# --------------------------------------------------
# JSON storage helpers
# --------------------------------------------------

def read():
    STORE.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    if STORE.exists():
        return json.loads(
            STORE.read_text(encoding="utf-8")
        )

    return []


def write(rows):
    STORE.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    STORE.write_text(
        json.dumps(rows, indent=2),
        encoding="utf-8",
    )


# --------------------------------------------------
# Health
# --------------------------------------------------

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "GRIT API",
    }


# --------------------------------------------------
# Experiment methods
# --------------------------------------------------

@app.get("/api/experiments/methods")
def methods():
    return {
        "methods": [
            "standard",
            "uniform",
            "robustness_trained",
            "grit",
        ],
        "ablations": [
            "no_task_awareness",
            "no_redundancy",
            "no_recovery",
            "reduced_redundancy",
        ],
        "corruptions": [
            "random",
            "block",
            "burst",
            "noise",
        ],
    }


# --------------------------------------------------
# Dataset scenes
# --------------------------------------------------

@app.get("/api/dataset/scenes")
def list_dataset_scenes():
    """
    List scene folders from a local GraspNet dataset.

    This endpoint reads folder names only.
    It does not load RGB, depth, point clouds, or GPU data.
    """

    dataset_root_value = os.getenv("GRASPNET_ROOT")

    if not dataset_root_value:
        return {
            "status": "dataset_not_configured",
            "dataset": "GraspNet-1Billion",
            "count": 0,
            "scenes": [],
            "message": (
                "Set GRASPNET_ROOT to your local "
                "GraspNet dataset directory."
            ),
        }

    dataset_root = Path(
        dataset_root_value
    ).expanduser()

    scenes_dir = dataset_root / "scenes"

    if not dataset_root.exists():
        return {
            "status": "dataset_path_not_found",
            "dataset": "GraspNet-1Billion",
            "count": 0,
            "scenes": [],
            "message": (
                f"Dataset path does not exist: {dataset_root}"
            ),
        }

    if not scenes_dir.is_dir():
        return {
            "status": "scenes_directory_not_found",
            "dataset": "GraspNet-1Billion",
            "count": 0,
            "scenes": [],
            "message": (
                f"Scenes directory not found: {scenes_dir}"
            ),
        }

    scene_folders = sorted(
        folder
        for folder in scenes_dir.iterdir()
        if (
            folder.is_dir()
            and folder.name.startswith("scene_")
        )
    )

    scenes = [
        {
            "id": folder.name,
            "label": folder.name.replace(
                "scene_",
                "Scene ",
            ),
        }
        for folder in scene_folders
    ]

    return {
        "status": "ok",
        "dataset": "GraspNet-1Billion",
        "count": len(scenes),
        "scenes": scenes,
    }


# --------------------------------------------------
# Configure experiment
# --------------------------------------------------

@app.post("/api/experiments/configure")
def configure_experiment(
    payload: ExperimentCreate,
):
    """
    Save an experiment configuration.
    This endpoint does not launch GPU training.
    """

    rows = read()

    item = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "status": "configured",
        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "note": (
            "Configuration saved. Training is not "
            "launched by this endpoint."
        ),
    }

    rows.insert(0, item)
    write(rows)

    return item


# --------------------------------------------------
# Experiments
# --------------------------------------------------

@app.get("/api/experiments")
def list_experiments():
    return read()


@app.post(
    "/api/experiments",
    status_code=201,
)
def create_experiment(
    payload: ExperimentCreate,
):
    rows = read()

    item = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "status": "configured",
        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "note": (
            "Configuration saved. Launch training "
            "separately; this API does not execute GPU jobs."
        ),
    }

    rows.insert(0, item)
    write(rows)

    return item


@app.get("/api/experiments/{experiment_id}")
def get_experiment(
    experiment_id: str,
):
    item = next(
        (
            experiment
            for experiment in read()
            if experiment["id"] == experiment_id
        ),
        None,
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    return item


# --------------------------------------------------
# Run experiment
# --------------------------------------------------

@app.post("/api/experiments/{experiment_id}/run")
def run_experiment(
    experiment_id: str,
):
    """
    Placeholder run endpoint.

    This currently does not start training.
    """

    item = next(
        (
            experiment
            for experiment in read()
            if experiment["id"] == experiment_id
        ),
        None,
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    return {
        "status": "not_started",
        "experiment_id": experiment_id,
        "message": (
            "Training is not connected to this endpoint yet."
        ),
    }


# --------------------------------------------------
# Results
# --------------------------------------------------

@app.get("/api/results")
def results():
    results_path = (
        ROOT
        / "artifacts"
        / "results"
        / "corruption_eval.json"
    )

    if results_path.exists():
        return json.loads(
            results_path.read_text(encoding="utf-8")
        )

    return {
        "status": "no_results",
        "message": (
            "Run evaluation to populate measured results."
        ),
    }