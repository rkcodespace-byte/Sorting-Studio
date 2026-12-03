
from pathlib import Path
from time import perf_counter

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

app = FastAPI(title="Banking Transaction Sorting Visualizer")

BASE_DIR = Path(__file__).resolve().parent


class SortRequest(BaseModel):
    transaction_ids: list[int] = Field(min_length=1, max_length=100)


def validate_ids(ids):
    if any(value <= 0 for value in ids):
        raise HTTPException(
            status_code=400,
            detail="Transaction IDs must be positive integers."
        )

    if len(ids) != len(set(ids)):
        raise HTTPException(
            status_code=400,
            detail="Please enter unique transaction IDs."
        )


@app.get("/")
def home():
    return FileResponse(BASE_DIR / "index.html")


@app.get("/style.css")
def css():
    return FileResponse(BASE_DIR / "style.css")


@app.get("/script.js")
def javascript():
    return FileResponse(BASE_DIR / "script.js")


@app.get("/api/health")
def health():
    return {"status": "Banking Sorting Visualizer is running"}


def shell_sort(values):
    arr = values.copy()
    steps = []
    comparisons = 0
    shifts = 0
    passes = 0

    steps.append({
        "type": "start",
        "array": arr.copy(),
        "active": [],
        "gap": None,
        "message": "Starting Shell Sort"
    })

    gap = len(arr) // 2

    while gap > 0:
        passes += 1

        steps.append({
            "type": "gap",
            "array": arr.copy(),
            "active": [],
            "gap": gap,
            "message": f"Starting a new pass with gap = {gap}"
        })

        for i in range(gap, len(arr)):
            temp = arr[i]
            j = i

            while j >= gap:
                comparisons += 1

                steps.append({
                    "type": "compare",
                    "array": arr.copy(),
                    "active": [j - gap, j],
                    "gap": gap,
                    "message": (
                        f"Comparing {arr[j - gap]} and {temp}"
                    )
                })

                if arr[j - gap] > temp:
                    arr[j] = arr[j - gap]
                    shifts += 1

                    steps.append({
                        "type": "shift",
                        "array": arr.copy(),
                        "active": [j - gap, j],
                        "gap": gap,
                        "message": (
                            f"Moving {arr[j - gap]} to position {j}"
                        )
                    })

                    j -= gap
                else:
                    break

            arr[j] = temp

            steps.append({
                "type": "insert",
                "array": arr.copy(),
                "active": [j],
                "gap": gap,
                "message": f"Inserting {temp} at position {j}"
            })

        gap //= 2

    steps.append({
        "type": "complete",
        "array": arr.copy(),
        "active": [],
        "gap": 0,
        "message": "Shell Sort completed successfully!"
    })

    return arr, steps, comparisons, shifts, passes


def radix_sort(values):
    arr = values.copy()
    steps = []
    passes = 0
    operations = 0

    steps.append({
        "type": "start",
        "array": arr.copy(),
        "active": [],
        "gap": None,
        "message": "Starting Radix Sort"
    })

    maximum = max(arr)
    place = 1

    while maximum // place > 0:
        output = [0] * len(arr)
        count = [0] * 10

        # Count occurrences of each digit
        for number in arr:
            digit = (number // place) % 10
            count[digit] += 1
            operations += 1

        # Calculate cumulative positions
        for i in range(1, 10):
            count[i] += count[i - 1]

        # Build output from right to left for stability
        for i in range(len(arr) - 1, -1, -1):
            digit = (arr[i] // place) % 10
            output[count[digit] - 1] = arr[i]
            count[digit] -= 1
            operations += 1

        arr = output
        passes += 1

        steps.append({
            "type": "digit",
            "array": arr.copy(),
            "active": [],
            "gap": place,
            "message": (
                f"Completed sorting by digit place {place}"
            )
        })

        place *= 10

    steps.append({
        "type": "complete",
        "array": arr.copy(),
        "active": [],
        "gap": 0,
        "message": "Radix Sort completed successfully!"
    })

    return arr, steps, operations, passes


@app.post("/api/shell-sort")
def run_shell_sort(request: SortRequest):
    ids = request.transaction_ids
    validate_ids(ids)

    start = perf_counter()

    sorted_ids, steps, comparisons, shifts, passes = shell_sort(ids)

    elapsed = (perf_counter() - start) * 1000

    return {
        "algorithm": "Shell Sort",
        "original": ids,
        "sorted": sorted_ids,
        "steps": steps,
        "comparisons": comparisons,
        "shifts": shifts,
        "passes": passes,
        "execution_time_ms": round(elapsed, 4),
        "time_complexity": "Gap-dependent; O(n²) worst case with halving gaps",
        "space_complexity": "O(1)"
    }


@app.post("/api/radix-sort")
def run_radix_sort(request: SortRequest):
    ids = request.transaction_ids
    validate_ids(ids)

    start = perf_counter()

    sorted_ids, steps, operations, passes = radix_sort(ids)

    elapsed = (perf_counter() - start) * 1000

    return {
        "algorithm": "Radix Sort",
        "original": ids,
        "sorted": sorted_ids,
        "steps": steps,
        "operations": operations,
        "comparisons": 0,
        "passes": passes,
        "execution_time_ms": round(elapsed, 4),
        "time_complexity": "O(d × (n + b))",
        "space_complexity": "O(n + b)"
    }
